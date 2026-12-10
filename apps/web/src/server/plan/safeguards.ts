/**
 * Safeguards against someone taking advantage of the planner (research 03, section 5.4, which
 * calls elder financial abuse through Afterword itself the central risk).
 *
 * "I'm worried about June": a trusted contact pauses, for PAUSE_DAYS, every change that would let
 * anyone see or receive more of the plan: someone new in the circle, a role or executor that gives
 * more, sharing that widens, a shorter wait, a letter to a new address. Changes that narrow access
 * (removing someone, making an entry more private) never wait: a planner getting away from someone
 * must not be held up. A pause reveals nothing in the plan to anyone. The planner is told that
 * someone in their circle is looking out for them, never who; the other trusted contacts are told
 * who, so they can talk. Any trusted contact can end it.
 *
 * The other half, a new helper's first week without money and property, is a sharing rule
 * (@afterword/core/sharing, SETTLING_DAYS), applied wherever entries are read (items.ts).
 */
import { pg } from "../db";
import { env } from "../env";
import { logEvent } from "../events";
import { AppError } from "../http";
import { letter, sendQuietly } from "../mail";
import { firstName, type OpenPlan, requireNotReleased, touchPlan } from "./access";
import { dateWords } from "./words";

export const PAUSE_DAYS = 14;
export const ELDERCARE = { phone: "1-800-677-1116", url: "https://eldercare.acl.gov/" } as const;

/** Whether widening changes are paused now. */
export function pausedUntil(p: OpenPlan, now = new Date()): Date | null {
  const until = p.plan.paused_until;
  return until && until > now ? until : null;
}

/** Refuses a change that would let anyone see or receive more, while a pause holds. */
export function requireNotPaused(p: OpenPlan): void {
  const until = pausedUntil(p);
  if (!until) return;
  const your = p.isPlanner ? "your" : `${firstName(p.name)}'s`;
  throw new AppError(
    409,
    "paused",
    `Until ${dateWords(until)}, changes that would give anyone more of ${your} plan are paused, because someone in ${your} circle asked us to wait. Removing people and making entries more private still work.`,
  );
}

function trustedOnly(p: OpenPlan) {
  if (p.role !== "trusted" || p.actor.via !== "site") {
    throw new AppError(403, "trusted_only", "This is for trusted contacts.");
  }
  requireNotReleased(p);
}

/** A trusted contact's "I'm worried about June": a pause on widening changes, and word to others. */
export async function pauseChanges(p: OpenPlan): Promise<Date> {
  trustedOnly(p);
  const until = new Date(Date.now() + PAUSE_DAYS * 86_400_000);
  await pg()`
    update afterword.plans set paused_until = ${until}, paused_by = ${p.member.id}
    where id = ${p.plan.id}`;
  await logEvent(p.actor, { planId: p.plan.id, action: "safeguard.paused" });
  await touchPlan(p.plan.id);

  const owner = firstName(p.name);
  // Loaded here, not at the top: circle.ts asks this module before each widening change.
  const { memberNames } = await import("./circle");
  const names = await memberNames(p);
  const asker = names.get(p.member.id) ?? "A trusted contact";
  const origin = env().PUBLIC_ORIGIN;
  const [planner] = await pg()<{ email: string }[]>`
    select u.email from afterword.plans pl join afterword.users u on u.id = pl.planner_user_id
    where pl.id = ${p.plan.id}`;
  if (planner) {
    await sendQuietly(
      letter({
        to: planner.email,
        subject: "Someone in your circle is looking out for you",
        heading: "Someone in your circle is looking out for you",
        body: [
          `One of your trusted contacts asked Afterword to pause, until ${dateWords(until)}, any change that would let someone see or receive more of your plan.`,
          "Nothing anyone can see now has changed, and you can still remove people or make entries more private.",
          "If anyone is asking you to make changes you're unsure about, you can take your time. If you'd like to talk to someone, the Eldercare Locator is free: 1-800-677-1116.",
        ],
        action: { label: "Open your plan", url: `${origin}/plan/${p.plan.id}` },
        key: `paused:${p.plan.id}:${until.toISOString()}`,
      }),
    );
  }
  const others = await pg()<{ id: string; email: string }[]>`
    select id, email from afterword.members
    where plan_id = ${p.plan.id} and role = 'trusted' and id <> ${p.member.id}
      and removed_at is null and accepted_at is not null and approved_at is not null`;
  for (const o of others) {
    await sendQuietly(
      letter({
        to: o.email,
        subject: `${asker} is worried about ${owner}`,
        heading: `${asker} is worried about ${owner}`,
        body: [
          `${asker} asked Afterword to pause, until ${dateWords(until)}, any change that would give anyone more of ${owner}'s plan. Nothing in it is shown to anyone because of this.`,
          `If you're worried too, talk with ${asker}, and with ${owner}. To talk to someone about elder abuse, the Eldercare Locator is free: 1-800-677-1116. If ${owner} is in danger, call 911.`,
        ],
        action: { label: `Open ${owner}'s plan`, url: `${origin}/plan/${p.plan.id}` },
        key: `paused:${p.plan.id}:${until.toISOString()}:${o.id}`,
      }),
    );
  }
  return until;
}

/** Any trusted contact ends a pause early, once they've talked. The planner hears it's over. */
export async function endPause(p: OpenPlan): Promise<void> {
  trustedOnly(p);
  if (!pausedUntil(p)) return;
  await pg()`update afterword.plans set paused_until = null, paused_by = null where id = ${p.plan.id}`;
  await logEvent(p.actor, { planId: p.plan.id, action: "safeguard.pause_ended" });
  const [planner] = await pg()<{ email: string }[]>`
    select u.email from afterword.plans pl join afterword.users u on u.id = pl.planner_user_id
    where pl.id = ${p.plan.id}`;
  if (planner) {
    await sendQuietly(
      letter({
        to: planner.email,
        subject: "Changes to your plan are no longer paused",
        heading: "Changes to your plan are no longer paused",
        body: ["The trusted contact who asked us to pause changes has said it can end."],
        action: { label: "Open your plan", url: `${env().PUBLIC_ORIGIN}/plan/${p.plan.id}` },
        key: `unpaused:${p.plan.id}:${Date.now()}`,
      }),
    );
  }
}
