/**
 * Letters for people outside the circle (docs/product/flows.md, "Letters outside the circle"). A
 * grandchild with no account can't open a plan, so the planner gives their email address on the
 * letter's "Who sees this" page, and some days after the plan is passed on after a death, Afterword
 * emails them a link to a page with that letter and its photos, and nothing else.
 *
 * - Only the planner adds or removes an address, as with all sharing; never after a death.
 * - Only letters, never another kind of entry.
 * - The address is sealed with the plan's key. The link is 32 random bytes, made when the email is
 *   sent; only its hash is kept. It opens one letter, read-only, and stops working if the planner
 *   takes the plan back (takeBackPlan) or the letter is removed.
 * - The wait after the release gives the family time to tell them the news first, and the planner
 *   time to take back a plan passed on by mistake before anything leaves the circle.
 * - An incapacity release never sends a letter.
 *
 * The link page is the second way in besides openPlan(), like the planner's "I'm here" link: it
 * reads exactly one entry by the link's hash and nothing else of the plan.
 */
import type { Values } from "@afterword/core";
import { parseEmail } from "../auth/people";
import { newId, openPlanKey, randomToken, seal, sha256, unseal } from "../crypto";
import { pg, type Sql } from "../db";
import { env } from "../env";
import { type Actor, logEvent, systemActor } from "../events";
import { AppError } from "../http";
import { letter, sendQuietly } from "../mail";
import { firstName, type OpenPlan, requireNotReleased } from "./access";
import { type EntryFile, fileBytes, filesOf } from "./entry-files";
import { getItem } from "./items";
import { requireNotPaused } from "./safeguards";

/** How many people one letter can be emailed to. */
export const OUTSIDE_MAX = 5;
/** Days after a release on death before the letters go out. */
export const OUTSIDE_DELAY_DAYS = 3;
const DAY = 86_400_000;

const emailAad = (id: string) => `letter-send:${id}:email`;

interface SendRow {
  id: string;
  plan_id: string;
  item_id: string;
  email_sealed: string;
  link_hash: string | null;
  sent_at: Date | null;
  opened_at: Date | null;
  created_at: Date;
}

export interface OutsideSend {
  id: string;
  email: string;
  sentAt: Date | null;
  openedAt: Date | null;
}

async function aLetter(p: OpenPlan, itemId: string) {
  const item = await getItem(p, itemId);
  if (item.kind.key !== "letter") {
    throw new AppError(
      400,
      "not_a_letter",
      "Only a letter can be emailed to someone outside your circle.",
    );
  }
  return item;
}

function plannerDecides(p: OpenPlan) {
  if (!p.isPlanner) {
    throw new AppError(403, "planner_only", "Only the planner decides who receives a letter.");
  }
  requireNotReleased(p);
}

/** Who this letter will be emailed to. Only the planner sees the addresses. */
export async function listOutside(p: OpenPlan, itemId: string): Promise<OutsideSend[]> {
  if (!p.isPlanner) return [];
  const rows = await pg()<SendRow[]>`
    select * from afterword.letter_sends
    where plan_id = ${p.plan.id} and item_id = ${itemId} order by created_at`;
  return rows.map((r) => ({
    id: r.id,
    email: unseal(p.key, r.email_sealed, emailAad(r.id)),
    sentAt: r.sent_at,
    openedAt: r.opened_at,
  }));
}

/**
 * The letters already emailed outside the circle: when a planner takes their plan back after a
 * mistaken report, they need to know who was told they had died. Only the planner sees these.
 */
export async function outsideSent(p: OpenPlan): Promise<{ email: string; sentAt: Date }[]> {
  if (!p.isPlanner) return [];
  const rows = await pg()<SendRow[]>`
    select * from afterword.letter_sends
    where plan_id = ${p.plan.id} and sent_at is not null order by sent_at`;
  return rows.map((r) => ({
    email: unseal(p.key, r.email_sealed, emailAad(r.id)),
    sentAt: r.sent_at!,
  }));
}

