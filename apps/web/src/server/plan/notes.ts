/**
 * Notes: a photo, a PDF, typed text or an email, read into suggestions that a person checks before
 * anything is saved (CLAUDE.md, "The model reads; the person confirms").
 *
 * - A note is "open" while its files arrive one at a time (each under Vercel's body limit), then
 *   "reading", then "ready" with its suggestions, and "done" once each is kept or set aside.
 * - Everything about a note is sealed with the plan's key: its text, sender, subject, files, and
 *   the reading. Files are encrypted with their own key, like every file in a plan.
 * - The planner sees every note; anyone else sees only the notes they added.
 * - Notes and their files are deleted 30 days after they arrive. What was kept lives on as entries.
 * - Reading is capped per plan per day, whichever key reads it.
 */
import {
  checkReading,
  kindOf,
  leaveOutSecrets,
  numbersToCheck,
  type Reading,
  type Suggestion,
} from "@afterword/core";
import sharp from "sharp";
import { take } from "../auth/limits";
import { takeNotePages } from "../billing";
import {
  decryptBytes,
  encryptBytes,
  newFileKey,
  newId,
  openFileKey,
  openPlanKey,
  seal,
  sealJson,
  sha256,
  unseal,
  unsealJson,
} from "../crypto";
import { pg } from "../db";
import { env } from "../env";
import { type Actor, logEvent, systemActor } from "../events";
import { AppError } from "../http";
import { type NoteInput, ReaderRefused, readerFor } from "../reading/reader";
import { deleteObjects, getObject, putObject } from "../storage";
import { type OpenPlan, requireNotReleased } from "./access";
import { addItem } from "./items";
import { ownKeyFor } from "./own-key";

export const NOTE_FILES_MAX = 10;
export const FILE_BYTES_MAX = 4 * 1024 * 1024;
const TEXT_MAX = 20_000;
/** Claude reads images at up to this many pixels on the longest side. */
const LONGEST_SIDE = 1568;

export type NoteSource = "photo" | "typed" | "email";
export type NoteStatus = "open" | "held" | "reading" | "ready" | "done" | "failed";

interface CaptureRow {
  id: string;
  plan_id: string;
  created_by: string | null;
  member_id: string | null;
  status: NoteStatus;
  source: NoteSource;
  note_sealed: string | null;
  reading_sealed: string | null;
  from_sealed: string | null;
  subject_sealed: string | null;
  held_reason: string | null;
  model: string | null;
  error: string | null;
  attempts: number;
  left_out: number;
  created_at: Date;
  read_at: Date | null;
}

export interface NoteFile {
  id: string;
  name: string;
  mime: string;
  size: number;
}

export interface Note {
  id: string;
  source: NoteSource;
  status: NoteStatus;
  text: string;
  from: string | null;
  subject: string | null;
  heldReason: string | null;
  /** Lines left out because they looked like a secret, plus values the reading left out. */
  secrets: number;
  error: string | null;
  addedBy: string | null;
  createdAt: Date;
  files: NoteFile[];
  reading: Reading | null;
}

const aad = (id: string, what: string) => `capture:${id}:${what}`;
const fileNameAad = (id: string) => `file:${id}:name`;

/** The kinds of file a note can hold, told by their first bytes, never by their name. */
export function sniff(
  bytes: Buffer,
): "image/jpeg" | "image/png" | "image/webp" | "image/heic" | "application/pdf" | null {
  if (bytes.length < 12) return null;
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "image/jpeg";
  if (bytes.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])))
    return "image/png";
  if (
    bytes.subarray(0, 4).toString("latin1") === "RIFF" &&
    bytes.subarray(8, 12).toString("latin1") === "WEBP"
  )
    return "image/webp";
  if (
    bytes.subarray(4, 8).toString("latin1") === "ftyp" &&
    /^(heic|heix|hevc|heim|heis|mif1|msf1)$/.test(bytes.subarray(8, 12).toString("latin1"))
  )
    return "image/heic";
  if (bytes.subarray(0, 5).toString("latin1") === "%PDF-") return "application/pdf";
  return null;
}

