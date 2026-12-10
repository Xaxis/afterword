/**
 * Keeping in touch (docs/product/flows.md, section 18), run daily by the maintain cron:
 * - "Your plan, six months on": a note to the planner when their plan hasn't been changed or opened
 *   in the months they chose (07-craft-and-identity.md, the nudge email), easy to change or stop.
 * - "Check on me" for a planner who lives alone (03-trust-release-security.md, 1.9): off unless
 *   chosen. After that many months without the planner opening their plan, check-ins go out on days
 *   0, 7, 14 and 21, each with an "I'm fine" link; on day 30 the circle is asked to check on them.
 *   Silence never starts a release. Any sign of the planner (life.ts) ends the round.
 * - Once a year each trusted contact is told they still are (03, 1.3).
 * No email carries anything from the plan but first names and dates.
 */
import { createHmac } from "node:crypto";
import { openPlanKey, sha256, unseal } from "../crypto";
import { pg } from "../db";
import { env } from "../env";
import { logEvent, systemActor } from "../events";
import { AppError } from "../http";
import { letter, sendQuietly } from "../mail";
import { firstName, type OpenPlan, openPlan, planNameAad, requireNotReleased } from "./access";
import { weekInWords } from "./activity";
import { actorNames } from "./circle";
import { dateWords } from "./words";

export const NUDGE_MONTHS = [3, 6, 12] as const;
export const CHECK_ON_MONTHS = [3, 6, 12] as const;
/** The days of a round on which the planner is checked on; the circle is asked on CIRCLE_DAY. */
export const CHECKIN_DAYS = [0, 7, 14, 21] as const;
export const CIRCLE_DAY = 30;
const DAY = 86_400_000;

const NUMBERS = [
  "",
  "one",
  "two",
  "three",
  "four",
  "five",
  "six",
  "seven",
  "eight",
  "nine",
  "ten",
  "eleven",
];

/** "six months", "a year", "two years": how long, in the words a letter would use. */
export function spanWords(months: number): string {
  if (months < 12) return `${NUMBERS[Math.max(months, 1)]} ${months === 1 ? "month" : "months"}`;
  const years = Math.floor(months / 12);
  return years === 1 ? "a year" : `${NUMBERS[years] ?? years} years`;
}

/** Whole months from one date to another, counted as the calendar does. */
export function monthsBetween(from: Date, to: Date): number {
  let m =
    (to.getUTCFullYear() - from.getUTCFullYear()) * 12 + to.getUTCMonth() - from.getUTCMonth();
  if (to.getUTCDate() < from.getUTCDate()) m -= 1;
  return Math.max(m, 0);
}

function plannerHere(p: OpenPlan) {
  if (!p.isPlanner || p.actor.via !== "site") {
    throw new AppError(403, "planner_only", "Only the planner decides this.");
  }
  requireNotReleased(p);
}

function oneOf(months: number | null, allowed: readonly number[]): number | null {
  if (months !== null && !allowed.includes(months)) {
    throw new AppError(400, "bad_months", "Choose one of the times shown.");
  }
  return months;
}

/** How often the planner hears from Afterword about their plan: 3, 6 or 12 months, or never. */
export async function setNudge(p: OpenPlan, months: number | null): Promise<void> {
  plannerHere(p);
  const m = oneOf(months, NUDGE_MONTHS);
  await pg()`update afterword.plans set nudge_months = ${m} where id = ${p.plan.id}`;
  await logEvent(p.actor, { planId: p.plan.id, action: "touch.nudge_set", detail: { months: m } });
}

/** "Check on me": on after 3, 6 or 12 months of silence, or off. Either way a round in progress ends. */
export async function setCheckOn(p: OpenPlan, months: number | null): Promise<void> {
  plannerHere(p);
  const m = oneOf(months, CHECK_ON_MONTHS);
  await pg()`
    update afterword.plans set check_on_months = ${m}, checkin_started_at = null, checkins_sent = 0,
      circle_asked_at = null, fine_hash = null
    where id = ${p.plan.id}`;
  await logEvent(p.actor, {
    planId: p.plan.id,
    action: "touch.check_on_set",
    detail: { months: m },
  });
}

