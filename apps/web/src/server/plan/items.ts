/**
 * Entries in a plan: adding, reading, changing and removing them, each through an opened plan
 * (access.ts), so who may do what is decided in one place (@afterword/core/sharing). Titles and
 * fields are sealed with the plan's key, bound to the entry they belong to.
 *
 * Removing is gentle: an entry is marked removed and can be brought back for 30 days, then the
 * daily sweep deletes it for good. Nothing a person typed is ever lost to a mistaken tap.
 */
import {
  answersFor,
  canEditEntry,
  canSeeEntry,
  canShare,
  cleanValues,
  type Entry,
  entryTitle,
  type Finding,
  findSecretsIn,
  type Kind,
  kindOf,
  neverKept,
  SECTIONS,
  Sharing,
  type Sharing as SharingT,
  type Values,
  widens,
} from "@afterword/core";
import { requireWithin } from "../billing";
import { newId, seal, unseal } from "../crypto";
import { pg } from "../db";
import { logEvent } from "../events";
import { AppError } from "../http";
import { type OpenPlan, requireNotReleased, touchPlan } from "./access";
import { requireNotPaused } from "./safeguards";

export interface ItemRow {
  id: string;
  plan_id: string;
  section: string;
  kind: string;
  title_sealed: string;
  data_sealed: string;
  sharing: SharingT;
  status: "done" | "draft";
  source: string | null;
  created_by: string | null;
  updated_by: string | null;
  created_at: Date;
  updated_at: Date;
  reviewed_at: Date | null;
  rev: number;
  deleted_at: Date | null;
  deleted_by: string | null;
}

export interface Item {
  id: string;
  kind: Kind;
  title: string;
  values: Values;
  sharing: SharingT;
  status: "done" | "draft";
  source: string | null;
  createdBy: string | null;
  updatedBy: string | null;
  createdAt: Date;
  updatedAt: Date;
  /** When someone last looked at it and said it's still right, if ever. */
  reviewedAt: Date | null;
  rev: number;
  canEdit: boolean;
}

/** An entry nobody has changed or looked at for this long is worth a look again (NIA: yearly). */
export const LOOK_AGAIN_DAYS = 365;

/** When the entry was last known to be right: changed, or looked at and kept. */
export function lastLooked(i: Pick<Item, "updatedAt" | "reviewedAt">): Date {
  return i.reviewedAt && i.reviewedAt > i.updatedAt ? i.reviewedAt : i.updatedAt;
}

const titleAad = (id: string) => `item:${id}:title`;

/** An entry as the sharing rules see it, for this person: what a new helper waits for included. */
const entryOf = (p: OpenPlan, r: Pick<ItemRow, "sharing" | "section" | "created_by">): Entry => ({
  sharing: r.sharing,
  section: r.section,
  mine: !!r.created_by && (p.selfIds ?? [p.actor.id]).includes(r.created_by),
});
const dataAad = (id: string) => `item:${id}:data`;

function open(p: OpenPlan, row: ItemRow): Item | null {
  const kind = kindOf(row.kind);
  if (!kind) return null;
  return {
    id: row.id,
    kind,
    title: unseal(p.key, row.title_sealed, titleAad(row.id)),
    values: JSON.parse(unseal(p.key, row.data_sealed, dataAad(row.id))) as Values,
    sharing: row.sharing,
    status: row.status,
    source: row.source,
    createdBy: row.created_by,
    updatedBy: row.updated_by,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    reviewedAt: row.reviewed_at,
    rev: row.rev,
    canEdit: canEditEntry(p.viewer, entryOf(p, row), p.state),
  };
}

/** Every entry this person may see in the plan, optionally of one section or kind. */
export async function listItems(
  p: OpenPlan,
  opts: { section?: string; kind?: string; includeDrafts?: boolean } = {},
): Promise<Item[]> {
  const rows = await pg()<ItemRow[]>`
    select * from afterword.items
    where plan_id = ${p.plan.id} and deleted_at is null
      ${opts.section ? pg()`and section = ${opts.section}` : pg()``}
      ${opts.kind ? pg()`and kind = ${opts.kind}` : pg()``}
      ${opts.includeDrafts ? pg()`` : pg()`and status = 'done'`}
    order by created_at`;
  return rows
    .filter((r) => canSeeEntry(p.viewer, entryOf(p, r), p.state))
    .map((r) => open(p, r))
    .filter((i): i is Item => i !== null);
}

