/**
 * The circle: the people around a plan (docs/product/security-model.md, "The circle").
 *
 * - The planner invites helpers (who add and change things now) and trusted contacts (who see
 *   nothing now unless it's shared with everyone, and receive things on release), and marks one
 *   or more of them as executor.
 * - A helper may invite someone too, but that person waits for the planner's yes, and the
 *   planner is told: a stranger posing as a helper can't quietly bring in someone else.
 * - An invitation is an emailed link holding 32 random bytes, kept only as a hash, good for 14
 *   days and once, and only for an account signed in with the address it was sent to, so a
 *   forwarded link opens nothing.
 * - Everyone already in the circle hears when a helper joins, so a new face is never a secret.
 * - Changes to the circle need a sign-in from the last 15 minutes.
 */

import { take } from "../auth/limits";
import { parseEmail } from "../auth/people";
import { requireWithin } from "../billing";
import { newId, randomToken, seal, sha256 } from "../crypto";
import { pg } from "../db";
import { env } from "../env";
import { logEvent } from "../events";
import { AppError } from "../http";
import { letter, sendMail, sendQuietly } from "../mail";
import {
  firstName,
  type MemberRow,
  memberName,
  memberNameAad,
  memberRelAad,
  memberRelationship,
  type OpenPlan,
  planTitle,
  requireNotReleased,
  requirePlanner,
  touchPlan,
} from "./access";
import { requireNotPaused } from "./safeguards";
import { dateWords, roleForInvitee } from "./words";

const INVITE_DAYS = 14;

export interface Member {
  id: string;
  name: string;
  email: string;
  relationship: string | null;
  role: MemberRow["role"];
  executor: boolean;
  /** "joined", "invited" (waiting for them), "waiting" (for the planner's yes), "expired". */
  status: "joined" | "invited" | "waiting" | "expired";
  invitedBy: string | null;
  isYou: boolean;
  createdAt: Date;
}

function statusOf(m: MemberRow, now = new Date()): Member["status"] {
  if (!m.approved_at) return "waiting";
  if (m.accepted_at) return "joined";
  if (m.invite_expires_at && m.invite_expires_at <= now) return "expired";
  return "invited";
}

export async function listMembers(p: OpenPlan): Promise<Member[]> {
  const rows = await pg()<MemberRow[]>`
    select * from afterword.members where plan_id = ${p.plan.id} and removed_at is null
    order by (role = 'planner') desc, created_at`;
  // Trusted contacts see who else is in the circle by name only, not their addresses.
  const seeAddresses = p.role !== "trusted";
  return rows.map((m) => ({
    id: m.id,
    name: memberName(p.key, m),
    email: seeAddresses || m.id === p.member.id ? m.email : "",
    relationship: memberRelationship(p.key, m),
    role: m.role,
    executor: m.executor,
    status: statusOf(m),
    invitedBy: m.invited_by,
    isYou: m.id === p.member.id,
    createdAt: m.created_at,
  }));
}

/** Names of members by id, for "goes to Sarah and Tom". */
export async function memberNames(p: OpenPlan): Promise<Map<string, string>> {
  const rows = await pg()<MemberRow[]>`
    select * from afterword.members where plan_id = ${p.plan.id} and removed_at is null`;
  return new Map(rows.map((m) => [m.id, memberName(p.key, m)]));
}

function requireFresh(fresh: boolean): void {
  if (!fresh) {
    throw new AppError(
      403,
      "not_fresh",
      "To change who is in your circle, sign in again first. It keeps your plan safe.",
    );
  }
}

