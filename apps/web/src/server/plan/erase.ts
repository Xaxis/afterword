/**
 * Deleting a plan for good: its stored files first, then the plan with everything in it and its
 * history (afterword.erase_plan, the one path that removes events). The plan's key goes with its
 * row, so any sealed copy left anywhere (a daily database backup, until it rolls over) can't be
 * read. Only the planner, signed in within the last 15 minutes, and never once it was passed on
 * after a death: then the executor asks us instead (privacy page).
 */
import { pg } from "../db";
import { logEvent } from "../events";
import { AppError } from "../http";
import { letter, sendQuietly } from "../mail";
import { deleteObjects } from "../storage";
import { firstName, type OpenPlan } from "./access";

export async function erasePlan(p: OpenPlan, fresh: boolean): Promise<void> {
  if (!p.isPlanner) throw new AppError(403, "planner_only", "Only the planner can delete a plan.");
  if (p.state === "death") {
    throw new AppError(409, "kept", "This plan has been passed on, so it can't be deleted here.");
  }
  if (!fresh) {
    throw new AppError(
      403,
      "not_fresh",
      "To delete your plan, sign in again first with the code we email you. It keeps your plan safe.",
    );
  }
  // Who to tell, read while there is still a plan to read it from.
  const circle = await pg()<{ id: string; email: string }[]>`
    select id, email from afterword.members
    where plan_id = ${p.plan.id} and role <> 'planner' and removed_at is null and accepted_at is not null`;
  const files = await pg()<{ id: string }[]>`
    select id from afterword.files where plan_id = ${p.plan.id}`;
  await deleteObjects(
    p.plan.id,
    files.map((f) => f.id),
  );
  await pg()`select afterword.erase_plan(${p.plan.id})`;
  // The record that it happened keeps no content and no link to anything left.
  await logEvent(p.actor, { action: "plan.erased", detail: { files: files.length } });
  const planner = firstName(p.name);
  for (const o of circle) {
    await sendQuietly(
      letter({
        to: o.email,
        subject: `${planner} has deleted their plan`,
        heading: `${planner} has deleted their plan`,
        body: [
          `${planner} deleted their plan in Afterword. Nothing in it can be opened any more, by anyone, and you're no longer part of it.`,
          "If you have questions, please talk with them directly.",
        ],
        key: `erased:${p.plan.id}:${o.id}`,
      }),
    );
  }
}