export async function getItem(p: OpenPlan, id: string): Promise<Item> {
  if (!/^i_[0-9A-Za-z]{14}$/.test(id)) throw new AppError(404, "not_found", "No such entry.");
  const [row] = await pg()<ItemRow[]>`
    select * from afterword.items where id = ${id} and plan_id = ${p.plan.id} and deleted_at is null`;
  if (!row || !canSeeEntry(p.viewer, entryOf(p, row), p.state)) {
    throw new AppError(404, "not_found", "That entry isn't here any more.");
  }
  const item = open(p, row);
  if (!item) throw new AppError(404, "not_found", "That entry isn't here any more.");
  return item;
}

/** How many finished entries of each kind this person can see: for progress. */
export async function countKinds(p: OpenPlan): Promise<Record<string, number>> {
  const rows = await pg()<
    { kind: string; sharing: SharingT; section: string; created_by: string | null }[]
  >`
    select kind, sharing, section, created_by from afterword.items
    where plan_id = ${p.plan.id} and deleted_at is null and status = 'done'`;
  const counts: Record<string, number> = {};
  for (const r of rows) {
    if (canSeeEntry(p.viewer, entryOf(p, r), p.state)) counts[r.kind] = (counts[r.kind] ?? 0) + 1;
  }
  return counts;
}

/** The essentials the planner said don't apply, and the ones they weren't sure about. */
export async function skipsOf(p: OpenPlan): Promise<{ skipped: Set<string>; unsure: Set<string> }> {
  const rows = await pg()<{ kind: string; unsure: boolean }[]>`
    select kind, unsure from afterword.skips where plan_id = ${p.plan.id}`;
  return {
    skipped: new Set(rows.filter((r) => !r.unsure).map((r) => r.kind)),
    unsure: new Set(rows.filter((r) => r.unsure).map((r) => r.kind)),
  };
}

/** A full SSN, card number or recovery phrase is never saved, by anyone, on any path. */
function refuse(found: Finding[]): void {
  if (found.length) throw new AppError(400, "secret", found.map((w) => w.message).join(" "));
}

export interface Saved {
  item: Item;
  warnings: Finding[];
}

/**
 * Adds an entry. Its sharing is the kind's default unless the planner gives another. Secrets
 * spotted in the values come back as warnings; with `refuseSecrets` (the connector), nothing is
 * saved while any are there.
 */
export async function addItem(
  p: OpenPlan,
  input: {
    kind: string;
    values: Record<string, unknown>;
    sharing?: unknown;
    status?: "done" | "draft";
    source?: string;
    refuseSecrets?: boolean;
  },
): Promise<Saved> {
  requireNotReleased(p);
  const kind = kindOf(input.kind);
  if (!kind)
    throw new AppError(400, "bad_kind", `There's no kind of entry called "${input.kind}".`);
  if (p.role === "trusted") {
    throw new AppError(403, "read_only", "You can read this plan but not add to it.");
  }
  const { values, errors } = cleanValues(kind.fields, input.values);
  const firstError = Object.entries(errors)[0];
  if (firstError) {
    const f = kind.fields.find((x) => x.key === firstError[0]);
    throw new AppError(400, "bad_value", `${f?.label ?? firstError[0]}: ${firstError[1]}`);
  }
  const warnings = findSecretsIn(values);
  refuse(input.refuseSecrets ? warnings : neverKept(warnings));
  if (!kind.many) {
    const [had] = await pg()<{ id: string }[]>`
      select id from afterword.items
      where plan_id = ${p.plan.id} and kind = ${kind.key} and deleted_at is null limit 1`;
    if (had) {
      return {
        item: await updateItem(p, had.id, { values: input.values, status: input.status }),
        warnings,
      };
    }
  }
  if (kind.key === "letter") {
    // Free keeps 3 letters (billing.ts); Keeper as many as you like.
    const [counted] = await pg()<{ n: number }[]>`
      select count(*)::int as n from afterword.items
      where plan_id = ${p.plan.id} and kind = 'letter' and deleted_at is null`;
    await requireWithin(p.plan.planner_user_id, "letters", (counted?.n ?? 0) + 1, (limit) =>
      p.isPlanner
        ? `Your plan is on Free, which keeps ${limit} letters. Keeper keeps as many as you like: see Settings.`
        : `This plan is on Free, which keeps ${limit} letters.`,
    );
  }
  let sharing: SharingT = kind.sharing;
  if (input.sharing !== undefined && canShare(p.viewer, p.state)) {
    const parsed = Sharing.safeParse(input.sharing);
    if (!parsed.success)
      throw new AppError(400, "bad_sharing", "That sharing choice isn't one we know.");
    sharing = parsed.data;
    if (widens(kind.sharing, sharing)) requireNotPaused(p);
  }
  // A helper's entry must stay visible to them, or they'd add something and lose it.
  if (p.role === "helper" && sharing.now === "me") sharing = { ...sharing, now: "helpers" };
  const id = newId("i");
  const title = entryTitle(kind, values);
  const status = input.status ?? "done";
  await pg().begin(async (tx) => {
    await tx`
      insert into afterword.items
        (id, plan_id, section, kind, title_sealed, data_sealed, sharing, status, source, created_by, updated_by)
      values (${id}, ${p.plan.id}, ${kind.section}, ${kind.key},
              ${seal(p.key, title, titleAad(id))}, ${seal(p.key, JSON.stringify(values), dataAad(id))},
              ${tx.json(sharing)}, ${status}, ${input.source ?? null}, ${p.actor.id}, ${p.actor.id})`;
    await tx`delete from afterword.skips where plan_id = ${p.plan.id} and kind = ${kind.key}`;
    await logEvent(
      p.actor,
      { planId: p.plan.id, action: "item.added", target: id, detail: { kind: kind.key, status } },
      tx,
    );
    await touchPlan(p.plan.id, tx);
  });
  return { item: await getItem(p, id), warnings };
}