function inviteLetter(
  p: OpenPlan,
  m: { email: string; role: "helper" | "trusted"; executor: boolean },
  token: string,
  fromName: string,
) {
  const planner = firstName(p.name);
  const what = roleForInvitee(m.role, planner);
  return letter({
    to: m.email,
    subject: `${fromName} asked you to join ${planTitle(p.name)} on Afterword`,
    // The same words as the page it opens.
    heading:
      m.role === "helper"
        ? `${fromName} has asked you to help with ${planTitle(p.name)}`
        : `${fromName} has asked you to be a trusted contact for ${planTitle(p.name)}`,
    body: [
      `Afterword is where ${planner} is gathering what their family will need one day: wishes, documents, accounts and letters.`,
      what,
      ...(m.executor
        ? [`${planner} has also named you as executor: the person who will settle things.`]
        : []),
      `The link below works for ${INVITE_DAYS} days, and only when you sign in with this email address (${m.email}).`,
    ],
    action: { label: "See the invitation", url: `${env().PUBLIC_ORIGIN}/invite/${token}` },
    footnote: `If you weren't expecting this, you can ignore it, or check with ${planner} first. Nothing happens unless you accept.`,
    key: `invite:${sha256(token).slice(0, 24)}`,
  });
}

/**
 * Invites someone into the circle. From the planner, the invitation goes out at once; from a
 * helper, it waits for the planner's yes and the planner is emailed.
 */
export async function invite(
  p: OpenPlan,
  fresh: boolean,
  input: {
    name: string;
    email: string;
    relationship?: string;
    role: "helper" | "trusted";
    executor?: boolean;
  },
): Promise<Member> {
  requireNotReleased(p);
  if (p.role === "trusted")
    throw new AppError(403, "read_only", "Only the planner and helpers can invite people.");
  requireFresh(fresh);
  requireNotPaused(p);
  const email = parseEmail(input.email);
  if (!email) throw new AppError(400, "bad_email", "That doesn't look like an email address.");
  const name = input.name.trim().slice(0, 120);
  if (!name) throw new AppError(400, "bad_name", "Give their name.");
  if (input.role !== "helper" && input.role !== "trusted")
    throw new AppError(400, "bad_role", "Choose helper or trusted contact.");
  const limited = await take([
    { name: "invite-plan-h", who: p.plan.id, limit: 20, windowSec: 3600 },
    { name: "invite-email-d", who: email, limit: 5, windowSec: 86_400 },
  ]);
  if (!limited.ok)
    throw new AppError(429, "slow_down", "That's a lot of invitations at once. Try again later.");
  const [had] = await pg()<{ id: string }[]>`
    select id from afterword.members where plan_id = ${p.plan.id} and email = ${email} and removed_at is null`;
  if (had) throw new AppError(409, "already", `${name} is already in the circle, or invited.`);
  // Free keeps a circle of 3 (billing.ts): everyone in it or invited, not the planner.
  const [counted] = await pg()<{ n: number }[]>`
    select count(*)::int as n from afterword.members
    where plan_id = ${p.plan.id} and role <> 'planner' and removed_at is null`;
  await requireWithin(p.plan.planner_user_id, "circle", (counted?.n ?? 0) + 1, (limit) =>
    p.isPlanner
      ? `Your plan is on Free, which has room for ${limit} people in your circle. Keeper has room for everyone: see Settings.`
      : `${firstName(p.name)}'s plan is on Free, which has room for ${limit} people in the circle. ${firstName(p.name)} can change that in Settings.`,
  );
  const id = newId("m");
  const token = randomToken(32);
  // While a plan is being set up, its helpers bring in other helpers themselves: there's no planner
  // yet to ask. A trusted contact, who confirms a death and receives, always waits for the planner.
  const byPlanner = p.isPlanner || (p.settingUp && input.role === "helper");
  const executor = p.isPlanner ? !!input.executor : false;
  const relationship = input.relationship?.trim().slice(0, 120) || null;
  const [user] = await pg()<
    { id: string }[]
  >`select id from afterword.users where email = ${email}`;
  await pg().begin(async (tx) => {
    await tx`
      insert into afterword.members
        (id, plan_id, user_id, email, name_sealed, relationship_sealed, role, executor, invited_by,
         invite_hash, invite_expires_at, invite_sent_at, approved_at)
      values (${id}, ${p.plan.id}, ${user?.id ?? null}, ${email},
              ${seal(p.key, name, memberNameAad({ id }))},
              ${relationship ? seal(p.key, relationship, memberRelAad({ id })) : null},
              ${input.role}, ${executor}, ${p.actor.userId}, ${byPlanner ? sha256(token) : null},
              ${new Date(Date.now() + INVITE_DAYS * 86_400_000)},
              ${byPlanner ? new Date() : null}, ${byPlanner ? new Date() : null})`;
    await logEvent(
      p.actor,
      {
        planId: p.plan.id,
        action: byPlanner ? "circle.invited" : "circle.proposed",
        target: id,
        detail: { role: input.role, executor },
      },
      tx,
    );
    await touchPlan(p.plan.id, tx);
  });
  const fromName = p.isPlanner ? firstName(p.name) : p.actor.label;
  if (byPlanner) {
    await sendMail(inviteLetter(p, { email, role: input.role, executor }, token, fromName));
  } else {
    // No invitation goes out yet: approveMember() sends a fresh one once the planner says yes. A
    // plan being set up has no planner to email: they see it when they take it over.
    const planner = await plannerOf(p);
    if (planner) {
      await sendQuietly(
        letter({
          to: planner.email,
          subject: `${p.actor.label} would like to add ${name} to your circle`,
          heading: `${p.actor.label} would like to add ${name} to your circle`,
          body: [
            `${p.actor.label} asked to add ${name} (${email}) as ${input.role === "helper" ? "a helper, who could see and add to your plan" : "a trusted contact"}.`,
            "Nothing happens until you say yes. If you don't know this person, or weren't expecting this, say no.",
          ],
          action: {
            label: "Review in Afterword",
            url: `${env().PUBLIC_ORIGIN}/plan/${p.plan.id}/circle`,
          },
          key: `proposed:${id}`,
        }),
      );
    }
  }
  return (await listMembers(p)).find((m) => m.id === id)!;
}

