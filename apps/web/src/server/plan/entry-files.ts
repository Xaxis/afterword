/**
 * Papers and photos kept with an entry: a scan of the will, the front of a policy, the deed. Each
 * file is sealed with its own key under the plan's (crypto.ts), and follows its entry: whoever may
 * see the entry may open its files, whoever may change it may add or remove them, and a release
 * passes them on with it. Every call goes through an opened plan and getItem(), so who may do what
 * is decided in one place (@afterword/core/sharing).
 *
 * Removing is gentle, like entries: a removed file can be brought back for 30 days, then the daily
 * sweep deletes it, and its stored bytes, for good.
 */

import { admission, requireWithin } from "../billing";
import {
  decryptBytes,
  encryptBytes,
  newFileKey,
  newId,
  openFileKey,
  seal,
  sha256,
  unseal,
} from "../crypto";
import { pg } from "../db";
import { logEvent } from "../events";
import { AppError } from "../http";
import { deleteObjects, getObject, putObject } from "../storage";
import { type OpenPlan, requireNotReleased, touchPlan } from "./access";
import { getItem } from "./items";
import { FILE_BYTES_MAX, sniff } from "./notes";

export const ENTRY_FILES_MAX = 20;
/** What one plan keeps in papers and photos while billing isn't set up (Free's allowance). */
export const PLAN_FILE_BYTES_MAX = 100 * 1024 * 1024;

const nameAad = (id: string) => `file:${id}:name`;

export interface EntryFile {
  id: string;
  name: string;
  mime: string;
  size: number;
  createdAt: Date;
  createdBy: string | null;
}

interface FileRow {
  id: string;
  name_sealed: string;
  mime: string;
  size: number;
  file_key: string;
  created_at: Date;
  created_by: string | null;
}

function shown(key: Buffer, r: FileRow): EntryFile {
  return {
    id: r.id,
    name: unseal(key, r.name_sealed, nameAad(r.id)),
    mime: r.mime,
    size: r.size,
    createdAt: r.created_at,
    createdBy: r.created_by,
  };
}

async function editable(p: OpenPlan, itemId: string) {
  requireNotReleased(p);
  const item = await getItem(p, itemId);
  if (!item.canEdit) {
    throw new AppError(403, "read_only", "You can see this entry's papers but not change them.");
  }
  return item;
}

/** The files kept with an entry, oldest first, for anyone who may see the entry. */
export async function listEntryFiles(p: OpenPlan, itemId: string): Promise<EntryFile[]> {
  await getItem(p, itemId);
  return filesOf(p.key, p.plan.id, itemId);
}

/**
 * The files of an entry the caller has already been allowed to see: through getItem() for a
 * person in the circle, or a letter's own link (letters.ts) for the one person it was sent to.
 */
export async function filesOf(key: Buffer, planId: string, itemId: string): Promise<EntryFile[]> {
  const rows = await pg()<FileRow[]>`
    select * from afterword.files
    where item_id = ${itemId} and plan_id = ${planId} and capture_id is null and deleted_at is null
    order by created_at`;
  return rows.map((r) => shown(key, r));
}

/** The names of the files kept with each entry, for the printed plan. Ask only about entries this
 * person can already see. */
export async function entryFileNames(
  p: OpenPlan,
  itemIds: string[],
): Promise<Map<string, string[]>> {
  if (!itemIds.length) return new Map();
  const rows = await pg()<{ id: string; item_id: string; name_sealed: string }[]>`
    select id, item_id, name_sealed from afterword.files
    where plan_id = ${p.plan.id} and item_id = any(${itemIds}) and capture_id is null
      and deleted_at is null
    order by created_at`;
  const out = new Map<string, string[]>();
  for (const r of rows) {
    out.set(r.item_id, [
      ...(out.get(r.item_id) ?? []),
      unseal(p.key, r.name_sealed, nameAad(r.id)),
    ]);
  }
  return out;
}

