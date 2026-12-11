/**
 * What others have done in a plan, for its planner (research 03, section 5.4: "The planner sees what
 * helpers did", and recommendation 21's weekly digest). Others are the people in the circle and
 * any assistant connected to the plan, the planner's own included. The planner's own visits are
 * not listed, and neither is anything that would say who asked for a pause (safeguards.ts).
 *
 * Views are recorded here: someone other than the planner opening an entry on the site, at most
 * once an hour per entry. An assistant's reads are recorded by the connector ("assistant.read").
 */
import { kindOf } from "@afterword/core";
import { pg } from "../db";
import { logEvent } from "../events";
import { AppError } from "../http";
import type { OpenPlan } from "./access";
import { actorNames } from "./circle";
import { listItems, removedItems } from "./items";
import { dateWords } from "./words";

export const ACTIVITY_DAYS = 30;

/** Records that someone other than the planner opened an entry on the site. */
export async function noteViewed(p: OpenPlan, itemId: string): Promise<void> {
  if (p.isPlanner || p.actor.via !== "site") return;
  const [recent] = await pg()<{ id: string }[]>`
    select id from afterword.events
    where plan_id = ${p.plan.id} and actor_id = ${p.actor.id} and action = 'item.viewed'
      and target = ${itemId} and at > now() - interval '1 hour'
    limit 1`;
  if (!recent) {
    await logEvent(p.actor, { planId: p.plan.id, action: "item.viewed", target: itemId });
  }
}

const TOOL_WORDS: Record<string, string> = {
  plan_overview: "looked over your plan",
  list_entries: "looked through your entries",
  get_entry: "opened an entry",
  find_entries: "searched your plan",
  who_receives: "looked at who receives what",
  notes_waiting: "looked at your notes waiting",
};

const kindWord = (d: Record<string, unknown>) =>
  `"${kindOf(String(d.kind))?.label ?? "a question"}"`;

/** Each action shown, as what someone did, given the entry's name where there is one. */
const SAID: Record<string, (entry: string, detail: Record<string, unknown>) => string> = {
  "item.viewed": (e) => `looked at ${e}`,
  "item.added": (e) => `added ${e}`,
  "item.changed": (e) => `changed ${e}`,
  "item.removed": (e) => `removed ${e}`,
  "item.restored": (e) => `brought back ${e}`,
  "item.checked": (e) => `said ${e} is right`,
  "item.reviewed": (e) => `said ${e} is still right`,
  "item.steps_changed": (e) => `marked a step done on ${e}`,
  "kind.skipped": (_, d) => `said ${kindWord(d)} doesn't apply to you`,
  "kind.unsure": (_, d) => `marked ${kindWord(d)} as one to find out`,
  "kind.unskipped": (_, d) => `took back an answer about ${kindWord(d)}`,
  "file.added": (e) => `added a paper or photo to ${e}`,
  "file.removed": (e) => `removed a paper or photo from ${e}`,
  "note.added": () => "added notes for Afterword to read",
  "circle.proposed": () => "asked to add someone to your circle",
  "circle.joined": () => "joined your circle",
  "circle.left": () => "left your circle",
  "release.reported": () => "told Afterword that something had happened to you",
  "release.confirmed": () => "confirmed what someone told Afterword",
  "release.stopped": () => "said a report about you was a mistake",
  "plan.downloaded": () => "downloaded what they can see",
  "assistant.read": (_, d) => TOOL_WORDS[String(d.tool)] ?? "read your plan",
};
const SHOWN = Object.keys(SAID);
/** What counts as a change in the weekly note: anything but looking. */
const LOOKING = new Set(["item.viewed", "assistant.read", "plan.downloaded"]);

interface Row {
  at: Date;
  actor_id: string;
  actor_label: string;
  action: string;
  target: string | null;
  detail: Record<string, unknown>;
}

async function othersSince(planId: string, plannerUserId: string | null, since: Date) {
  return pg()<Row[]>`
    select at, actor_id, actor_label, action, target, detail from afterword.events
    where plan_id = ${planId} and at > ${since}
      and actor_id <> ${`user:${plannerUserId}`} and actor_id not like 'system:%'
      and action = any(${SHOWN})
    order by id desc
    limit 1000`;
}

export interface ActivityDay {
  day: string;
  lines: { who: string; what: string; times: number }[];
}

/** The last 30 days of what others did, newest first, a day at a time. Planner only. */
export async function activity(p: OpenPlan): Promise<ActivityDay[]> {
  if (!p.isPlanner) throw new AppError(403, "planner_only", "Only the planner sees this.");
  const since = new Date(Date.now() - ACTIVITY_DAYS * 86_400_000);
  const [rows, names, items, removed] = await Promise.all([
    othersSince(p.plan.id, p.plan.planner_user_id, since),
    actorNames(p),
    listItems(p, { includeDrafts: true }),
    removedItems(p),
  ]);
  const entries = new Map(
    [...items, ...removed].map((i) => [
      i.id,
      i.title === i.kind.label ? i.kind.label : `${i.kind.label}: ${i.title}`,
    ]),
  );
  const days: ActivityDay[] = [];
  for (const r of rows) {
    const day = dateWords(r.at);
    const who = names.get(r.actor_id) ?? r.actor_label;
    const what = SAID[r.action]!(entries.get(r.target ?? "") ?? "an entry", r.detail);
    let d = days.at(-1);
    if (d?.day !== day) {
      d = { day, lines: [] };
      days.push(d);
    }
    const same = d.lines.find((l) => l.who === who && l.what === what);
    if (same) same.times++;
    else d.lines.push({ who, what, times: 1 });
  }
  return days;
}

/**
 * The week in a few sentences, with no content: "Sarah looked at 6 entries and made 2 changes."
 * Empty when nobody else did anything.
 */
export async function weekInWords(
  p: Pick<OpenPlan, "plan">,
  since: Date,
  names: Map<string, string>,
): Promise<string[]> {
  const rows = await othersSince(p.plan.id, p.plan.planner_user_id, since);
  const byWho = new Map<
    string,
    { joined: boolean; looked: Set<string>; reads: number; changes: number }
  >();
  for (const r of rows) {
    const who = names.get(r.actor_id) ?? r.actor_label;
    const w = byWho.get(who) ?? { joined: false, looked: new Set<string>(), reads: 0, changes: 0 };
    if (r.action === "circle.joined") w.joined = true;
    else if (r.action === "item.viewed") w.looked.add(r.target ?? "");
    else if (LOOKING.has(r.action)) w.reads++;
    else w.changes++;
    byWho.set(who, w);
  }
  const n = (k: number, one: string, many: string) => `${k} ${k === 1 ? one : many}`;
  return [...byWho.entries()].map(([who, w]) => {
    const parts = [
      w.joined ? "joined your circle" : "",
      w.looked.size ? `looked at ${n(w.looked.size, "entry", "entries")}` : "",
      w.reads ? `read your plan ${w.reads === 1 ? "once" : `${w.reads} times`}` : "",
      w.changes ? `made ${n(w.changes, "change", "changes")}` : "",
    ].filter(Boolean);
    const said =
      parts.length > 1 ? `${parts.slice(0, -1).join(", ")} and ${parts.at(-1)}` : parts[0];
    return `${who} ${said}.`;
  });
}