function canAddNotes(p: OpenPlan): void {
  requireNotReleased(p);
  if (p.role === "trusted")
    throw new AppError(403, "read_only", "You can read this plan but not add to it.");
}

/** Starts a note: typed text now, files to follow. */
export async function startNote(
  p: OpenPlan,
  input: { text?: string; source?: NoteSource },
): Promise<string> {
  canAddNotes(p);
  const { text, left } = leaveOutSecrets(
    (input.text ?? "").replace(/\r\n/g, "\n").trim().slice(0, TEXT_MAX),
  );
  const id = newId("n");
  await pg()`
    insert into afterword.captures (id, plan_id, created_by, member_id, status, source, note_sealed, left_out)
    values (${id}, ${p.plan.id}, ${p.actor.id}, ${p.member.id}, 'open', ${input.source ?? (text ? "typed" : "photo")},
            ${text ? seal(p.key, text, aad(id, "note")) : null}, ${left})`;
  return id;
}

async function openNoteRow(p: OpenPlan, noteId: string): Promise<CaptureRow> {
  const [row] = await pg()<CaptureRow[]>`
    select * from afterword.captures where id = ${noteId} and plan_id = ${p.plan.id}`;
  if (!row || (!p.isPlanner && row.member_id !== p.member.id)) {
    throw new AppError(404, "not_found", "We couldn't find that note.");
  }
  return row;
}

/** Stores one file of a note, encrypted. Photos are checked by their bytes, not their name. */
export async function addNoteFile(
  p: OpenPlan,
  noteId: string,
  file: { name: string; bytes: Buffer },
): Promise<void> {
  canAddNotes(p);
  const note = await openNoteRow(p, noteId);
  if (note.status !== "open") throw new AppError(409, "sent", "This note has already been sent.");
  await storeFile(p.plan.id, p.key, noteId, file, p.actor.id);
}

async function storeFile(
  planId: string,
  key: Buffer,
  noteId: string,
  file: { name: string; bytes: Buffer },
  by: string,
): Promise<void> {
  if (file.bytes.length > FILE_BYTES_MAX) {
    throw new AppError(
      413,
      "too_big",
      "That file is too big to send. Send fewer pages, or a photo of each page.",
    );
  }
  const mime = sniff(file.bytes);
  if (!mime)
    throw new AppError(400, "bad_file", "We can read photos and PDFs. That file is neither.");
  const [{ n } = { n: 0 }] = await pg()<{ n: number }[]>`
    select count(*)::int as n from afterword.files where capture_id = ${noteId} and deleted_at is null`;
  if (n >= NOTE_FILES_MAX)
    throw new AppError(400, "too_many", `A note can have up to ${NOTE_FILES_MAX} photos or files.`);
  const id = newId("f");
  const fk = newFileKey(key, id);
  await putObject(planId, id, encryptBytes(fk.key, id, file.bytes));
  await pg()`
    insert into afterword.files (id, plan_id, capture_id, name_sealed, mime, size, sha256, file_key, created_by)
    values (${id}, ${planId}, ${noteId}, ${seal(key, file.name.slice(0, 200) || "note", fileNameAad(id))},
            ${mime}, ${file.bytes.length}, ${sha256(file.bytes)}, ${fk.sealed}, ${by})`;
}

/** Sends a note to be read. Returns false when it holds nothing to read. */
export async function finishNote(p: OpenPlan, noteId: string): Promise<boolean> {
  canAddNotes(p);
  const note = await openNoteRow(p, noteId);
  if (note.status !== "open") return true;
  const [{ n } = { n: 0 }] = await pg()<{ n: number }[]>`
    select count(*)::int as n from afterword.files where capture_id = ${noteId} and deleted_at is null`;
  if (!note.note_sealed && n === 0) {
    await pg()`delete from afterword.captures where id = ${noteId}`;
    return false;
  }
  await pg()`update afterword.captures set status = 'reading' where id = ${noteId} and status = 'open'`;
  await logEvent(p.actor, {
    planId: p.plan.id,
    action: "note.added",
    target: noteId,
    detail: { files: n },
  });
  return true;
}

