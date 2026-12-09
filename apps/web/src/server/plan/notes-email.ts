/**
 * Notes by email. A planner gives their plan its own address and decides who may send to it: only
 * them, or them and their helpers. Mail to it is checked before anything in it is read:
 *
 * - The webhook is Resend's, signed (svix.ts), handled once, and only for addresses we issued.
 * - The sender must be someone the planner allowed, and the mail must be signed by the sender's
 *   domain (DKIM) with neither SPF nor DMARC failing (core/email.ts trustGate). Anything else is
 *   held for the planner to let in or delete; we never reply to it.
 * - Its text is cleaned of hidden content; it is data, never instructions, to the reader.
 * - After reading, the sender gets a short reply: what was found, and a link to check it.
 */

import { randomBytes } from "node:crypto";
import type { Reading } from "@afterword/core";
import { bareAddress, cleanEmail, stripInvisible, trustGate } from "@afterword/core/email";
import { z } from "zod";
import { take } from "../auth/limits";
import { pg } from "../db";
import { env } from "../env";
import { logEvent } from "../events";
import { AppError } from "../http";
import { inboundOn, mailbox, TooBig } from "../inbound/mailbox";
import { signedBySvix } from "../inbound/svix";
import { letter, sendQuietly } from "../mail";
import { firstName, type OpenPlan } from "./access";
import { FILE_BYTES_MAX, NOTE_FILES_MAX, noteFromEmail, readNote } from "./notes";

export type NotesFrom = "off" | "planner" | "helpers";
export const MAILS_PER_DAY = 30;
const BODY_MAX = 256 * 1024;
const ALPHABET = "abcdefghjkmnpqrstuvwxyz23456789";

function randomLocal(n: number): string {
  let out = "";
  for (const b of randomBytes(n * 2)) {
    if (b < 248 && out.length < n) out += ALPHABET[b % ALPHABET.length];
  }
  return out;
}

/** "margaret.k7q2m9x4p3w8": the planner's first name, so it's recognizable, then 12 random letters. */
function newLocal(planName: string): string {
  const name = firstName(planName)
    .normalize("NFKD")
    .replace(/[^A-Za-z]/g, "")
    .toLowerCase()
    .slice(0, 16);
  return `${name ? `${name}.` : ""}${randomLocal(12)}`;
}

export interface NotesAddress {
  /** Whether this server can receive mail at all yet. */
  on: boolean;
  address: string | null;
  from: NotesFrom;
  /** Whether the person looking may send to it. */
  mayUse: boolean;
  yourAddress: string;
  whyNot: string;
  ownerName: string;
}

export async function notesAddressFor(p: OpenPlan): Promise<NotesAddress> {
  const [row] = await pg()<{ notes_address: string | null; notes_from: NotesFrom }[]>`
    select notes_address, notes_from from afterword.plans where id = ${p.plan.id}`;
  const from = row?.notes_from ?? "off";
  const on = inboundOn();
  const mayUse =
    on && (from === "helpers" ? p.role !== "trusted" : from === "planner" ? p.isPlanner : false);
  const owner = firstName(p.name);
  return {
    on,
    address:
      row?.notes_address && from !== "off" ? `${row.notes_address}@${env().INBOUND_DOMAIN}` : null,
    from,
    mayUse,
    yourAddress: p.member.email,
    whyNot: from === "planner" ? `${owner} has set notes by email for ${owner} only.` : "",
    ownerName: owner,
  };
}

export async function setNotesFrom(
  p: OpenPlan,
  fresh: boolean,
  raw: string,
  renew = false,
): Promise<void> {
  if (!p.isPlanner) throw new AppError(403, "planner_only", "Only the planner decides this.");
  if (!fresh)
    throw new AppError(
      403,
      "not_fresh",
      "To change this, please sign in again first. It keeps your plan safe.",
    );
  const from = z.enum(["off", "planner", "helpers"]).safeParse(raw);
  if (!from.success) throw new AppError(400, "bad_choice", "Please choose one of the options.");
  const [row] = await pg()<
    { notes_address: string | null }[]
  >`select notes_address from afterword.plans where id = ${p.plan.id}`;
  const address =
    from.data === "off"
      ? (row?.notes_address ?? null)
      : renew || !row?.notes_address
        ? newLocal(p.name)
        : row.notes_address;
  await pg()`update afterword.plans set notes_from = ${from.data}, notes_address = ${address} where id = ${p.plan.id}`;
  await logEvent(p.actor, {
    planId: p.plan.id,
    action: renew ? "notes_email.renewed" : "notes_email.changed",
    detail: { from: from.data },
  });
}