async function plannerOf(p: OpenPlan): Promise<{ email: string } | undefined> {
  const [row] = await pg()<{ email: string }[]>`
    select u.email from afterword.members m join afterword.users u on u.id = m.user_id
    where m.plan_id = ${p.plan.id} and m.role = 'planner' and m.removed_at is null`;
  return row;
}

const TAKE_OVER_DAYS = 30;

/**
 * Invites the person a plan is about to take it over: a helper setting it up sends it when they're
 * ready, and again if it's lost. The link works for 30 days, for that address only.
 */
export async function inviteToTakeOver(p: OpenPlan): Promise<void> {
  if (!p.settingUp || p.role !== "helper") {
    throw new AppError(409, "not_setting_up", "This plan is already its planner's.");
  }
  const [m] = await pg()<MemberRow[]>`
    select * from afterword.members where plan_id = ${p.plan.id} and role = 'planner'
      and removed_at is null and accepted_at is null`;
  if (!m) throw new AppError(409, "taken", "This plan has been taken over already.");
  const limited = await take([
    { name: "invite-email-d", who: m.email, limit: 5, windowSec: 86_400 },
  ]);
  if (!limited.ok) {
    throw new AppError(
      429,
      "slow_down",
      "We've sent this invitation a few times today. Try tomorrow.",
    );
  }
  const token = randomToken(32);
  await pg()`
    update afterword.members set invite_hash = ${sha256(token)}, invite_sent_at = now(),
      invite_expires_at = ${new Date(Date.now() + TAKE_OVER_DAYS * 86_400_000)}
    where id = ${m.id}`;
  await logEvent(p.actor, { planId: p.plan.id, action: "plan.offered", target: m.id });
  const planner = firstName(p.name);
  await sendMail(
    letter({
      to: m.email,
      subject: `${p.actor.label} has started a plan for you on Afterword`,
      heading: `${p.actor.label} has started a plan for you`,
      body: [
        `${p.actor.label} has been writing down what your family will need one day: your wishes, where your papers are, the people to call. It's your plan, in your name, ${planner}.`,
        "Nothing in it is passed on to anyone until you take it over. Then you decide who sees each part, and who receives what after you die. You can change or remove anything.",
        `The link below works for ${TAKE_OVER_DAYS} days, and only when you sign in with this email address (${m.email}). There's no password: we email you a code.`,
      ],
      action: { label: "See your plan", url: `${env().PUBLIC_ORIGIN}/invite/${token}` },
      footnote: `If you weren't expecting this, check with ${p.actor.label} first. Nothing happens unless you take it over.`,
      key: `offer:${sha256(token).slice(0, 24)}`,
    }),
  );
}