/** A note that came by email: stored and sent to be read, or held for the planner. */
export async function noteFromEmail(input: {
  planId: string;
  memberId: string | null;
  emailId: string;
  from: string;
  subject: string | null;
  text: string;
  files: { name: string; bytes: Buffer }[];
  held: string | null;
}): Promise<string | null> {
  const [plan] = await pg()<
    { data_key: string }[]
  >`select data_key from afterword.plans where id = ${input.planId}`;
  if (!plan) return null;
  const key = openPlanKey(input.planId, plan.data_key);
  const id = newId("n");
  const { text, left } = leaveOutSecrets(input.text.slice(0, TEXT_MAX));
  const subject = input.subject ? leaveOutSecrets(input.subject) : null;
  const made = await pg()`
    insert into afterword.captures
      (id, plan_id, created_by, member_id, status, source, note_sealed, from_sealed, subject_sealed, email_id,
       held_reason, left_out)
    values (${id}, ${input.planId}, ${"system:email"}, ${input.memberId}, 'open', 'email',
            ${text ? seal(key, text, aad(id, "note")) : null},
            ${seal(key, input.from, aad(id, "from"))},
            ${subject?.text ? seal(key, subject.text, aad(id, "subject")) : null},
            ${input.emailId}, ${input.held}, ${left + (subject?.left ?? 0)})
    on conflict (email_id) do nothing`;
  if (!made.count) return null;
  for (const f of input.files.slice(0, NOTE_FILES_MAX)) {
    try {
      await storeFile(input.planId, key, id, f, "system:email");
    } catch {
      // A file we can't take (too big, not a photo or PDF) is left out; the rest is still read.
    }
  }
  await pg()`update afterword.captures set status = ${input.held ? "held" : "reading"} where id = ${id}`;
  await logEvent(systemActor("email"), {
    planId: input.planId,
    action: input.held ? "note.held" : "note.added",
    target: id,
    detail: { via: "email" },
  });
  return id;
}

/** The planner lets a held email in, to be read. */
export async function readHeldNote(p: OpenPlan, noteId: string): Promise<void> {
  if (!p.isPlanner) throw new AppError(403, "planner_only", "Only the planner decides this.");
  const rows = await pg()`
    update afterword.captures set status = 'reading', held_reason = null
    where id = ${noteId} and plan_id = ${p.plan.id} and status = 'held'`;
  if (!rows.count) throw new AppError(404, "not_found", "That note isn't waiting any more.");
  await logEvent(p.actor, { planId: p.plan.id, action: "note.let_in", target: noteId });
}

async function photoForReader(
  mime: string,
  bytes: Buffer,
): Promise<NoteInput["images"][number] | null> {
  try {
    const out = await sharp(bytes, { failOn: "none" })
      .rotate()
      .resize({
        width: LONGEST_SIDE,
        height: LONGEST_SIDE,
        fit: "inside",
        withoutEnlargement: true,
      })
      .jpeg({ quality: 85 })
      .toBuffer();
    return { mime: "image/jpeg", bytes: out };
  } catch {
    return mime === "image/jpeg" || mime === "image/png" ? { mime, bytes } : null;
  }
}

/**
 * Reads one note, once: claims it, reads it with the plan's reader, checks every suggestion, and
 * seals the result. A failure is kept as a plain reason; it is retried twice by the cron.
 */