const Event = z.object({
  type: z.string().max(100),
  data: z
    .object({
      email_id: z.string().min(1).max(200),
      to: z.array(z.string().max(998)).max(100).default([]),
      cc: z.array(z.string().max(998)).max(100).default([]),
      received_for: z.array(z.string().max(998)).max(100).default([]),
    })
    .optional(),
});

/**
 * The webhook: checks the signature, keeps only mail to an address we issued for a plan that takes
 * notes, records it once, and answers. Taking the mail in happens after (takeEmail).
 */
export async function receiveNotesWebhook(
  body: string,
  headers: Headers,
  now = new Date(),
): Promise<{ status: number; eventId?: string }> {
  if (!inboundOn()) return { status: 404 };
  if (body.length > BODY_MAX) return { status: 413 };
  const signed = signedBySvix(
    body,
    {
      id: headers.get("svix-id"),
      timestamp: headers.get("svix-timestamp"),
      signature: headers.get("svix-signature"),
    },
    env().RESEND_WEBHOOK_SECRET!,
    now,
  );
  if (!signed) return { status: 401 };
  let event: z.infer<typeof Event>;
  try {
    event = Event.parse(JSON.parse(body));
  } catch {
    return { status: 400 };
  }
  if (event.type !== "email.received" || !event.data) return { status: 200 };
  const at = `@${env().INBOUND_DOMAIN}`;
  const locals = [
    ...new Set([...event.data.to, ...event.data.cc, ...event.data.received_for].map(bareAddress)),
  ]
    .filter((a) => a.endsWith(at))
    .map((a) => a.slice(0, -at.length))
    .filter((l) => /^[a-z0-9.]{12,40}$/.test(l));
  if (!locals.length) return { status: 200 };
  const [plan] = await pg()<{ id: string }[]>`
    select id from afterword.plans where notes_address = any(${locals}) and notes_from <> 'off' limit 1`;
  if (!plan) return { status: 200 };
  const day = await take([
    { name: "mail-d", who: plan.id, limit: MAILS_PER_DAY, windowSec: 86_400 },
  ]);
  if (!day.ok) return { status: 200 };
  const id = headers.get("svix-id")!;
  const made = await pg()`
    insert into afterword.inbound_events (svix_id, plan_id, email_id) values (${id}, ${plan.id}, ${event.data.email_id})
    on conflict (svix_id) do nothing`;
  return made.count ? { status: 200, eventId: id } : { status: 200 };
}

/** Who may email notes to this plan, by address. */
async function senders(planId: string, from: NotesFrom): Promise<Map<string, string>> {
  if (from === "off") return new Map();
  const rows = await pg()<{ id: string; email: string; account: string | null }[]>`
    select m.id, m.email, u.email as account from afterword.members m
    left join afterword.users u on u.id = m.user_id
    where m.plan_id = ${planId} and m.removed_at is null and m.accepted_at is not null
      and m.approved_at is not null
      and (m.role = 'planner' or (${from === "helpers"} and m.role = 'helper'))`;
  const out = new Map<string, string>();
  for (const r of rows) {
    out.set(bareAddress(r.email), r.id);
    if (r.account) out.set(bareAddress(r.account), r.id);
  }
  return out;
}