/** When the person a plan is about was last invited to take it over, if they have been. */
/**
 * The address the plan will be handed to, corrected before it's taken over: a typo, or the parent
 * has just set up an address of her own. Any invitation already sent stops working, since it went
 * to the old address. It must be hers alone (see the offer card): it's how a report of her death
 * reaches her, and a shared address would make someone else's sign-in count as hers.
 */
export async function changeTakeOverEmail(p: OpenPlan, raw: string): Promise<void> {
  if (!p.settingUp || p.role !== "helper") {
    throw new AppError(409, "not_setting_up", "This plan is already its planner's.");
  }
  const email = parseEmail(raw);
  if (!email) throw new AppError(400, "bad_email", "That doesn't look like an email address.");
  const [me] = await pg()<{ email: string }[]>`
    select email from afterword.users where id = ${p.actor.userId}`;
  if (me && me.email.toLowerCase() === email) {
    throw new AppError(
      400,
      "own_email",
      "That's your own email address. Give theirs, so the plan can be handed to them.",
    );
  }
  const [user] = await pg()<
    { id: string }[]
  >`select id from afterword.users where email = ${email}`;
  const changed = await pg()`
    update afterword.members set email = ${email}, user_id = ${user?.id ?? null},
      invite_hash = null, invite_sent_at = null, invite_expires_at = null
    where plan_id = ${p.plan.id} and role = 'planner' and removed_at is null and accepted_at is null`;
  if (!changed.count) throw new AppError(409, "taken", "This plan has been taken over already.");
  await logEvent(p.actor, { planId: p.plan.id, action: "plan.offer_address_changed" });
}

export async function takeOverOffer(
  p: OpenPlan,
): Promise<{ email: string; sentAt: Date | null } | null> {
  if (!p.settingUp) return null;
  const [m] = await pg()<MemberRow[]>`
    select * from afterword.members where plan_id = ${p.plan.id} and role = 'planner'
      and removed_at is null and accepted_at is null`;
  return m ? { email: m.email, sentAt: m.invite_sent_at } : null;
}

/**
 * The person a plan is about takes it over: their seat becomes theirs, the plan is in their hands
 * from now on, and the helpers who set it up are told. A person has one plan of their own.
 */
async function takeOver(
  planId: string,
  memberId: string,
  user: { id: string; email: string; name: string | null },
) {
  const [own] = await pg()<{ id: string }[]>`
    select id from afterword.plans where planner_user_id = ${user.id}`;
  if (own) {
    throw new AppError(
      409,
      "has_plan",
      "You already have a plan of your own on Afterword. Ask whoever started this one to add what they wrote to yours instead.",
    );
  }
  const taken = await pg().begin(async (tx) => {
    const rows = await tx`
      update afterword.members set user_id = ${user.id}, accepted_at = now(), invite_hash = null
      where id = ${memberId} and accepted_at is null and removed_at is null and role = 'planner'`;
    if (!rows.count) return false;
    await tx`update afterword.plans set planner_user_id = ${user.id}, planner_seen_at = now()
             where id = ${planId} and planner_user_id is null`;
    return true;
  });
  if (!taken) throw new AppError(409, "used", "This plan has been taken over already.");
  const actor = {
    id: `user:${user.id}`,
    label: user.name?.trim() || user.email,
    via: "site" as const,
    userId: user.id,
  };
  await logEvent(actor, { planId, action: "plan.taken_over", target: memberId });
  await touchPlan(planId);
  const [plan] = await pg()<{ data_key: string; name_sealed: string }[]>`
    select data_key, name_sealed from afterword.plans where id = ${planId}`;
  const { openPlanKey, unseal } = await import("../crypto");
  const name = unseal(
    openPlanKey(planId, plan!.data_key),
    plan!.name_sealed,
    `plan:${planId}:name`,
  );
  const helpers = await pg()<{ email: string; id: string }[]>`
    select email, id from afterword.members where plan_id = ${planId} and role = 'helper'
      and removed_at is null and accepted_at is not null`;
  for (const h of helpers) {
    await sendQuietly(
      letter({
        to: h.email,
        subject: `${firstName(name)} has taken over ${planTitle(name)}`,
        heading: `${firstName(name)} has taken over ${planTitle(name)}`,
        body: [
          `The plan you helped set up is ${firstName(name)}'s now. You're still a helper: you can see and add to what ${firstName(name)} shares with helpers.`,
          `From now on ${firstName(name)} decides who sees each part, and who receives what.`,
        ],
        action: { label: "Open Afterword", url: `${env().PUBLIC_ORIGIN}/plan/${planId}` },
        key: `taken-over:${memberId}:${h.id}`,
      }),
    );
  }
}