export async function readNote(noteId: string): Promise<NoteStatus | null> {
  const [row] = await pg()<CaptureRow[]>`
    update afterword.captures set claimed_at = now(), attempts = attempts + 1
    where id = ${noteId} and status = 'reading' and attempts < 3
      and (claimed_at is null or claimed_at < now() - interval '5 minutes')
    returning *`;
  if (!row) return null;
  const [plan] = await pg()<{ data_key: string; planner_user_id: string | null }[]>`
    select data_key, planner_user_id from afterword.plans where id = ${row.plan_id}`;
  if (!plan) return null;
  const key = openPlanKey(row.plan_id, plan.data_key);
  const fail = async (why: string) => {
    await pg()`update afterword.captures set status = 'failed', error = ${why}, read_at = now() where id = ${noteId}`;
    return "failed" as const;
  };
  const day = await take([
    { name: "read-d", who: row.plan_id, limit: env().READS_PER_DAY, windowSec: 86_400 },
  ]);
  if (!day.ok) {
    await pg()`update afterword.captures set attempts = attempts - 1, claimed_at = now() + interval '1 hour' where id = ${noteId}`;
    return "reading";
  }
  const own = plan.planner_user_id ? await ownKeyFor(plan.planner_user_id) : null;
  const reader = await readerFor(own);
  if (!reader) return fail("Reading isn't set up yet.");
  const files = await pg()<{ id: string; mime: string; file_key: string; name_sealed: string }[]>`
    select id, mime, file_key, name_sealed from afterword.files
    where capture_id = ${noteId} and deleted_at is null order by created_at`;
  const input: NoteInput = {
    text: row.note_sealed ? unseal(key, row.note_sealed, aad(noteId, "note")) : "",
    images: [],
    pdfs: [],
  };
  for (const f of files) {
    const bytes = decryptBytes(
      openFileKey(key, f.id, f.file_key),
      f.id,
      await getObject(row.plan_id, f.id),
    );
    if (f.mime === "application/pdf") {
      input.pdfs.push({ name: unseal(key, f.name_sealed, fileNameAad(f.id)), bytes });
    } else {
      const img = await photoForReader(f.mime, bytes);
      if (img) input.images.push(img);
    }
  }
  if (!input.text && !input.images.length && !input.pdfs.length) {
    return fail("We couldn't open the photo. Send it as a JPEG, or take it again.");
  }
  // Pages read on Afterword's own key count toward Free's 20 a month (billing.ts); on the
  // planner's own key they cost Afterword nothing and aren't counted. Once per note.
  if (!own) {
    const pages = input.images.length + input.pdfs.length;
    if (!(await takeNotePages(plan.planner_user_id, pages, `note:read:${noteId}`))) {
      return fail(
        "This month's note pages on Free are used up. Keeper reads as many as you like (see Settings), or you can add what's in it yourself.",
      );
    }
  }
  try {
    const reading = checkReading(await reader.read(input));
    await pg()`
      update afterword.captures set status = ${reading.suggestions.length ? "ready" : "done"}, reading_sealed = ${sealJson(key, reading, aad(noteId, "reading"))},
        model = ${`${reader.provider}:${reader.model}`}, error = null, read_at = now()
      where id = ${noteId}`;
    await logEvent(systemActor("reading"), {
      planId: row.plan_id,
      action: "note.read",
      target: noteId,
      detail: {
        suggestions: reading.suggestions.length,
        secrets: reading.secrets,
        by: reader.provider,
      },
    });
    return reading.suggestions.length ? "ready" : "done";
  } catch (e) {
    if (e instanceof ReaderRefused)
      return fail("This note couldn't be read. You can still add what's in it yourself.");
    if (row.attempts >= 3) return fail("We couldn't read this note. Try sending it again.");
    // Left in "reading": the cron tries again after five minutes.
    console.error("note.read failed", { note: noteId, error: (e as Error).name });
    return "reading";
  }
}

/** Every note waiting to be read, for the cron: the ones nobody is reading right now. */
export async function readWaitingNotes(limit = 5): Promise<number> {
  const rows = await pg()<{ id: string }[]>`
    select id from afterword.captures where status = 'reading' and attempts < 3
      and (claimed_at is null or claimed_at < now() - interval '5 minutes')
    order by created_at limit ${limit}`;
  let n = 0;
  for (const r of rows) if (await readNote(r.id)) n++;
  return n;
}