export async function addEntryFile(
  p: OpenPlan,
  itemId: string,
  file: { name: string; bytes: Buffer },
): Promise<EntryFile> {
  const item = await editable(p, itemId);
  if (file.bytes.length > FILE_BYTES_MAX) {
    throw new AppError(
      413,
      "too_big",
      "That file is too big. Add a photo of each page, or a shorter PDF.",
    );
  }
  const mime = sniff(file.bytes);
  if (!mime)
    throw new AppError(400, "bad_file", "Afterword keeps photos and PDFs. That file is neither.");
  const [use] = await pg()<{ here: number; bytes: number }[]>`
    select count(*) filter (where item_id = ${itemId})::int as here,
           coalesce(sum(size), 0)::bigint::float8 as bytes
    from afterword.files
    where plan_id = ${p.plan.id} and capture_id is null and deleted_at is null`;
  if ((use?.here ?? 0) >= ENTRY_FILES_MAX) {
    throw new AppError(
      400,
      "too_many",
      `An entry can keep up to ${ENTRY_FILES_MAX} papers and photos.`,
    );
  }
  const after = (use?.bytes ?? 0) + file.bytes.length;
  if (admission()) {
    // Billing decides: Free holds 100 MB, Keeper 10 GB (billing.ts).
    await requireWithin(p.plan.planner_user_id, "storage_mb", Math.ceil(after / 1e6), (limit) =>
      p.isPlanner
        ? `Your plan is on Free, which holds ${limit} MB of papers and photos, and this would go over. Keeper holds 10 GB: see Settings. Or remove some you no longer need.`
        : `This plan holds ${limit} MB of papers and photos, and this would go over. Remove some that are no longer needed first.`,
    );
  } else if (after > PLAN_FILE_BYTES_MAX) {
    throw new AppError(
      413,
      "plan_full",
      "Your plan holds 100 MB of papers and photos, and this would go over. Remove some you no longer need first.",
    );
  }
  const id = newId("f");
  const fk = newFileKey(p.key, id);
  const name =
    file.name.trim().slice(0, 200) || (mime === "application/pdf" ? "Document" : "Photo");
  await putObject(p.plan.id, id, encryptBytes(fk.key, id, file.bytes));
  await pg().begin(async (tx) => {
    await tx`
      insert into afterword.files (id, plan_id, item_id, name_sealed, mime, size, sha256, file_key, created_by)
      values (${id}, ${p.plan.id}, ${itemId}, ${seal(p.key, name, nameAad(id))}, ${mime},
              ${file.bytes.length}, ${sha256(file.bytes)}, ${fk.sealed}, ${p.actor.id})`;
    await logEvent(
      p.actor,
      {
        planId: p.plan.id,
        action: "file.added",
        target: itemId,
        detail: { kind: item.kind.key, file: id },
      },
      tx,
    );
    await touchPlan(p.plan.id, tx);
  });
  return (await listEntryFiles(p, itemId)).find((f) => f.id === id)!;
}

/** A file's bytes, for anyone who may see its entry. */
export async function entryFile(
  p: OpenPlan,
  itemId: string,
  fileId: string,
): Promise<{ name: string; mime: string; bytes: Buffer }> {
  await getItem(p, itemId);
  return fileBytes(p.key, p.plan.id, itemId, fileId);
}

/** A file's bytes, for a caller already allowed to see its entry (see filesOf). */
export async function fileBytes(
  key: Buffer,
  planId: string,
  itemId: string,
  fileId: string,
): Promise<{ name: string; mime: string; bytes: Buffer }> {
  const [f] = await pg()<FileRow[]>`
    select * from afterword.files
    where id = ${fileId} and item_id = ${itemId} and plan_id = ${planId} and capture_id is null
      and deleted_at is null`;
  if (!f) throw new AppError(404, "not_found", "We couldn't find that file.");
  const bytes = decryptBytes(
    openFileKey(key, f.id, f.file_key),
    f.id,
    await getObject(planId, f.id),
  );
  return { name: unseal(key, f.name_sealed, nameAad(f.id)), mime: f.mime, bytes };
}

async function setRemoved(
  p: OpenPlan,
  itemId: string,
  fileId: string,
  removed: boolean,
): Promise<string> {
  const item = await editable(p, itemId);
  const [f] = removed
    ? await pg()<{ name_sealed: string }[]>`
        update afterword.files set deleted_at = now()
        where id = ${fileId} and item_id = ${itemId} and plan_id = ${p.plan.id}
          and capture_id is null and deleted_at is null
        returning name_sealed`
    : await pg()<{ name_sealed: string }[]>`
        update afterword.files set deleted_at = null
        where id = ${fileId} and item_id = ${itemId} and plan_id = ${p.plan.id}
          and capture_id is null and deleted_at > now() - interval '30 days'
        returning name_sealed`;
  if (!f) throw new AppError(404, "not_found", "We couldn't find that file.");
  await logEvent(p.actor, {
    planId: p.plan.id,
    action: removed ? "file.removed" : "file.restored",
    target: itemId,
    detail: { kind: item.kind.key, file: fileId },
  });
  await touchPlan(p.plan.id);
  return unseal(p.key, f.name_sealed, nameAad(fileId));
}

/** Removes a file from its entry; it can be brought back for 30 days. Returns its name. */
export function removeEntryFile(p: OpenPlan, itemId: string, fileId: string): Promise<string> {
  return setRemoved(p, itemId, fileId, true);
}

export function restoreEntryFile(p: OpenPlan, itemId: string, fileId: string): Promise<string> {
  return setRemoved(p, itemId, fileId, false);
}

/**
 * Daily: deletes, with their stored bytes, files removed 30 days ago, files whose entry was
 * removed 30 days ago, and files left with no entry and no note. Run before entries are swept.
 */
export async function sweepEntryFiles(): Promise<number> {
  const rows = await pg()<{ id: string; plan_id: string }[]>`
    select f.id, f.plan_id from afterword.files f
    left join afterword.items i on i.id = f.item_id
    where f.capture_id is null
      and (f.deleted_at < now() - interval '30 days'
           or f.item_id is null
           or i.deleted_at < now() - interval '30 days')`;
  const byPlan = new Map<string, string[]>();
  for (const r of rows) byPlan.set(r.plan_id, [...(byPlan.get(r.plan_id) ?? []), r.id]);
  for (const [planId, ids] of byPlan) {
    await deleteObjects(planId, ids);
    await pg()`delete from afterword.files where id = any(${ids})`;
  }
  return rows.length;
}