/** The planner says yes to someone a helper invited: a fresh invitation goes out. */
export async function approveMember(p: OpenPlan, fresh: boolean, memberId: string): Promise<void> {
  requirePlanner(p);
  requireNotReleased(p);
  requireFresh(fresh);
  requireNotPaused(p);
  const [m] = await pg()<MemberRow[]>`
    select * from afterword.members where id = ${memberId} and plan_id = ${p.plan.id}
      and removed_at is null and approved_at is null`;
  if (!m) throw new AppError(404, "not_found", "There's no one waiting for your yes.");
  const token = randomToken(32);
  await pg()`
    update afterword.members set approved_at = now(), invite_hash = ${sha256(token)},
      invite_sent_at = now(), invite_expires_at = ${new Date(Date.now() + INVITE_DAYS * 86_400_000)}
    where id = ${memberId}`;
  await logEvent(p.actor, { planId: p.plan.id, action: "circle.approved", target: memberId });
  await sendMail(
    inviteLetter(
      p,
      { email: m.email, role: m.role === "helper" ? "helper" : "trusted", executor: m.executor },
      token,
      firstName(p.name),
    ),
  );
  await touchPlan(p.plan.id);
}

/** Sends a fresh invitation (the old link stops working). */
export async function resendInvite(p: OpenPlan, fresh: boolean, memberId: string): Promise<void> {
  requirePlanner(p);
  requireNotReleased(p);
  requireFresh(fresh);
  const [m] = await pg()<MemberRow[]>`
    select * from afterword.members where id = ${memberId} and plan_id = ${p.plan.id}
      and removed_at is null and accepted_at is null and approved_at is not null`;
  if (!m) throw new AppError(404, "not_found", "That invitation was already accepted or removed.");
  const limited = await take([
    { name: "invite-email-d", who: m.email, limit: 5, windowSec: 86_400 },
  ]);
  if (!limited.ok)
    throw new AppError(
      429,
      "slow_down",
      "We've sent this invitation a few times today. Try tomorrow.",
    );
  const token = randomToken(32);
  await pg()`
    update afterword.members set invite_hash = ${sha256(token)}, invite_sent_at = now(),
      invite_expires_at = ${new Date(Date.now() + INVITE_DAYS * 86_400_000)}
    where id = ${memberId}`;
  await logEvent(p.actor, { planId: p.plan.id, action: "circle.reinvited", target: memberId });
  await sendMail(
    inviteLetter(
      p,
      { email: m.email, role: m.role === "helper" ? "helper" : "trusted", executor: m.executor },
      token,
      firstName(p.name),
    ),
  );
}

/** How long ago counts as "new" or "long-standing" for the isolation check. */
export const NEW_DAYS = 30;

/**
 * The isolation check (research 03, section 5.4): removing someone long in the circle within 30
 * days of someone new arriving is how a person who means harm cuts a planner off. It never blocks
 * the removal: it asks first, then tells the trusted contacts who have been there longest (never
 * who was removed), and gives the newcomers a longer first stretch. The ids of the newcomers, or
 * none when the check doesn't apply.
 */
export async function newcomersBesides(p: OpenPlan, memberId: string): Promise<string[]> {
  const [m] = await pg()<{ created_at: Date }[]>`
    select created_at from afterword.members where id = ${memberId} and plan_id = ${p.plan.id}
      and removed_at is null and role <> 'planner'`;
  if (!m || m.created_at > new Date(Date.now() - NEW_DAYS * 86_400_000)) return [];
  const rows = await pg()<{ id: string }[]>`
    select id from afterword.members
    where plan_id = ${p.plan.id} and id <> ${memberId} and role <> 'planner' and removed_at is null
      and created_at > now() - make_interval(days => ${NEW_DAYS})`;
  return rows.map((r) => r.id);
}