function shape(p: OpenPlan, row: CaptureRow, files: NoteFile[], names: Map<string, string>): Note {
  const k = p.key;
  return {
    id: row.id,
    source: row.source,
    status: row.status,
    text: row.note_sealed ? unseal(k, row.note_sealed, aad(row.id, "note")) : "",
    from: row.from_sealed ? unseal(k, row.from_sealed, aad(row.id, "from")) : null,
    subject: row.subject_sealed ? unseal(k, row.subject_sealed, aad(row.id, "subject")) : null,
    heldReason: row.held_reason,
    secrets: row.left_out,
    error: row.error,
    addedBy: row.member_id ? (names.get(row.member_id) ?? null) : null,
    createdAt: row.created_at,
    files,
    reading: row.reading_sealed
      ? unsealJson<Reading>(k, row.reading_sealed, aad(row.id, "reading"))
      : null,
  };
}

async function filesOf(p: OpenPlan, noteIds: string[]): Promise<Map<string, NoteFile[]>> {
  const out = new Map<string, NoteFile[]>();
  if (!noteIds.length) return out;
  const rows = await pg()<
    { id: string; capture_id: string; name_sealed: string; mime: string; size: number }[]
  >`
    select id, capture_id, name_sealed, mime, size from afterword.files
    where capture_id = any(${noteIds}) and deleted_at is null order by created_at`;
  for (const f of rows) {
    const list = out.get(f.capture_id) ?? [];
    list.push({
      id: f.id,
      name: unseal(p.key, f.name_sealed, fileNameAad(f.id)),
      mime: f.mime,
      size: f.size,
    });
    out.set(f.capture_id, list);
  }
  return out;
}

/** How many notes wait for this person: to check, or (for the planner) to let in. */
export async function notesWaiting(p: OpenPlan): Promise<number> {
  const [r] = await pg()<{ n: number }[]>`
    select count(*)::int as n from afterword.captures
    where plan_id = ${p.plan.id} and (status = 'ready' or (status = 'held' and ${p.isPlanner}))
      and (${p.isPlanner} or member_id = ${p.member.id})`;
  return r?.n ?? 0;
}

export async function listNotes(p: OpenPlan, names: Map<string, string>): Promise<Note[]> {
  const rows = await pg()<CaptureRow[]>`
    select * from afterword.captures
    where plan_id = ${p.plan.id} and status <> 'open'
      and (${p.isPlanner} or member_id = ${p.member.id})
    order by created_at desc limit 100`;
  const files = await filesOf(
    p,
    rows.map((r) => r.id),
  );
  return rows.map((r) => shape(p, r, files.get(r.id) ?? [], names));
}

export async function getNote(
  p: OpenPlan,
  noteId: string,
  names: Map<string, string>,
): Promise<Note> {
  const row = await openNoteRow(p, noteId);
  const files = await filesOf(p, [row.id]);
  return shape(p, row, files.get(row.id) ?? [], names);
}

/** A note's photo or PDF, decrypted, for the person checking it. */
export async function noteFile(
  p: OpenPlan,
  noteId: string,
  fileId: string,
): Promise<{ mime: string; bytes: Buffer }> {
  await openNoteRow(p, noteId);
  const [f] = await pg()<{ id: string; mime: string; file_key: string }[]>`
    select id, mime, file_key from afterword.files
    where id = ${fileId} and capture_id = ${noteId} and plan_id = ${p.plan.id} and deleted_at is null`;
  if (!f) throw new AppError(404, "not_found", "We couldn't find that file.");
  const bytes = decryptBytes(
    openFileKey(p.key, f.id, f.file_key),
    f.id,
    await getObject(p.plan.id, f.id),
  );
  return { mime: f.mime, bytes };
}