/**
 * Changes an entry's values (merged over what's there), and, for the planner, its sharing. A
 * change to the values on the site marks the entry checked; one from an assistant marks it "needs
 * checking". Changing only who sees it leaves that as it was: nobody has read it by doing so.
 */
export async function updateItem(
  p: OpenPlan,
  id: string,
  input: {
    values?: Record<string, unknown>;
    sharing?: unknown;
    rev?: number;
    replace?: boolean;
    status?: "done" | "draft";
    /** Refuse every kind of secret, not only what is never kept (the connector). */
    refuseSecrets?: boolean;
  },
): Promise<Item> {
  requireNotReleased(p);
  const item = await getItem(p, id);
  if (!item.canEdit) {
    throw new AppError(403, "read_only", "You can read this entry but not change it.");
  }
  if (input.rev !== undefined && input.rev !== item.rev) {
    throw new AppError(
      409,
      "changed",
      "Someone changed this entry while you had it open. Your changes weren't saved. Look at it again.",
    );
  }
  let values = item.values;
  if (input.values) {
    const { values: clean, errors } = cleanValues(item.kind.fields, input.values);
    const firstError = Object.entries(errors)[0];
    if (firstError) {
      const f = item.kind.fields.find((x) => x.key === firstError[0]);
      throw new AppError(400, "bad_value", `${f?.label ?? firstError[0]}: ${firstError[1]}`);
    }
    const found = findSecretsIn(clean);
    refuse(input.refuseSecrets ? found : neverKept(found));
    if (input.replace) values = clean;
    else {
      values = { ...item.values };
      for (const f of item.kind.fields) {
        if (!(f.key in input.values)) continue;
        if (clean[f.key]) values[f.key] = clean[f.key]!;
        else delete values[f.key];
      }
    }
  }
  let sharing = item.sharing;
  if (input.sharing !== undefined) {
    if (!canShare(p.viewer, p.state)) {
      throw new AppError(
        403,
        "planner_only",
        "Only the planner decides who sees and receives things.",
      );
    }
    const parsed = Sharing.safeParse(input.sharing);
    if (!parsed.success)
      throw new AppError(400, "bad_sharing", "That sharing choice isn't one we know.");
    sharing = parsed.data;
    if (widens(item.sharing, sharing)) requireNotPaused(p);
  }
  const title = entryTitle(item.kind, values);
  const changed = Object.keys({ ...item.values, ...values }).filter(
    (key) => item.values[key] !== values[key],
  );
  const rows = await pg().begin(async (tx) => {
    const r = await tx`
      update afterword.items set
        title_sealed = ${seal(p.key, title, titleAad(id))},
        data_sealed = ${seal(p.key, JSON.stringify(values), dataAad(id))},
        sharing = ${tx.json(sharing)},
        status = ${input.status ?? (input.values ? "done" : item.status)},
        updated_by = ${p.actor.id}, updated_at = now(), rev = rev + 1
      where id = ${id} and plan_id = ${p.plan.id} and rev = ${item.rev} and deleted_at is null`;
    if (r.count) {
      await logEvent(
        p.actor,
        {
          planId: p.plan.id,
          action: input.sharing !== undefined ? "item.shared" : "item.changed",
          target: id,
          detail: {
            kind: item.kind.key,
            fields: changed,
            ...(input.sharing !== undefined ? { sharing } : {}),
          },
        },
        tx,
      );
      await touchPlan(p.plan.id, tx);
    }
    return r.count;
  });
  if (!rows) {
    throw new AppError(
      409,
      "changed",
      "Someone changed this entry at the same moment. Look at it again.",
    );
  }
  return getItem(p, id);
}