/** Removes someone from the circle (or lets someone leave). Their access ends at once. */
export async function removeMember(
  p: OpenPlan,
  fresh: boolean,
  memberId: string,
  opts: { checked?: boolean } = {},
): Promise<void> {
  const leaving = memberId === p.member.id;
  if (leaving && p.isPlanner) throw new AppError(400, "planner", "You can't leave your own plan.");
  const newcomers = leaving ? [] : await newcomersBesides(p, memberId);
  if (!leaving) {
    requirePlanner(p);
    requireFresh(fresh);
    if (newcomers.length && !opts.checked) {
      throw new AppError(409, "check_first", "Before removing them, one question.");
    }
  }
  const rows = await pg()`
    update afterword.members set removed_at = now(), invite_hash = null
    where id = ${memberId} and plan_id = ${p.plan.id} and removed_at is null and role <> 'planner'`;
  if (!rows.count) throw new AppError(404, "not_found", "They're already out of the circle.");
  // Letters addressed to them stop being theirs.
  await pg()`
    update afterword.items
    set sharing = jsonb_set(sharing, '{people}', coalesce((
      select jsonb_agg(x) from jsonb_array_elements(sharing->'people') x where x <> to_jsonb(${memberId}::text)
    ), '[]'::jsonb))
    where plan_id = ${p.plan.id} and sharing->'people' ? ${memberId}`;
  await logEvent(p.actor, {
    planId: p.plan.id,
    action: leaving ? "circle.left" : "circle.removed",
    target: memberId,
    detail: newcomers.length ? { checked: true } : {},
  });
  await touchPlan(p.plan.id);
  if (newcomers.length) await afterIsolation(p, memberId, newcomers);
}

async function afterIsolation(p: OpenPlan, removedId: string, newcomers: string[]) {
  await pg()`update afterword.members set settle_days = 14 where id = any(${newcomers})`;
  const owner = firstName(p.name);
  const longest = await pg()<{ id: string; email: string }[]>`
    select id, email from afterword.members
    where plan_id = ${p.plan.id} and role = 'trusted' and removed_at is null and id <> ${removedId}
      and accepted_at is not null and created_at <= now() - make_interval(days => ${NEW_DAYS})`;
  for (const t of longest) {
    await sendQuietly(
      letter({
        to: t.email,
        subject: `${owner} changed who is in their circle`,
        heading: `${owner} changed who is in their circle`,
        body: [
          `${owner} has changed who is in their circle on Afterword. Nothing is needed from you, and nothing in the plan was shared with anyone because of it.`,
          `If you haven't talked with ${owner} lately, now may be a good time.`,
        ],
        action: { label: `Open ${owner}'s plan`, url: `${env().PUBLIC_ORIGIN}/plan/${p.plan.id}` },
        key: `isolation:${removedId}:${t.id}`,
      }),
    );
  }
}

/** The planner changes someone's role or executor mark. */
export async function changeMember(
  p: OpenPlan,
  fresh: boolean,
  memberId: string,
  input: { role?: "helper" | "trusted"; executor?: boolean; relationship?: string },
): Promise<void> {
  requirePlanner(p);
  requireNotReleased(p);
  requireFresh(fresh);
  const [m] = await pg()<MemberRow[]>`
    select * from afterword.members where id = ${memberId} and plan_id = ${p.plan.id}
      and removed_at is null and role <> 'planner'`;
  if (!m) throw new AppError(404, "not_found", "No such person in your circle.");
  const role = input.role ?? m.role;
  const executor = input.executor ?? m.executor;
  // A new role gives something (a helper sees more now, a trusted contact confirms releases); so
  // does naming an executor. Each waits while a pause holds; stepping down never does.
  if (role !== m.role || (executor && !m.executor)) requireNotPaused(p);
  const relationship =
    input.relationship === undefined
      ? m.relationship_sealed
      : input.relationship.trim()
        ? seal(p.key, input.relationship.trim().slice(0, 120), memberRelAad(m))
        : null;
  await pg()`update afterword.members set role = ${role}, executor = ${executor},
             relationship_sealed = ${relationship} where id = ${memberId}`;
  await logEvent(p.actor, {
    planId: p.plan.id,
    action: "circle.changed",
    target: memberId,
    detail: { role, executor },
  });
  await touchPlan(p.plan.id);
}