async function decide(
  p: OpenPlan,
  noteId: string,
  suggestionId: string,
  change: (s: Suggestion, actor: Actor) => Promise<Partial<Suggestion>>,
): Promise<Suggestion> {
  canAddNotes(p);
  const row = await openNoteRow(p, noteId);
  if (row.status !== "ready" || !row.reading_sealed) {
    throw new AppError(409, "not_ready", "This note isn't ready to check.");
  }
  const reading = unsealJson<Reading>(p.key, row.reading_sealed, aad(noteId, "reading"));
  const s = reading.suggestions.find((x) => x.id === suggestionId);
  if (!s) throw new AppError(404, "not_found", "We couldn't find that suggestion.");
  if (s.state !== "waiting") return s;
  Object.assign(s, await change(s, p.actor));
  const left = reading.suggestions.filter((x) => x.state === "waiting").length;
  await pg()`
    update afterword.captures set reading_sealed = ${sealJson(p.key, reading, aad(noteId, "reading"))},
      status = ${left ? "ready" : "done"}
    where id = ${noteId}`;
  return s;
}

/**
 * Saves a suggestion, as the person changed it, into the plan. Every number the reader found, and
 * the person kept, must be ticked as checked against the note (`checked`, by field key).
 */
export async function keepSuggestion(
  p: OpenPlan,
  noteId: string,
  suggestionId: string,
  values: Record<string, string>,
  checked: ReadonlySet<string> = new Set(),
): Promise<{ itemId: string }> {
  let itemId = "";
  await decide(p, noteId, suggestionId, async (s) => {
    const kind = kindOf(s.kind);
    if (!kind) throw new AppError(400, "bad_kind", "That kind of entry no longer exists.");
    const unchecked = numbersToCheck(s.values).filter(
      (k) => /\d{2,}/.test(values[k] ?? "") && !checked.has(k),
    );
    if (unchecked.length) {
      const labels = unchecked.map((k) => kind.fields.find((f) => f.key === k)?.label ?? k);
      throw new AppError(
        400,
        "check_numbers",
        `Check ${labels.join(" and ")} against your note, and tick the box beside ${unchecked.length === 1 ? "it" : "each"}.`,
      );
    }
    const row = await openNoteRow(p, noteId);
    const saved = await addItem(p, {
      kind: s.kind,
      values,
      source: row.source,
      refuseSecrets: true,
    });
    itemId = saved.item.id;
    return { state: "kept", itemId };
  });
  return { itemId };
}

export async function setAsideSuggestion(
  p: OpenPlan,
  noteId: string,
  suggestionId: string,
): Promise<void> {
  await decide(p, noteId, suggestionId, async () => ({ state: "dismissed" }));
}

/** Deletes a note and its files now. What was kept stays in the plan. */
export async function removeNote(p: OpenPlan, noteId: string): Promise<void> {
  await openNoteRow(p, noteId);
  await dropNotes(p.plan.id, [noteId]);
  await logEvent(p.actor, { planId: p.plan.id, action: "note.removed", target: noteId });
}

async function dropNotes(planId: string, ids: string[]): Promise<void> {
  if (!ids.length) return;
  const files = await pg()<{ id: string }[]>`
    select id from afterword.files where capture_id = any(${ids}) and plan_id = ${planId}`;
  if (files.length)
    await deleteObjects(
      planId,
      files.map((f) => f.id),
    );
  await pg()`delete from afterword.files where capture_id = any(${ids}) and plan_id = ${planId}`;
  await pg()`delete from afterword.captures where id = any(${ids}) and plan_id = ${planId}`;
}

/** Daily: notes older than 30 days, and notes left open for a day, are deleted with their files. */
export async function sweepNotes(): Promise<number> {
  const rows = await pg()<{ id: string; plan_id: string }[]>`
    select id, plan_id from afterword.captures
    where created_at < now() - interval '30 days'
       or (status = 'open' and created_at < now() - interval '1 day')`;
  const byPlan = new Map<string, string[]>();
  for (const r of rows) byPlan.set(r.plan_id, [...(byPlan.get(r.plan_id) ?? []), r.id]);
  for (const [planId, ids] of byPlan) await dropNotes(planId, ids);
  return rows.length;
}
