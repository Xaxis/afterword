/**
 * What to do now, after a death: the list built from the plan (`afterTasks` in @afterword/core),
 * each task with who has taken it on and who has done it, so a family can share the work. Each
 * person sees the tasks about entries they can see, and the ones everyone needs; marking is open
 * to everyone in the circle once the plan is passed on, and only then.
 */
import { type AfterTask, afterTasks } from "@afterword/core";
import { pg } from "../db";
import { logEvent } from "../events";
import { AppError } from "../http";
import { firstName, type OpenPlan } from "./access";
import { memberNames } from "./circle";
import { listItems } from "./items";

export interface TaskNow extends AfterTask {
  claimedBy: string | null;
  doneBy: string | null;
  doneAt: Date | null;
  mine: boolean;
}

function requireAfter(p: OpenPlan) {
  if (p.state !== "death" || p.isPlanner) {
    throw new AppError(409, "not_after", "This list is for the family, once a plan is passed on.");
  }
}

export async function tasksNow(p: OpenPlan): Promise<TaskNow[]> {
  requireAfter(p);
  const items = await listItems(p);
  const tasks = afterTasks(
    items.map((i) => ({ id: i.id, kind: i.kind.key, title: i.title, values: i.values })),
    firstName(p.name),
  );
  const rows = await pg()<
    { key: string; claimed_by: string | null; done_by: string | null; done_at: Date | null }[]
  >`select key, claimed_by, done_by, done_at from afterword.after_tasks where plan_id = ${p.plan.id}`;
  const state = new Map(rows.map((r) => [r.key, r]));
  const names = await memberNames(p);
  const who = (id: string | null) =>
    id ? (id === p.member.id ? "you" : (names.get(id) ?? "someone")) : null;
  return tasks.map((t) => {
    const s = state.get(t.key);
    return {
      ...t,
      claimedBy: who(s?.claimed_by ?? null),
      doneBy: who(s?.done_by ?? null),
      doneAt: s?.done_at ?? null,
      mine: s?.claimed_by === p.member.id,
    };
  });
}

/** Takes on a task, says it's done, or takes either back. Only for a task this person can see. */
export async function markTask(
  p: OpenPlan,
  key: string,
  what: "claim" | "unclaim" | "done" | "undone",
): Promise<void> {
  requireAfter(p);
  const tasks = await tasksNow(p);
  if (!tasks.some((t) => t.key === key)) throw new AppError(404, "not_found", "No such task here.");
  const me = p.member.id;
  if (what === "claim" || what === "unclaim") {
    await pg()`
      insert into afterword.after_tasks (plan_id, key, claimed_by)
      values (${p.plan.id}, ${key}, ${what === "claim" ? me : null})
      on conflict (plan_id, key) do update set claimed_by = excluded.claimed_by, updated_at = now()`;
  } else {
    await pg()`
      insert into afterword.after_tasks (plan_id, key, done_by, done_at)
      values (${p.plan.id}, ${key}, ${what === "done" ? me : null}, ${what === "done" ? new Date() : null})
      on conflict (plan_id, key) do update
        set done_by = excluded.done_by, done_at = excluded.done_at, updated_at = now()`;
  }
  // The key and what happened, never anything from the plan.
  await logEvent(p.actor, { planId: p.plan.id, action: `after.${what}`, detail: { key } });
}