/** Tells everyone in the circle (but the newcomer) that a helper has joined. */
async function announceHelper(
  planId: string,
  planName: string,
  newcomerId: string,
  newcomer: string,
) {
  const rows = await pg()<{ email: string; id: string }[]>`
    select m.email, m.id from afterword.members m
    where m.plan_id = ${planId} and m.removed_at is null and m.accepted_at is not null
      and m.id <> ${newcomerId}`;
  for (const r of rows) {
    await sendQuietly(
      letter({
        to: r.email,
        subject: `${newcomer} is now helping with ${planTitle(planName)}`,
        heading: `${newcomer} is now a helper on ${planTitle(planName)}`,
        body: [
          `${newcomer} accepted an invitation to help with ${planTitle(planName)} on Afterword, and can now see and add to it.`,
          `If that's a surprise, check with ${firstName(planName)}.`,
        ],
        action: { label: "Open Afterword", url: `${env().PUBLIC_ORIGIN}/plan/${planId}` },
        key: `joined:${newcomerId}:${r.id}`,
      }),
    );
  }
}

// ---------------------------------------------------------------------------------------------
// Accepting an invitation (the invited person, not yet in the plan).

export interface Invitation {
  memberId: string;
  planId: string;
  planName: string;
  role: MemberRow["role"];
  executor: boolean;
  email: string;
  inviter: string;
  expired: boolean;
}

/** What an invitation link is, without opening anything. */
export async function readInvitation(token: string): Promise<Invitation | null> {
  if (!/^[A-Za-z0-9_-]{43}$/.test(token)) return null;
  const [m] = await pg()<(MemberRow & { data_key: string; plan_name: string })[]>`
    select m.*, p.data_key, p.name_sealed as plan_name
    from afterword.members m join afterword.plans p on p.id = m.plan_id
    where m.invite_hash = ${sha256(token)} and m.removed_at is null and m.approved_at is not null`;
  if (!m) return null;
  const { openPlanKey, unseal } = await import("../crypto");
  const key = openPlanKey(m.plan_id, m.data_key);
  const planName = unseal(key, m.plan_name, `plan:${m.plan_id}:name`);
  let inviter = firstName(planName);
  if (m.invited_by) {
    const [inv] = await pg()<{ name: string | null; email: string }[]>`
      select name, email from afterword.users where id = ${m.invited_by}`;
    if (inv) inviter = inv.name?.trim() || inv.email;
  }
  return {
    memberId: m.id,
    planId: m.plan_id,
    planName,
    role: m.role,
    executor: m.executor,
    email: m.email,
    inviter,
    expired: !!m.invite_expires_at && m.invite_expires_at <= new Date(),
  };
}

export async function acceptInvitation(
  token: string,
  user: { id: string; email: string; name: string | null },
): Promise<string> {
  const inv = await readInvitation(token);
  if (!inv) throw new AppError(404, "not_found", "This invitation has been used, or taken back.");
  if (inv.expired) {
    throw new AppError(410, "expired", "This invitation has run out. Ask for a new one.");
  }
  if (inv.email !== user.email) {
    throw new AppError(
      403,
      "other_address",
      `This invitation was sent to ${inv.email}. Sign in with that address to accept it.`,
    );
  }
  await requireJoinable(inv.planId);
  if (inv.role === "planner") {
    await takeOver(inv.planId, inv.memberId, user);
    return inv.planId;
  }
  const rows = await pg()`
    update afterword.members set user_id = ${user.id}, accepted_at = now(), invite_hash = null
    where id = ${inv.memberId} and accepted_at is null and removed_at is null`;
  if (!rows.count) throw new AppError(409, "used", "This invitation was already accepted.");
  await logEvent(
    { id: `user:${user.id}`, label: user.name?.trim() || user.email, via: "site", userId: user.id },
    {
      planId: inv.planId,
      action: "circle.joined",
      target: inv.memberId,
      detail: { role: inv.role },
    },
  );
  await touchPlan(inv.planId);
  if (inv.role === "helper") {
    await announceHelper(inv.planId, inv.planName, inv.memberId, user.name?.trim() || user.email);
  }
  return inv.planId;
}

