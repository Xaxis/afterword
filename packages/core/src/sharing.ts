/**
 * Who may see an item, and when. Pure: the plan's state, the person asking and the item's
 * sharing decide it, nothing else (docs/product/security-model.md, "Who sees what").
 *
 * Two questions, kept apart because people answer them differently:
 * - While I'm here, who can see this? Just me, me and my helpers, or everyone in my circle.
 * - After I die, who receives it? Everyone in my circle, my executor, certain people, or no one.
 * And one flag: if I can't speak for myself, my helpers and my executor may see it (the medical
 * wishes, the doctors, the bills that need paying).
 *
 * Only the planner decides sharing. A helper adds and changes what they can see, but can never
 * widen who sees or receives anything: that is the one change a bad actor posing as a helper
 * would want most.
 */
import { z } from "zod";

export const ROLES = ["planner", "helper", "trusted"] as const;
export type Role = (typeof ROLES)[number];

export const RELEASE_STATES = ["none", "incapacity", "death"] as const;
export type ReleaseState = (typeof RELEASE_STATES)[number];

export const Sharing = z.object({
  now: z.enum(["me", "helpers", "circle"]),
  after: z.enum(["circle", "executor", "people", "none"]),
  people: z
    .array(z.string().regex(/^m_[0-9A-Za-z]{14}$/))
    .max(50)
    .default([]),
  incapacity: z.boolean().default(false),
});
export type Sharing = z.infer<typeof Sharing>;

/** The person asking, as a member of the plan. */
export interface Viewer {
  memberId: string;
  role: Role;
  executor: boolean;
  /**
   * A helper in their first week (SETTLING_DAYS, research 03, section 5.4): money and property
   * stays hidden from them now, unless they added it. The server sets it; it has the clock.
   */
  settling?: boolean;
}

/** How long a new helper waits before seeing what's in SETTLING_SECTIONS. */
export const SETTLING_DAYS = 7;
export const SETTLING_SECTIONS: readonly string[] = ["money"];

/** An entry as the sharing rules see it: its sharing, its chapter, and whether this viewer added it. */
export interface Entry {
  sharing: Sharing;
  section: string;
  mine: boolean;
}

/** Whether an entry is held back from a helper in their first week. */
export function heldBack(v: Viewer, e: Entry): boolean {
  return !!v.settling && v.role === "helper" && SETTLING_SECTIONS.includes(e.section) && !e.mine;
}

/** Whether this member can see the item now, before anything is released. */
export function seesNow(v: Viewer, s: Sharing): boolean {
  if (v.role === "planner") return true;
  if (s.now === "circle") return true;
  if (s.now === "helpers") return v.role === "helper";
  return false;
}

/** Whether the item reaches this member once the plan is released. */
export function receives(v: Viewer, s: Sharing, state: ReleaseState): boolean {
  if (v.role === "planner") return true;
  if (state === "death") {
    if (s.after === "circle") return true;
    if (s.after === "executor") return v.executor;
    if (s.after === "people") return s.people.includes(v.memberId);
    return false;
  }
  if (state === "incapacity") {
    return s.incapacity && (v.role === "helper" || v.executor);
  }
  return false;
}

export function canSee(v: Viewer, s: Sharing, state: ReleaseState): boolean {
  return seesNow(v, s) || receives(v, s, state);
}

/** canSee for a real entry: what a new helper waits for stays hidden until their first week ends. */
export function canSeeEntry(v: Viewer, e: Entry, state: ReleaseState): boolean {
  return (seesNow(v, e.sharing) && !heldBack(v, e)) || receives(v, e.sharing, state);
}

/** canEdit for a real entry, with the same first-week rule. */
export function canEditEntry(v: Viewer, e: Entry, state: ReleaseState): boolean {
  return canEdit(v, e.sharing, state) && !heldBack(v, e);
}

const NOW_REACH = { me: 0, helpers: 1, circle: 2 } as const;

/**
 * Whether changing an entry's sharing from one choice to another lets anyone see or receive more:
 * what a pause on widening changes holds back (research 03, section 5.4). The executor and chosen
 * people are different sets, so moving between them counts as widening.
 */
export function widens(from: Sharing, to: Sharing): boolean {
  if (NOW_REACH[to.now] > NOW_REACH[from.now]) return true;
  if (to.incapacity && !from.incapacity) return true;
  if (to.after !== from.after) {
    if (to.after === "none") return false;
    if (to.after === "circle") return true;
    if (from.after === "circle") return false;
    if (to.after === "people") return to.people.length > 0;
    return true;
  }
  return to.after === "people" && to.people.some((id) => !from.people.includes(id));
}

/** Whether this member may change the item's content. Never after a death: the plan is kept. */
export function canEdit(v: Viewer, s: Sharing, state: ReleaseState): boolean {
  if (state === "death") return false;
  if (v.role === "planner") return true;
  return v.role === "helper" && seesNow(v, s);
}

/** Only the planner changes who sees or receives anything. */
export function canShare(v: Viewer, state: ReleaseState): boolean {
  return v.role === "planner" && state !== "death";
}

/**
 * Once a plan is passed on, who an entry was for, said to the people reading it: "June chose this
 * for Sarah Parker." Never the "now" and "after" of a living plan, which read wrongly then.
 */
export function describeChosen(
  s: Sharing,
  names: (memberIds: string[]) => string,
  owner: string,
): string {
  return s.after === "circle"
    ? `${owner} chose this for everyone in the circle.`
    : s.after === "executor"
      ? `${owner} chose this for the executor.`
      : s.after === "people" && s.people.length
        ? `${owner} chose this for ${names(s.people)}.`
        : `${owner} shared this with the circle.`;
}

/** What a planner reads, in their own words, for an item's sharing. */
export function describeSharing(
  s: Sharing,
  names: (memberIds: string[]) => string,
  /** The planner's first name, when someone else is reading; otherwise it speaks to the planner. */
  owner?: string,
): { now: string; after: string; incapacity: string | null } {
  const you = owner ?? "you";
  const your = owner ? `${owner}'s` : "your";
  const You = owner ?? "You";
  const now =
    s.now === "me"
      ? owner
        ? `Only ${owner} can see this now.`
        : "Only you can see this now."
      : s.now === "helpers"
        ? `${You} and ${your} helpers can see this now.`
        : `Everyone in ${your} circle can see this now.`;
  const after =
    s.after === "circle"
      ? `After ${you} ${owner ? "dies" : "die"}, everyone in ${your} circle receives it.`
      : s.after === "executor"
        ? `After ${you} ${owner ? "dies" : "die"}, ${your} executor receives it.`
        : s.after === "people"
          ? s.people.length
            ? `After ${you} ${owner ? "dies" : "die"}, it goes to ${names(s.people)}.`
            : `After ${you} ${owner ? "dies" : "die"}, it goes to the people ${you} ${owner ? "chooses" : "choose"}. Nobody is chosen yet.`
          : "It stays private. Nobody receives it.";
  const incapacity = s.incapacity
    ? `If ${you} can't speak for ${owner ? "themselves" : "yourself"}, ${your} helpers and executor can see it.`
    : null;
  return { now, after, incapacity };
}