/** Every letter that goes outside the circle, with its addresses: for the release preview. */
export async function outsideByItem(p: OpenPlan): Promise<Map<string, string[]>> {
  const out = new Map<string, string[]>();
  if (!p.isPlanner) return out;
  const rows = await pg()<SendRow[]>`
    select s.* from afterword.letter_sends s join afterword.items i on i.id = s.item_id
    where s.plan_id = ${p.plan.id} and i.deleted_at is null order by s.created_at`;
  for (const r of rows) {
    out.set(r.item_id, [
      ...(out.get(r.item_id) ?? []),
      unseal(p.key, r.email_sealed, emailAad(r.id)),
    ]);
  }
  return out;
}

export async function addOutside(p: OpenPlan, itemId: string, input: unknown): Promise<void> {
  plannerDecides(p);
  requireNotPaused(p);
  await aLetter(p, itemId);
  const email = parseEmail(input);
  if (!email) throw new AppError(400, "bad_email", "That doesn't look like an email address.");
  const already = await listOutside(p, itemId);
  if (already.some((s) => s.email === email)) {
    throw new AppError(409, "already", "This letter already goes to that address.");
  }
  if (already.length >= OUTSIDE_MAX) {
    throw new AppError(
      400,
      "too_many",
      `A letter can go to up to ${OUTSIDE_MAX} email addresses. For more, write another letter.`,
    );
  }
  const id = newId("ls");
  await pg().begin(async (tx) => {
    await tx`
      insert into afterword.letter_sends (id, plan_id, item_id, email_sealed, created_by)
      values (${id}, ${p.plan.id}, ${itemId}, ${seal(p.key, email, emailAad(id))}, ${p.actor.id})`;
    // Never the address itself: the record holds ids only.
    await logEvent(
      p.actor,
      { planId: p.plan.id, action: "letter.outside_added", target: itemId, detail: { send: id } },
      tx,
    );
  });
}

export async function removeOutside(p: OpenPlan, itemId: string, sendId: string): Promise<void> {
  plannerDecides(p);
  await aLetter(p, itemId);
  const gone = await pg()`
    delete from afterword.letter_sends
    where id = ${sendId} and item_id = ${itemId} and plan_id = ${p.plan.id}`;
  if (!gone.count) throw new AppError(404, "not_found", "That address isn't on this letter.");
  await logEvent(p.actor, {
    planId: p.plan.id,
    action: "letter.outside_removed",
    target: itemId,
    detail: { send: sendId },
  });
}

/** When the letters of a plan passed on at `releasedAt` go out. */
export function outsideSendDate(releasedAt: Date): Date {
  return new Date(releasedAt.getTime() + OUTSIDE_DELAY_DAYS * DAY);
}

/** How many letters of this plan wait to go outside the circle. */
export async function outsideWaiting(planId: string): Promise<number> {
  const [r] = await pg()<{ n: number }[]>`
    select count(*)::int as n from afterword.letter_sends s join afterword.items i on i.id = s.item_id
    where s.plan_id = ${planId} and s.sent_at is null and i.deleted_at is null`;
  return r?.n ?? 0;
}

/** Taking a plan back: every link stops working, and nothing goes out until a real release. */
export async function resetOutside(planId: string, tx: Sql): Promise<void> {
  await tx`
    update afterword.letter_sends set link_hash = null, sent_at = null, opened_at = null
    where plan_id = ${planId}`;
}

