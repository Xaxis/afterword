/**
 * Opening a plan: the one place that decides whether a person may enter a plan and as what.
 * Every plan route, page, action and connector tool goes through `openPlan`; nothing reads a
 * plan's rows by id without it. A member who hasn't accepted their invitation, has been removed,
 * or is a helper still waiting for the planner's yes, gets nothing.
 */
import { isStateCode, type StateCode } from "@afterword/core";
import {
  type ReleaseState,
  type Role,
  SETTLING_DAYS,
  type Viewer as SharingViewer,
} from "@afterword/core/sharing";
import { newId, newPlanKey, openPlanKey, seal, unseal } from "../crypto";
import { pg } from "../db";
import { type Actor, logEvent } from "../events";
import { AppError } from "../http";
import { signOfLife } from "./life";

export interface PlanRow {
  id: string;
  planner_user_id: string | null;
  name_sealed: string;
  data_key: string;
  release_state: ReleaseState;
  released_at: Date | null;
  wait_days: number;
  planner_seen_at: Date | null;
  home_state: string | null;
  /** "Your plan, six months on": every 3, 6 or 12 months, or never (null). */
  nudge_months: number | null;
  /** "Check on me" after 3, 6 or 12 months of silence; off (null) unless chosen. */
  check_on_months: number | null;
  /** Until then, changes that widen access wait: a trusted contact is worried (safeguards.ts). */
  paused_until: Date | null;
  created_at: Date;
  updated_at: Date;
  revision: number;
}

export interface MemberRow {
  id: string;
  plan_id: string;
  user_id: string | null;
  email: string;
  name_sealed: string;
  relationship_sealed: string | null;
  role: Role;
  executor: boolean;
  invited_by: string | null;
  invite_hash: string | null;
  invite_expires_at: Date | null;
  invite_sent_at: Date | null;
  accepted_at: Date | null;
  removed_at: Date | null;
  approved_at: Date | null;
  created_at: Date;
  /** How long a new helper waits for money and property: 7 days, or 14 after an isolation check. */
  settle_days: number;
}

/** A plan opened for one person: its key, their place in it, and what they may do. */
export interface OpenPlan {
  plan: PlanRow;
  key: Buffer;
  /** The planner's own name, as they gave it. */
  name: string;
  member: MemberRow;
  role: Role;
  viewer: SharingViewer;
  state: ReleaseState;
  isPlanner: boolean;
  actor: Actor;
  /** What the planner's arrival just stopped: a waiting report of their death. */
  stopped: "report" | null;
  /** A helper in their first week: when it ends (money and property shows from then). */
  settlingUntil: Date | null;
  /**
   * Started by someone else (a son or daughter) and not yet taken over by the person it's about:
   * its helpers build it, nothing in it can be passed on, and who sees and receives what waits
   * for its planner.
   */
  settingUp: boolean;
  /**
   * Who counts as this person when an entry says who added it: on the site and through each of
   * their connected assistants. Set only while a new helper's first week holds entries back, so an
   * entry they added through Claude stays theirs on the site, and the other way round.
   */
  selfIds?: string[];
}

export const memberNameAad = (m: { id: string }) => `member:${m.id}:name`;
export const memberRelAad = (m: { id: string }) => `member:${m.id}:relationship`;
export const planNameAad = (id: string) => `plan:${id}:name`;

export function memberName(key: Buffer, m: MemberRow): string {
  return unseal(key, m.name_sealed, memberNameAad(m));
}

export function memberRelationship(key: Buffer, m: MemberRow): string | null {
  return m.relationship_sealed ? unseal(key, m.relationship_sealed, memberRelAad(m)) : null;
}

/** "Margaret" from "Margaret Ann Neeley"; the name as it is if it's one word. */
export function firstName(full: string): string {
  return full.trim().split(/\s+/)[0] ?? full;
}

/** "Margaret's plan", "James' plan". */
export function planTitle(name: string): string {
  const first = firstName(name);
  return /s$/i.test(first) ? `${first}' plan` : `${first}'s plan`;
}

/** Whether a membership lets its person in now. */
function live(m: MemberRow): boolean {
  return !m.removed_at && !!m.accepted_at && !!m.approved_at;
}