/**
 * A round's "I'm fine" link: the same in each of its emails, made from the plan and the round's
 * start with a server secret. Only its hash is stored (fine_hash).
 */
export function fineToken(planId: string, round: Date): string {
  return createHmac("sha256", env().CODE_SECRET)
    .update(`fine:${planId}:${round.toISOString()}`)
    .digest("base64url");
}

/**
 * The planner's "I'm fine" link from a check-in: a sign of life without signing in. It ends the
 * round (and, as any sign of the planner does, stops a report waiting), and tells the circle if they
 * were asked to check. A link from a round that has ended finds nothing.
 */
export async function fineByLink(token: string): Promise<{ planName: string } | null> {
  if (!/^[A-Za-z0-9_-]{43}$/.test(token)) return null;
  const [r] = await pg()<
    { id: string; data_key: string; name_sealed: string; planner_user_id: string }[]
  >`
    select id, data_key, name_sealed, planner_user_id from afterword.plans
    where fine_hash = ${sha256(token)} and checkin_started_at is not null and release_state = 'none'`;
  if (!r) return null;
  const planName = unseal(openPlanKey(r.id, r.data_key), r.name_sealed, planNameAad(r.id));
  const { signOfLife } = await import("./life");
  await signOfLife(
    { id: `user:${r.planner_user_id}`, label: planName, via: "site", userId: r.planner_user_id },
    { id: r.id, release_state: "none" },
    planName,
  );
  await pg()`update afterword.plans set planner_seen_at = now() where id = ${r.id}`;
  return { planName };
}

interface Counts {
  nudged: number;
  checkins: number;
  asked: number;
  reminded: number;
  digests: number;
}