/**
 * Who sees every entry of one chapter, at once: the planner's shortcut for "all my money things go
 * to my executor". Each entry can still be changed on its own afterwards, and entries added later
 * start from their kind's usual setting. Only the planner, never after a death.
 */
export async function shareSection(p: OpenPlan, section: string, input: unknown): Promise<number> {
  requireNotReleased(p);
  if (!canShare(p.viewer, p.state)) {
    throw new AppError(
      403,
      "planner_only",
      "Only the planner decides who sees and receives things.",
    );
  }
  if (!SECTIONS.some((s) => s.key === section)) {
    throw new AppError(404, "not_found", "There's no such chapter.");
  }
  const parsed = Sharing.safeParse(input);
  if (!parsed.success) {
    throw new AppError(400, "bad_sharing", "That sharing choice isn't one we know.");
  }
  const sharing = parsed.data;
  const before = await pg()<{ sharing: SharingT }[]>`
    select sharing from afterword.items
    where plan_id = ${p.plan.id} and section = ${section} and deleted_at is null`;
  if (before.some((r) => widens(r.sharing, sharing))) requireNotPaused(p);
  return pg().begin(async (tx) => {
    const r = await tx`
      update afterword.items set sharing = ${tx.json(sharing)}, updated_by = ${p.actor.id},
        updated_at = now(), rev = rev + 1
      where plan_id = ${p.plan.id} and section = ${section} and deleted_at is null`;
    await logEvent(
      p.actor,
      {
        planId: p.plan.id,
        action: "section.shared",
        target: section,
        detail: { sharing, entries: r.count },
      },
      tx,
    );
    await touchPlan(p.plan.id, tx);
    return r.count;
  });
}

/**
 * A person looked at an entry that needs checking (read from a note, or added by an assistant)
 * and says it's right. Only a person on the site can: an assistant never checks its own work.
 */
export async function checkItem(p: OpenPlan, id: string, rev: number): Promise<void> {
  requireNotReleased(p);
  if (p.actor.via !== "site") {
    throw new AppError(403, "person_only", "Only a person checks an entry, on Afterword's site.");
  }
  const item = await getItem(p, id);
  if (!item.canEdit)
    throw new AppError(403, "read_only", "You can read this entry but not change it.");
  if (item.status !== "draft") return;
  await pg().begin(async (tx) => {
    const r = await tx`
      update afterword.items set status = 'done', updated_by = ${p.actor.id}, updated_at = now(),
        rev = rev + 1
      where id = ${id} and plan_id = ${p.plan.id} and rev = ${rev} and status = 'draft'
        and deleted_at is null`;
    if (!r.count) {
      throw new AppError(
        409,
        "changed",
        "Someone changed this entry while you had it open. Look at it again.",
      );
    }
    await logEvent(
      p.actor,
      { planId: p.plan.id, action: "item.checked", target: id, detail: { kind: item.kind.key } },
      tx,
    );
    await touchPlan(p.plan.id, tx);
  });
}

/** Marks an entry removed; it can be brought back for 30 days. */
export async function removeItem(p: OpenPlan, id: string): Promise<void> {
  requireNotReleased(p);
  const item = await getItem(p, id);
  if (!item.canEdit) throw new AppError(403, "read_only", "You can't remove this entry.");
  await pg().begin(async (tx) => {
    await tx`update afterword.items set deleted_at = now(), deleted_by = ${p.actor.id}
             where id = ${id} and plan_id = ${p.plan.id}`;
    await logEvent(
      p.actor,
      { planId: p.plan.id, action: "item.removed", target: id, detail: { kind: item.kind.key } },
      tx,
    );
    await touchPlan(p.plan.id, tx);
  });
}