/** Fetches one recorded email, checks it, stores it as a note, reads it and replies. */
export async function takeEmail(eventId: string): Promise<"read" | "held" | "skipped" | null> {
  const [ev] = await pg()<{ svix_id: string; plan_id: string; email_id: string }[]>`
    update afterword.inbound_events set attempts = attempts + 1
    where svix_id = ${eventId} and taken_at is null and attempts < 3
    returning svix_id, plan_id, email_id`;
  if (!ev) return null;
  const [plan] = await pg()<
    { notes_from: NotesFrom }[]
  >`select notes_from from afterword.plans where id = ${ev.plan_id}`;
  const done = () =>
    pg()`update afterword.inbound_events set taken_at = now() where svix_id = ${eventId}`;
  if (!plan || plan.notes_from === "off") {
    await done();
    return "skipped";
  }
  const box = mailbox();
  const mail = await box.get(ev.email_id);
  const from = bareAddress(mail.from ?? "");
  const allowed = await senders(ev.plan_id, plan.notes_from);
  const gate = trustGate({ from, senders: [...allowed.keys()], ...mail.auth });
  const held = gate.ok
    ? null
    : allowed.has(from)
      ? "We couldn't confirm it really came from that address."
      : "It came from an address that isn't allowed to send notes to this plan.";
  const { text } = cleanEmail(mail.html, mail.text);
  const files: { name: string; bytes: Buffer }[] = [];
  for (const a of (await box.attachments(ev.email_id)).slice(0, NOTE_FILES_MAX * 2)) {
    if (files.length >= NOTE_FILES_MAX) break;
    // A small inline picture is a signature or a logo, not a note.
    if (a.inline && (a.size ?? 0) < 40_000) continue;
    try {
      files.push({
        name: stripInvisible(a.filename ?? "attachment").text.slice(0, 200),
        bytes: await box.download(a.url, FILE_BYTES_MAX),
      });
    } catch (e) {
      if (!(e instanceof TooBig)) throw e;
    }
  }
  const noteId = await noteFromEmail({
    planId: ev.plan_id,
    memberId: allowed.get(from) ?? null,
    emailId: ev.email_id,
    from: from.slice(0, 320),
    subject: mail.subject ? stripInvisible(mail.subject).text.trim().slice(0, 300) || null : null,
    text,
    files,
    held,
  });
  await done();
  if (!noteId) return "skipped";
  if (held) return "held";
  await readNote(noteId);
  await replyToSender(ev.plan_id, noteId, from);
  return "read";
}

async function replyToSender(planId: string, noteId: string, to: string): Promise<void> {
  const [row] = await pg()<
    { status: string; reading_sealed: string | null; left_out: number; data_key: string }[]
  >`
    select c.status, c.reading_sealed, c.left_out, p.data_key from afterword.captures c
    join afterword.plans p on p.id = c.plan_id where c.id = ${noteId}`;
  if (!row) return;
  const url = `${env().PUBLIC_ORIGIN}/plan/${planId}/notes/${noteId}`;
  if (row.status !== "ready" && row.status !== "done") {
    await sendQuietly(
      letter({
        to,
        subject: "We got your note",
        heading: "We got your note",
        body: ["We'll read it shortly. You can see it in Afterword, under Notes and photos."],
        action: { label: "Open my note", url },
        key: `note-reply:${noteId}`,
      }),
    );
    return;
  }
  const { openPlanKey, unsealJson } = await import("../crypto");
  const reading = unsealJson<Reading>(
    openPlanKey(planId, row.data_key),
    row.reading_sealed!,
    `capture:${noteId}:reading`,
  );
  const n = reading.suggestions.length;
  await sendQuietly(
    letter({
      to,
      subject: n
        ? `We read your note: ${n} ${n === 1 ? "thing" : "things"} to check`
        : "We read your note",
      heading: n
        ? `We found ${n} ${n === 1 ? "thing" : "things"} for your plan`
        : "We read your note",
      body: [
        ...(reading.summary ? [reading.summary] : []),
        n
          ? "Nothing is saved until you check it. It only takes a minute."
          : "We didn't find anything for your plan in it. If we missed something, you can add it yourself.",
        ...(reading.secrets + row.left_out
          ? [
              "Your note had what looks like a password or a full number. We left it out and didn't keep it: Afterword never stores those.",
            ]
          : []),
      ],
      action: { label: n ? "Check my note" : "Open my note", url },
      key: `note-reply:${noteId}`,
    }),
  );
}

/** For the cron: mail recorded but not yet taken in (a failure, or a slow minute). */
export async function takeWaitingEmail(limit = 5): Promise<number> {
  const rows = await pg()<{ svix_id: string }[]>`
    select svix_id from afterword.inbound_events
    where taken_at is null and attempts < 3 and received_at < now() - interval '2 minutes'
    order by received_at limit ${limit}`;
  let n = 0;
  for (const r of rows) {
    try {
      if (await takeEmail(r.svix_id)) n++;
    } catch {
      // Tried again next time, up to three times.
    }
  }
  return n;
}