/** Everything keeping in touch sends today. `only` keeps a test to its own plans. */
export async function keepInTouch(now = new Date(), only?: string[]): Promise<Counts> {
  const counts: Counts = { nudged: 0, checkins: 0, asked: 0, reminded: 0, digests: 0 };
  const onlyPlans = only ? pg()`and p.id = any(${only as string[]})` : pg()``;
  const onlyMembers = only ? pg()`and m.plan_id = any(${only as string[]})` : pg()``;
  const origin = env().PUBLIC_ORIGIN;

  // The planner, when the plan has sat untouched (not changed, not opened, not written about) for
  // as long as they chose.
  const quiet = await pg()<
    { id: string; data_key: string; name_sealed: string; email: string; updated_at: Date }[]
  >`
    select p.id, p.data_key, p.name_sealed, u.email, p.updated_at
    from afterword.plans p join afterword.users u on u.id = p.planner_user_id
    where p.release_state = 'none' and p.nudge_months is not null
      and greatest(p.updated_at, coalesce(p.planner_seen_at, p.created_at), coalesce(p.nudged_at, p.created_at))
        < ${now}::timestamptz - make_interval(months => p.nudge_months)
      ${onlyPlans}`;
  for (const r of quiet) {
    const name = unseal(openPlanKey(r.id, r.data_key), r.name_sealed, planNameAad(r.id));
    const span = spanWords(monthsBetween(r.updated_at, now));
    await sendQuietly(
      letter({
        to: r.email,
        subject: `Your plan, ${span} on`,
        heading: `Hello ${firstName(name)},`,
        body: [
          `You last changed your plan on ${dateWords(r.updated_at)}. Nothing needs doing.`,
          "If something has changed, such as a new address, a new bank or someone new in your life, it takes a few minutes to update.",
        ],
        action: { label: "Open your plan", url: `${origin}/plan/${r.id}` },
        footnote: "You can change how often we write, or stop these emails, in Settings.",
        key: `nudge:${r.id}:${now.toISOString().slice(0, 10)}`,
      }),
    );
    await pg()`update afterword.plans set nudged_at = ${now} where id = ${r.id}`;
    await logEvent(systemActor("touch"), { planId: r.id, action: "touch.nudged" });
    counts.nudged++;
  }

  // "Check on me": the planner hasn't opened their plan in as long as they chose.
  const silent = await pg()<
    {
      id: string;
      data_key: string;
      name_sealed: string;
      email: string;
      check_on_months: number;
      seen: Date;
      checkin_started_at: Date | null;
      checkins_sent: number;
      circle_asked_at: Date | null;
    }[]
  >`
    select p.id, p.data_key, p.name_sealed, u.email, p.check_on_months,
      coalesce(p.planner_seen_at, p.created_at) as seen,
      p.checkin_started_at, p.checkins_sent, p.circle_asked_at
    from afterword.plans p join afterword.users u on u.id = p.planner_user_id
    where p.release_state = 'none' and p.check_on_months is not null
      and coalesce(p.planner_seen_at, p.created_at) < ${now}::timestamptz - make_interval(months => p.check_on_months)
      ${onlyPlans}`;
  for (const r of silent) {
    const name = unseal(openPlanKey(r.id, r.data_key), r.name_sealed, planNameAad(r.id));
    const first = firstName(name);
    const started = r.checkin_started_at ?? now;
    if (!r.checkin_started_at) {
      await pg()`
        update afterword.plans set checkin_started_at = ${started}, checkins_sent = 0,
          circle_asked_at = null, fine_hash = ${sha256(fineToken(r.id, started))}
        where id = ${r.id}`;
    }
    const day = Math.floor((now.getTime() - started.getTime()) / DAY);
    const due = CHECKIN_DAYS[r.checkins_sent];
    if (!r.checkin_started_at || (due !== undefined && day >= due)) {
      const n = r.checkin_started_at ? r.checkins_sent + 1 : 1;
      const askOn = new Date(started.getTime() + CIRCLE_DAY * DAY);
      await sendQuietly(
        letter({
          to: r.email,
          subject: `Are you all right, ${first}?`,
          heading: `Are you all right, ${first}?`,
          body: [
            `You asked Afterword to check on you if we hadn't heard from you in ${spanWords(r.check_on_months)}. You last opened your plan on ${dateWords(r.seen)}.`,
            "If you're all right, press the button. You don't need to sign in.",
            `If we don't hear from you by ${dateWords(askOn)}, we'll ask the people in your circle to check on you. Nothing in your plan is passed on because of this.`,
          ],
          action: { label: "I'm fine", url: `${origin}/fine/${fineToken(r.id, started)}` },
          footnote:
            'You can stop these check-ins, or change when they start, on your plan\'s "Passing it on" page.',
          key: `checkin:${r.id}:${started.toISOString()}:${n}`,
        }),
      );
      await pg()`update afterword.plans set checkins_sent = ${n} where id = ${r.id}`;
      await logEvent(systemActor("touch"), {
        planId: r.id,
        action: "touch.checked_in",
        detail: { n },
      });
      counts.checkins++;
    } else if (day >= CIRCLE_DAY && !r.circle_asked_at) {
      const circle = await pg()<{ id: string; email: string }[]>`
        select id, email from afterword.members
        where plan_id = ${r.id} and role <> 'planner' and removed_at is null
          and accepted_at is not null and approved_at is not null`;
      for (const m of circle) {
        await sendQuietly(
          letter({
            to: m.email,
            subject: `Please check on ${first}`,
            heading: `Please check on ${first}`,
            body: [
              `We haven't heard from ${first} in ${spanWords(monthsBetween(r.seen, now))}. ${first} asked Afterword to let the people in their circle know if that happened, and our emails to ${first} this month have had no answer.`,
              `Please check on ${first}: a call or a visit. If they're all right, they only need to open Afterword, or press "I'm fine" in one of our emails.`,
              `Nothing in ${first}'s plan is passed on because of this. If ${first} has died or can no longer manage their own affairs, you can tell Afterword from the plan's page.`,
            ],
            action: { label: `Open ${first}'s plan`, url: `${origin}/plan/${r.id}` },
            key: `asked:${r.id}:${started.toISOString()}:${m.id}`,
          }),
        );
      }
      await pg()`update afterword.plans set circle_asked_at = ${now} where id = ${r.id}`;
      await logEvent(systemActor("touch"), {
        planId: r.id,
        action: "touch.circle_asked",
        detail: { people: circle.length },
      });
      counts.asked++;
    }
  }

  // Each trusted contact, once a year: you still are.
  const trusted = await pg()<
    { id: string; email: string; plan_id: string; data_key: string; name_sealed: string }[]
  >`
    select m.id, m.email, m.plan_id, p.data_key, p.name_sealed
    from afterword.members m join afterword.plans p on p.id = m.plan_id
    where m.role = 'trusted' and m.removed_at is null and m.accepted_at is not null
      and m.approved_at is not null and p.release_state = 'none'
      and coalesce(m.reminded_at, m.accepted_at) < ${now}::timestamptz - interval '1 year'
      ${onlyMembers}`;
  for (const m of trusted) {
    const name = unseal(openPlanKey(m.plan_id, m.data_key), m.name_sealed, planNameAad(m.plan_id));
    const first = firstName(name);
    await sendQuietly(
      letter({
        to: m.email,
        subject: `You're still ${first}'s trusted contact`,
        heading: `You're still ${first}'s trusted contact`,
        body: [
          `${first} chose you as one of their trusted contacts on Afterword, and you still are. Nothing is needed from you now.`,
          `If ${first} dies or can no longer manage their own affairs, you can tell Afterword, and we may ask you to confirm it when someone else does. Then you receive what ${first} chose for you.`,
          `If you'd rather not be ${first}'s trusted contact any more, tell ${first}: they can change their circle at any time.`,
        ],
        action: { label: `Open ${first}'s plan`, url: `${origin}/plan/${m.plan_id}` },
        key: `still:${m.id}:${now.toISOString().slice(0, 10)}`,
      }),
    );
    await pg()`update afterword.members set reminded_at = ${now} where id = ${m.id}`;
    counts.reminded++;
  }
  // The planner, once a week when others did something in their plan: who, in counts only.
  const weekly = await pg()<
    { id: string; planner_user_id: string; email: string; digest_sent_at: Date | null }[]
  >`
    select p.id, p.planner_user_id, u.email, p.digest_sent_at
    from afterword.plans p join afterword.users u on u.id = p.planner_user_id
    where p.release_state = 'none'
      and (p.digest_sent_at is null or p.digest_sent_at < ${now}::timestamptz - interval '7 days')
      and exists (
        select 1 from afterword.events e
        where e.plan_id = p.id and e.actor_id <> 'user:' || p.planner_user_id
          and e.actor_id not like 'system:%'
          and e.at > greatest(coalesce(p.digest_sent_at, '-infinity'::timestamptz),
                              ${now}::timestamptz - interval '7 days'))
      ${onlyPlans}`;
  for (const r of weekly) {
    // Opened as the planner by the system: no visit is recorded, nothing is stopped.
    const p = await openPlan(systemActor("touch"), r.planner_user_id, r.id);
    const since = new Date(Math.max(r.digest_sent_at?.getTime() ?? 0, now.getTime() - 7 * DAY));
    const lines = await weekInWords(p, since, await actorNames(p));
    if (!lines.length) continue;
    await sendQuietly(
      letter({
        to: r.email,
        subject: "What happened in your plan this week",
        heading: `Hello ${firstName(p.name)},`,
        body: ["This week, in your plan:", ...lines],
        action: { label: "See what they did", url: `${origin}/plan/${r.id}/activity` },
        footnote:
          "We write each week that someone else does something in your plan. Nothing from your plan is in this email.",
        key: `digest:${r.id}:${now.toISOString().slice(0, 10)}`,
      }),
    );
    await pg()`update afterword.plans set digest_sent_at = ${now} where id = ${r.id}`;
    counts.digests++;
  }
  return counts;
}