export async function openPlan(actor: Actor, userId: string, planId: string): Promise<OpenPlan> {
  if (!/^p_[0-9A-Za-z]{14}$/.test(planId)) throw new AppError(404, "not_found", "No such plan.");
  const [plan] = await pg()<PlanRow[]>`select * from afterword.plans where id = ${planId}`;
  const [member] = plan
    ? await pg()<MemberRow[]>`
        select * from afterword.members
        where plan_id = ${planId} and user_id = ${userId} and removed_at is null
        order by created_at desc limit 1`
    : [];
  if (!plan || !member || !live(member)) {
    throw new AppError(404, "not_found", "That plan isn't one you can open.");
  }
  const key = openPlanKey(plan.id, plan.data_key);
  const isPlanner = member.role === "planner";
  const name = unseal(key, plan.name_sealed, planNameAad(plan.id));
  let stopped: "report" | null = null;
  // The planner being here is what "they're still with us" looks like to the release rules. Only
  // their own visit counts: an assistant answering whoever holds their Claude or ChatGPT account
  // must never stop a release.
  if (isPlanner && actor.via === "site") {
    await pg()`update afterword.plans set planner_seen_at = now() where id = ${plan.id}
               and (planner_seen_at is null or planner_seen_at < now() - interval '10 minutes')`;
    if (plan.release_state !== "death") stopped = (await signOfLife(actor, plan, name)).stopped;
  }
  // A new helper waits a week before seeing money and property (research 03, section 5.4), counted
  // from when they said yes: an invitation is always approved before it can be accepted.
  const settlingUntil =
    member.role === "helper" && member.accepted_at
      ? new Date(
          member.accepted_at.getTime() +
            Math.max(member.settle_days ?? SETTLING_DAYS, SETTLING_DAYS) * 86_400_000,
        )
      : null;
  const settingUp = !plan.planner_user_id && plan.release_state === "none";
  // While a plan is being set up, everything in it was written by its helpers: there's nothing of
  // the planner's to hold back yet. And a helper who set it up for the planner, before they took it
  // over, isn't new to it.
  let settling = !settingUp && !!settlingUntil && settlingUntil.getTime() > Date.now();
  if (settling) {
    const [seat] = await pg()<{ accepted_at: Date | null; invited_by: string | null }[]>`
      select accepted_at, invited_by from afterword.members
      where plan_id = ${plan.id} and role = 'planner' and removed_at is null limit 1`;
    if (seat?.invited_by && seat.accepted_at && member.accepted_at! <= seat.accepted_at) {
      settling = false;
    }
  }
  const selfIds = settling
    ? [
        `user:${userId}`,
        ...(
          await pg()<{ id: string }[]>`
            select id from afterword.oauth_grants where user_id = ${userId}`
        ).map((g) => `grant:${g.id}`),
      ]
    : undefined;
  return {
    plan,
    key,
    name,
    member,
    selfIds,
    role: member.role,
    viewer: { memberId: member.id, role: member.role, executor: member.executor, settling },
    settlingUntil: settling ? settlingUntil : null,
    state: plan.release_state,
    isPlanner,
    actor,
    stopped,
    settingUp,
  };
}

/** The plans a person can open, newest first, their own first. */
export async function listPlans(userId: string): Promise<
  {
    id: string;
    title: string;
    name: string;
    role: Role;
    state: ReleaseState;
    executor: boolean;
    /** How often the planner hears about it (touch.ts); only meaningful to the planner. */
    nudgeMonths: number | null;
    /** Being set up for someone who hasn't taken it over yet. */
    settingUp: boolean;
  }[]
> {
  const rows = await pg()<(PlanRow & { role: Role; executor: boolean })[]>`
    select p.*, m.role, m.executor
    from afterword.members m join afterword.plans p on p.id = m.plan_id
    where m.user_id = ${userId} and m.removed_at is null and m.accepted_at is not null
      and m.approved_at is not null
    order by (m.role = 'planner') desc, p.created_at desc`;
  return rows.map((r) => {
    const key = openPlanKey(r.id, r.data_key);
    const name = unseal(key, r.name_sealed, planNameAad(r.id));
    return {
      id: r.id,
      title: planTitle(name),
      name,
      role: r.role,
      state: r.release_state,
      executor: r.executor,
      nudgeMonths: r.nudge_months,
      settingUp: !r.planner_user_id && r.release_state === "none",
    };
  });
}

/** Invitations waiting for this person to say yes. */
export async function waitingInvitations(userId: string) {
  const rows = await pg()<(MemberRow & { data_key: string; plan_name: string })[]>`
    select m.*, p.data_key, p.name_sealed as plan_name
    from afterword.members m join afterword.plans p on p.id = m.plan_id
    where m.user_id = ${userId} and m.removed_at is null and m.accepted_at is null
      and m.approved_at is not null and m.invite_hash is not null
      and (m.invite_expires_at is null or m.invite_expires_at > now())`;
  return rows.map((r) => {
    const key = openPlanKey(r.plan_id, r.data_key);
    const name = unseal(key, r.plan_name, planNameAad(r.plan_id));
    return { memberId: r.id, planId: r.plan_id, title: planTitle(name), name, role: r.role };
  });
}

/**
 * Starts a plan for a person, who is its planner. `name` is what they're called; it names the
 * plan ("Margaret's plan") and is sealed like everything else in it.
 */
