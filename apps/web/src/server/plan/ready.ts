/**
 * Whether a plan could reach the family as it stands: the things only its planner can put in
 * place, which fail silently otherwise. Money and property go to "my executor" by default; with
 * nobody marked, they'd reach nobody. A death is confirmed by a trusted contact other than the
 * one who reports it; with fewer than two, the family waits twice as long, with proof.
 */
import { receives, type Sharing } from "@afterword/core";
import { pg } from "../db";
import { type MemberRow, memberName, type OpenPlan } from "./access";
import { listItems } from "./items";

export interface Readiness {
  /** Someone in the circle (or invited) is marked executor. */
  executor: boolean;
  /** Entries meant for the executor after a death. */
  toExecutor: number;
  /** Trusted contacts in the circle or invited. */
  trusted: number;
  /** Entries that would reach nobody after a death, as the circle stands. */
  nobody: number;
  /** Anyone in the circle at all, besides the planner. */
  people: number;
  /** The executor the will entry names: who in the circle it matches, if anyone. */
  willNames: { memberId: string; name: string } | null;
  /** The name as written in the will entry, when nobody in the circle matches it. */
  willExecutor: string | null;
}

const words = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z\s'-]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length > 1);

/** The same person: every word of the shorter name is in the longer ("Tom Parker", "Tom J Parker"). */
function sameName(a: string, b: string): boolean {
  const x = words(a);
  const y = words(b);
  if (!x.length || !y.length) return false;
  const [short, long] = x.length <= y.length ? [x, y] : [y, x];
  return short.length >= 2 ? short.every((w) => long.includes(w)) : x.join(" ") === y.join(" ");
}

export async function readiness(p: OpenPlan): Promise<Readiness | null> {
  if (!p.isPlanner || p.state !== "none") return null;
  const members = await pg()<MemberRow[]>`
    select * from afterword.members where plan_id = ${p.plan.id} and role <> 'planner'
      and removed_at is null and approved_at is not null`;
  const items = await listItems(p, { includeDrafts: true });
  const reaches = (s: Sharing) =>
    members.some((m) =>
      receives({ memberId: m.id, role: m.role, executor: m.executor }, s, "death"),
    );
  const named = items.find((i) => i.kind.key === "will")?.values.executor?.trim() || null;
  const match = named ? members.find((m) => sameName(memberName(p.key, m), named)) : undefined;
  return {
    executor: members.some((m) => m.executor),
    toExecutor: items.filter((i) => i.sharing.after === "executor").length,
    trusted: members.filter((m) => m.role === "trusted").length,
    nobody: items.filter((i) => !reaches(i.sharing)).length,
    people: members.length,
    willNames: match ? { memberId: match.id, name: memberName(p.key, match) } : null,
    willExecutor: named && !match ? named : null,
  };
}