export async function restoreItem(p: OpenPlan, id: string): Promise<void> {
  requireNotReleased(p);
  const [row] = await pg()<ItemRow[]>`
    select * from afterword.items where id = ${id} and plan_id = ${p.plan.id}
      and deleted_at > now() - interval '30 days'`;
  if (!row || !canEditEntry(p.viewer, entryOf(p, row), p.state)) {
    throw new AppError(404, "not_found", "That entry can't be brought back.");
  }
  await pg().begin(async (tx) => {
    await tx`update afterword.items set deleted_at = null, deleted_by = null where id = ${id}`;
    await logEvent(
      p.actor,
      { planId: p.plan.id, action: "item.restored", target: id, detail: { kind: row.kind } },
      tx,
    );
    await touchPlan(p.plan.id, tx);
  });
}

/** Entries removed in the last 30 days, for "Recently removed". */
export async function removedItems(p: OpenPlan): Promise<(Item & { deletedAt: Date })[]> {
  const rows = await pg()<ItemRow[]>`
    select * from afterword.items
    where plan_id = ${p.plan.id} and deleted_at > now() - interval '30 days'
    order by deleted_at desc`;
  return rows
    .filter((r) => canEditEntry(p.viewer, entryOf(p, r), p.state))
    .map((r) => {
      const i = open(p, r);
      return i ? { ...i, deletedAt: r.deleted_at! } : null;
    })
    .filter((i): i is Item & { deletedAt: Date } => i !== null);
}

/**
 * "I don't have one" (an essential that doesn't apply), or "I'm not sure" (one to find out), or
 * taking either back. Only the planner or a helper says so.
 */
export async function setSkipped(
  p: OpenPlan,
  kindKey: string,
  answer: "doesnt_apply" | "not_sure" | "undo",
): Promise<void> {
  requireNotReleased(p);
  if (p.role === "trusted") throw new AppError(403, "read_only", "You can't change this plan.");
  const kind = kindOf(kindKey);
  if (!kind) throw new AppError(400, "bad_kind", "No such kind of entry.");
  if (answer !== "undo" && !answersFor(kind).includes(answer)) {
    throw new AppError(400, "bad_answer", "That answer doesn't fit this question.");
  }
  if (answer === "undo") {
    await pg()`delete from afterword.skips where plan_id = ${p.plan.id} and kind = ${kindKey}`;
  } else {
    const unsure = answer === "not_sure";
    await pg()`insert into afterword.skips (plan_id, kind, by_user, unsure)
               values (${p.plan.id}, ${kindKey}, ${p.actor.id}, ${unsure})
               on conflict (plan_id, kind) do update set unsure = excluded.unsure,
                 by_user = excluded.by_user, at = now()`;
  }
  await logEvent(p.actor, {
    planId: p.plan.id,
    action:
      answer === "undo" ? "kind.unskipped" : answer === "not_sure" ? "kind.unsure" : "kind.skipped",
    detail: { kind: kindKey },
  });
  await touchPlan(p.plan.id);
}

/**
 * "It's still right": someone who may change the entry looked at it and kept it as it is. Only a
 * person on the site says so; it changes nothing in the entry, only when it was last looked at.
 */
export async function markReviewed(p: OpenPlan, id: string): Promise<void> {
  requireNotReleased(p);
  if (p.actor.via !== "site") {
    throw new AppError(403, "person_only", "Only a person says an entry is still right.");
  }
  const item = await getItem(p, id);
  if (!item.canEdit)
    throw new AppError(403, "read_only", "You can read this entry but not change it.");
  await pg()`update afterword.items set reviewed_at = now()
             where id = ${id} and plan_id = ${p.plan.id} and deleted_at is null`;
  await logEvent(p.actor, {
    planId: p.plan.id,
    action: "item.reviewed",
    target: id,
    detail: { kind: item.kind.key },
  });
}

/** Daily: entries removed more than 30 days ago are deleted for good. */
export async function sweepRemoved(): Promise<number> {
  const rows =
    await pg()`delete from afterword.items where deleted_at < now() - interval '30 days'`;
  return rows.count;
}
