/**
 * The planner being here. The planner opening their plan on Afterword's site (never an assistant
 * answering whoever holds their Claude or ChatGPT account) stops a waiting report at once and ends
 * an incapacity release: cancelling never needs more proof than that
 * (docs/research/03-trust-release-security.md). Undoing a death release takes more: a deliberate
 * press after a fresh sign-in (release.ts, takeBackPlan). Everyone in the
 * circle is told. Kept apart from release.ts so openPlan() can call it without a cycle.
 */
import { pg } from "../db";
import { env } from "../env";
import { type Actor, logEvent } from "../events";
import { letter, sendQuietly } from "../mail";

const first = (name: string) => name.trim().split(/\s+/)[0] ?? name;

async function tellCircle(
  planId: string,
  planName: string,
  subject: string,
  body: string[],
  key: string,
) {
  const rows = await pg()<{ id: string; email: string }[]>`
    select id, email from afterword.members
    where plan_id = ${planId} and role <> 'planner' and removed_at is null and accepted_at is not null`;
  for (const r of rows) {
    await sendQuietly(
      letter({
        to: r.email,
        subject,
        heading: subject,
        body,
        action: {
          label: `Open ${first(planName)}'s plan`,
          url: `${env().PUBLIC_ORIGIN}/plan/${planId}`,
        },
        key: `${key}:${r.id}`,
      }),
    );
  }
}

/** Returns what it stopped, so the page can say so. */
export async function signOfLife(
  actor: Actor,
  plan: { id: string; release_state: string },
  planName: string,
): Promise<{ stopped: "report" | "incapacity" | null }> {
  // "Check on me": any sign of the planner ends a round of check-ins. If the circle was asked to
  // check on them, the circle hears they're all right.
  const [round] = await pg()<{ circle_asked_at: Date | null }[]>`
    update afterword.plans p set checkin_started_at = null, checkins_sent = 0, circle_asked_at = null,
      fine_hash = null
    from (select id, circle_asked_at from afterword.plans
          where id = ${plan.id} and checkin_started_at is not null for update) old
    where p.id = old.id
    returning old.circle_asked_at`;
  if (round) {
    await logEvent(actor, { planId: plan.id, action: "touch.round_ended" });
    if (round.circle_asked_at) {
      await tellCircle(
        plan.id,
        planName,
        `${first(planName)} is all right`,
        [
          `${first(planName)} has been in touch with Afterword, so there's no need to check on them for us. Thank you for looking out for them.`,
        ],
        `fine:${plan.id}:${round.circle_asked_at.toISOString()}`,
      );
    }
  }
  const stopped = await pg()<{ id: string; kind: string }[]>`
    update afterword.reports set status = 'cancelled', cancelled_at = now(), cancelled_by = ${actor.id},
      cancel_reason = 'planner', cancel_hash = null
    where plan_id = ${plan.id} and status = 'waiting'
    returning id, kind`;
  if (stopped.length) {
    await logEvent(actor, {
      planId: plan.id,
      action: "release.stopped",
      target: stopped[0]!.id,
      detail: { reason: "planner" },
    });
    await tellCircle(
      plan.id,
      planName,
      `${first(planName)} is here: nothing will be passed on`,
      [
        `Someone told Afterword that ${first(planName)} ${stopped[0]!.kind === "death" ? "had died" : "could no longer manage their affairs"}. ${first(planName)} has since signed in, so we've stopped it. Nothing has been passed on.`,
        "If you have questions, please talk with them directly.",
      ],
      `stopped:${stopped[0]!.id}`,
    );
    return { stopped: "report" };
  }
  if (plan.release_state === "incapacity") {
    const ended = await pg()`
      update afterword.plans set release_state = 'none', released_at = null
      where id = ${plan.id} and release_state = 'incapacity'`;
    if (ended.count) {
      await logEvent(actor, { planId: plan.id, action: "release.incapacity_ended" });
      await tellCircle(
        plan.id,
        planName,
        `${first(planName)} is managing their own affairs again`,
        [
          `${first(planName)} has signed in to Afterword, so what was opened while they couldn't manage is private to them again.`,
        ],
        `incapacity-ended:${plan.id}:${Date.now()}`,
      );
      return { stopped: "incapacity" };
    }
  }
  return { stopped: null };
}