export async function createPlan(
  actor: Actor,
  user: { id: string; email: string },
  input: { name: string; homeState?: string | null },
): Promise<string> {
  const id = newId("p");
  const { key, wrapped } = newPlanKey(id);
  const memberId = newId("m");
  const name = input.name.trim().slice(0, 120);
  await pg().begin(async (tx) => {
    await tx`
      insert into afterword.plans (id, planner_user_id, name_sealed, data_key, home_state, planner_seen_at)
      values (${id}, ${user.id}, ${seal(key, name, planNameAad(id))}, ${wrapped},
              ${input.homeState ?? null}, now())`;
    await tx`
      insert into afterword.members (id, plan_id, user_id, email, name_sealed, role, accepted_at, approved_at)
      values (${memberId}, ${id}, ${user.id}, ${user.email},
              ${seal(key, name, memberNameAad({ id: memberId }))}, 'planner', now(), now())`;
    await logEvent(actor, { planId: id, action: "plan.started", target: id }, tx);
  });
  return id;
}

/**
 * Starts a plan for someone else, the person it's about: a son or daughter setting one up for a
 * parent. The plan is theirs from the start, in their name, with a planner's seat waiting for them;
 * the person starting it is its first helper. Nothing is emailed yet: `inviteToTakeOver` does that
 * when the helper is ready.
 */
export async function createPlanFor(
  actor: Actor,
  user: { id: string; email: string },
  input: { name: string; email: string; relationship?: string | null },
): Promise<string> {
  const name = input.name.trim().slice(0, 120);
  const email = input.email.trim().toLowerCase();
  if (email === user.email.toLowerCase()) {
    throw new AppError(
      400,
      "own_email",
      "That's your own email address. Give theirs, so the plan can be handed to them.",
    );
  }
  const id = newId("p");
  const { key, wrapped } = newPlanKey(id);
  const planner = newId("m");
  const helper = newId("m");
  const relationship = input.relationship?.trim().slice(0, 120) || null;
  const [existing] = await pg()<{ id: string }[]>`
    select id from afterword.users where email = ${email}`;
  await pg().begin(async (tx) => {
    await tx`
      insert into afterword.plans (id, planner_user_id, name_sealed, data_key)
      values (${id}, null, ${seal(key, name, planNameAad(id))}, ${wrapped})`;
    // The planner's seat: approved, waiting for them to take it over.
    await tx`
      insert into afterword.members (id, plan_id, user_id, email, name_sealed, relationship_sealed,
                                     role, invited_by, approved_at)
      values (${planner}, ${id}, ${existing?.id ?? null}, ${email},
              ${seal(key, name, memberNameAad({ id: planner }))},
              ${relationship ? seal(key, relationship, memberRelAad({ id: planner })) : null},
              'planner', ${user.id}, now())`;
    await tx`
      insert into afterword.members (id, plan_id, user_id, email, name_sealed, role, accepted_at, approved_at)
      values (${helper}, ${id}, ${user.id}, ${user.email},
              ${seal(key, actor.label, memberNameAad({ id: helper }))}, 'helper', now(), now())`;
    await logEvent(actor, { planId: id, action: "plan.started_for", target: id }, tx);
  });
  return id;
}

/** Bumps the plan's revision, so pages that are open can tell something changed. */
export async function touchPlan(planId: string, tx = pg()): Promise<void> {
  await tx`update afterword.plans set revision = revision + 1, updated_at = now() where id = ${planId}`;
}

export function requirePlanner(p: OpenPlan): void {
  if (!p.isPlanner) {
    throw new AppError(403, "planner_only", `Only ${firstName(p.name)} can change this.`);
  }
}

export function requireNotReleased(p: OpenPlan): void {
  if (p.state === "death") {
    throw new AppError(
      409,
      "kept",
      "This plan is now kept as it was. Nothing in it can be changed.",
    );
  }
}

/** The plan's state, as a known code or null (an old or hand-edited value reads as unknown). */
export function homeState(p: OpenPlan): StateCode | null {
  return isStateCode(p.plan.home_state) ? p.plan.home_state : null;
}

/**
 * Which state the planner lives in, so "Make it count" can show that state's own rules. A
 * readable column, like section and kind (docs/product/security-model.md): coarse, and needed to
 * choose rules without unsealing anything. Only the planner says it.
 */
export async function setHomeState(p: OpenPlan, state: string | null): Promise<void> {
  requirePlanner(p);
  requireNotReleased(p);
  if (state !== null && !isStateCode(state)) {
    throw new AppError(400, "bad_state", "Choose a state from the list.");
  }
  await pg()`update afterword.plans set home_state = ${state}, updated_at = now(),
             revision = revision + 1 where id = ${p.plan.id}`;
  await logEvent(p.actor, { planId: p.plan.id, action: "plan.state_set" });
}

export async function renamePlan(p: OpenPlan, name: string): Promise<void> {
  requirePlanner(p);
  const clean = name.trim().slice(0, 120);
  if (!clean) throw new AppError(400, "bad_name", "Give a name.");
  await pg()`update afterword.plans set name_sealed = ${seal(p.key, clean, planNameAad(p.plan.id))}
             where id = ${p.plan.id}`;
  await pg()`update afterword.members set name_sealed = ${seal(p.key, clean, memberNameAad(p.member))}
             where id = ${p.member.id}`;
  await logEvent(p.actor, { planId: p.plan.id, action: "plan.renamed" });
}