/**
 * Accepting an invitation from "Your plans", without the emailed link: the person is signed in
 * with the very address it was sent to, which is what the link proves.
 */
export async function acceptWaiting(
  memberId: string,
  user: { id: string; email: string; name: string | null },
): Promise<string> {
  const [m] = await pg()<{ invite_hash: string | null; email: string }[]>`
    select invite_hash, email from afterword.members
    where id = ${memberId} and user_id = ${user.id} and accepted_at is null and removed_at is null
      and approved_at is not null and invite_hash is not null
      and (invite_expires_at is null or invite_expires_at > now())`;
  if (!m || m.email !== user.email) {
    throw new AppError(404, "not_found", "That invitation isn't waiting any more.");
  }
  const [where] = await pg()<{ plan_id: string; role: MemberRow["role"] }[]>`
    select plan_id, role from afterword.members where id = ${memberId}`;
  await requireJoinable(where!.plan_id);
  if (where!.role === "planner") {
    await takeOver(where!.plan_id, memberId, user);
    return where!.plan_id;
  }
  const rows = await pg()`
    update afterword.members set accepted_at = now(), invite_hash = null
    where id = ${memberId} and accepted_at is null`;
  if (!rows.count) throw new AppError(409, "used", "This invitation was already accepted.");
  const [row] = await pg()<{ plan_id: string; role: MemberRow["role"] }[]>`
    select plan_id, role from afterword.members where id = ${memberId}`;
  await logEvent(
    { id: `user:${user.id}`, label: user.name?.trim() || user.email, via: "site", userId: user.id },
    {
      planId: row!.plan_id,
      action: "circle.joined",
      target: memberId,
      detail: { role: row!.role },
    },
  );
  await touchPlan(row!.plan_id);
  if (row!.role === "helper") {
    const inv = await pg()<{ data_key: string; name_sealed: string }[]>`
      select data_key, name_sealed from afterword.plans where id = ${row!.plan_id}`;
    const { openPlanKey, unseal } = await import("../crypto");
    const key = openPlanKey(row!.plan_id, inv[0]!.data_key);
    const planName = unseal(key, inv[0]!.name_sealed, `plan:${row!.plan_id}:name`);
    await announceHelper(row!.plan_id, planName, memberId, user.name?.trim() || user.email);
  }
  return row!.plan_id;
}

/** Joining waits while a pause holds. The invitee is told only when to try again. */
async function requireJoinable(planId: string): Promise<void> {
  const [r] = await pg()<{ paused_until: Date | null }[]>`
    select paused_until from afterword.plans where id = ${planId}`;
  if (r?.paused_until && r.paused_until > new Date()) {
    throw new AppError(
      409,
      "paused",
      `This invitation can't be accepted until ${dateWords(r.paused_until)}. Please try again then.`,
    );
  }
}

/** Who a person in the event log is, by name: "user:<id>" to the member's name in this plan. */
export async function actorNames(p: OpenPlan): Promise<Map<string, string>> {
  const rows = await pg()<MemberRow[]>`
    select * from afterword.members where plan_id = ${p.plan.id} and user_id is not null`;
  const out = new Map<string, string>();
  for (const m of rows)
    out.set(`user:${m.user_id}`, m.id === p.member.id ? "you" : memberName(p.key, m));
  // An assistant acts for one person: "Claude, for Sarah", or just "Claude" when it's yours.
  const grants = await pg()<{ id: string; label: string; user_id: string }[]>`
    select id, label, user_id from afterword.oauth_grants
    where user_id = any(${rows.map((m) => m.user_id!)})`;
  for (const g of grants) {
    const whose = out.get(`user:${g.user_id}`);
    out.set(`grant:${g.id}`, whose === "you" || !whose ? g.label : `${g.label}, for ${whose}`);
  }
  return out;
}