/** Every 15 minutes, with the release job: email the letters whose wait is over. */
export async function sendOutsideLetters(
  now = new Date(),
  only?: readonly string[],
): Promise<number> {
  const due = await pg()<(SendRow & { data_key: string; name_sealed: string })[]>`
    select s.*, p.data_key, p.name_sealed
    from afterword.letter_sends s
    join afterword.plans p on p.id = s.plan_id
    join afterword.items i on i.id = s.item_id
    where s.sent_at is null and p.release_state = 'death' and i.deleted_at is null
      and i.kind = 'letter'
      and p.released_at <= ${now}::timestamptz - make_interval(days => ${OUTSIDE_DELAY_DAYS})
      ${only ? pg()`and s.plan_id = any(${only as string[]})` : pg()``}`;
  let sent = 0;
  for (const r of due) {
    const token = randomToken();
    const claimed = await pg()`
      update afterword.letter_sends set sent_at = ${now}, link_hash = ${sha256(token)}
      where id = ${r.id} and sent_at is null`;
    if (!claimed.count) continue;
    const key = openPlanKey(r.plan_id, r.data_key);
    const name = unseal(key, r.name_sealed, `plan:${r.plan_id}:name`);
    const first = firstName(name);
    const ok = await sendQuietly(
      letter({
        to: unseal(key, r.email_sealed, emailAad(r.id)),
        subject: `A letter from ${name}`,
        heading: `${name} left a letter for you`,
        body: [
          `We're writing because ${name} has died. Before then, ${first} wrote a letter for you and asked Afterword to send it to you.`,
          "You can read it whenever you're ready. You don't need an account, and the link opens only this letter.",
        ],
        action: { label: "Read the letter", url: `${env().PUBLIC_ORIGIN}/letter/${token}` },
        footnote:
          "Keep this email to read the letter again. Anyone with the link can read it, so share it only with people you'd show the letter to.",
        key: `outside:${r.id}:${sha256(token).slice(0, 16)}`,
      }),
    );
    if (!ok) {
      // Not sent: free the row, so the next run tries again with a new link.
      await pg()`update afterword.letter_sends set sent_at = null, link_hash = null where id = ${r.id}`;
      continue;
    }
    await logEvent(systemActor("release"), {
      planId: r.plan_id,
      action: "letter.sent",
      target: r.item_id,
      detail: { send: r.id },
    });
    sent++;
  }
  return sent;
}

export interface LetterView {
  /** The planner's name, as they gave it. */
  from: string;
  to: string | null;
  body: string;
  when: string | null;
  files: EntryFile[];
}

interface Opened {
  send: SendRow;
  key: Buffer;
  name: string;
  values: Values;
}

async function byLink(token: string): Promise<Opened | null> {
  if (!/^[A-Za-z0-9_-]{43}$/.test(token)) return null;
  const [r] = await pg()<
    (SendRow & { data_key: string; name_sealed: string; data_sealed: string })[]
  >`
    select s.*, p.data_key, p.name_sealed, i.data_sealed
    from afterword.letter_sends s
    join afterword.plans p on p.id = s.plan_id
    join afterword.items i on i.id = s.item_id
    where s.link_hash = ${sha256(token)} and p.release_state = 'death'
      and i.deleted_at is null and i.kind = 'letter'`;
  if (!r) return null;
  const key = openPlanKey(r.plan_id, r.data_key);
  return {
    send: r,
    key,
    name: unseal(key, r.name_sealed, `plan:${r.plan_id}:name`),
    values: JSON.parse(unseal(key, r.data_sealed, `item:${r.item_id}:data`)) as Values,
  };
}

/** The letter behind a link, or null when the link doesn't open one (any more). */
export async function readLetter(token: string): Promise<LetterView | null> {
  const o = await byLink(token);
  if (!o) return null;
  if (!o.send.opened_at) {
    const first = await pg()`
      update afterword.letter_sends set opened_at = now() where id = ${o.send.id} and opened_at is null`;
    if (first.count) {
      const reader: Actor = {
        id: `letter:${o.send.id}`,
        label: "The person the letter was sent to",
        via: "site",
        userId: null,
      };
      await logEvent(reader, {
        planId: o.send.plan_id,
        action: "letter.opened",
        target: o.send.item_id,
      });
    }
  }
  return {
    from: o.name,
    to: o.values.to?.trim() || null,
    body: o.values.body ?? "",
    when: o.values.when?.trim() || null,
    files: await filesOf(o.key, o.send.plan_id, o.send.item_id),
  };
}

/** A photo or paper kept with the letter, for the person it was sent to. */
export async function letterFile(
  token: string,
  fileId: string,
): Promise<{ name: string; mime: string; bytes: Buffer } | null> {
  const o = await byLink(token);
  if (!o || !/^f_[0-9A-Za-z]{14}$/.test(fileId)) return null;
  try {
    return await fileBytes(o.key, o.send.plan_id, o.send.item_id, fileId);
  } catch (e) {
    if (e instanceof AppError) return null;
    throw e;
  }
}
