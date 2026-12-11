/**
 * Passing a plan on (docs/product/security-model.md, "Passing a plan on"; the evidence is
 * docs/research/03-trust-release-security.md):
 *
 * - Anyone in the circle but the planner can tell Afterword that the planner has died, or can no
 *   longer manage their affairs. One report waits at a time.
 * - A trusted contact other than the reporter, in the circle for at least 30 days, confirms it
 *   within 14 days, or it lapses. When nobody else could, the wait is doubled instead (at least 14
 *   days), and a report of a death needs an obituary link or the funeral home's name. Not a death
 *   certificate: those often show the Social Security number, which Afterword never keeps.
 * - The planner is emailed at once with a link that stops it without signing in (the same link in
 *   every email about the report), again on days 2, 4 and 6, and when it is confirmed, after which
 *   the reminders count again from the confirmation. The planner opening their plan on the site
 *   stops a report of their death too (life.ts). A report that they can't manage stops only when
 *   they press "I'm managing": a visit from a signed-in tablet isn't an answer to that. Anyone in
 *   the circle can say it's a mistake, which stops it, and everyone is told who did.
 * - Once confirmed, the plan's wait (7 days unless the planner chose 3 to 30) runs. When it is
 *   over, each person can open what the planner chose for them. After a death the plan is kept
 *   read-only unless the living planner takes it back (takeBackPlan); an incapacity release ends
 *   when the planner presses "I'm managing" (managing), or after 90 days unless a new report
 *   renews it (from day 60).
 * - Someone whose report the planner stopped can't report again for 30 days.
 */
import { createHmac } from "node:crypto";
import { canSee, kindOf, type ReleaseState, receives, type Sharing } from "@afterword/core";
import { stopBillingAfterDeath } from "../billing";
import { newId, seal, sha256, unseal } from "../crypto";
import { pg } from "../db";
import { env } from "../env";
import { type Actor, logEvent, systemActor } from "../events";
import { AppError } from "../http";
import { letter, sendQuietly } from "../mail";
import { firstName, type MemberRow, memberName, type OpenPlan, planTitle } from "./access";
import {
  outsideByItem,
  outsideSendDate,
  outsideWaiting,
  resetOutside,
  sendOutsideLetters,
} from "./letters";
import { requireNotPaused } from "./safeguards";
import { dateWords } from "./words";

export const CONFIRM_DAYS = 14;
/** An incapacity release lasts this long unless renewed (03-trust-release-security.md, 1.7). */
export const INCAPACITY_DAYS = 90;
/** From this day of an incapacity release, a new report can renew it. */
export const RENEW_FROM_DAYS = 60;
export const WAITS = [3, 7, 14, 30] as const;
const DAY = 86_400_000;

export interface ReportRow {
  id: string;
  plan_id: string;
  kind: "death" | "incapacity";
  reported_by: string;
  note_sealed: string | null;
  evidence_sealed: string | null;
  status: "waiting" | "released" | "cancelled";
  confirmed_by: string | null;
  confirmed_at: Date | null;
  release_at: Date | null;
  confirm_by: Date | null;
  created_at: Date;
  cancelled_at: Date | null;
  cancelled_by: string | null;
  cancel_reason: "planner" | "objected" | "withdrawn" | "expired" | null;
  released_at: Date | null;
  reminders: number;
}

export interface Report {
  id: string;
  kind: "death" | "incapacity";
  reporter: { id: string; name: string };
  confirmer: { id: string; name: string } | null;
  note: string | null;
  /** From a lone reporter of a death. */
  evidence: Evidence | null;
  status: ReportRow["status"];
  createdAt: Date;
  confirmBy: Date | null;
  releaseAt: Date | null;
  cancelReason: ReportRow["cancel_reason"];
  cancelledAt: Date | null;
}

export interface Evidence {
  obituary?: string;
  funeralHome?: string;
}

const noteAad = (id: string) => `report:${id}:note`;
const evidenceAad = (id: string) => `report:${id}:evidence`;

/** An obituary link must be a web address; anything else is refused, never guessed at. */
function obituaryUrl(raw: string): string | undefined {
  const t = raw.trim();
  if (!t) return undefined;
  try {
    const u = new URL(t);
    if ((u.protocol === "https:" || u.protocol === "http:") && t.length <= 500) return u.toString();
  } catch {}
  throw new AppError(
    400,
    "bad_link",
    "The obituary link should be a web address, starting with https://.",
  );
}

async function names(p: OpenPlan): Promise<Map<string, MemberRow>> {
  const rows = await pg()<
    MemberRow[]
  >`select * from afterword.members where plan_id = ${p.plan.id}`;
  return new Map(rows.map((m) => [m.id, m]));
}

function shape(p: OpenPlan, r: ReportRow, members: Map<string, MemberRow>): Report {
  const who = (id: string | null) => {
    const m = id ? members.get(id) : undefined;
    return m ? { id: m.id, name: m.id === p.member.id ? "you" : memberName(p.key, m) } : null;
  };
  return {
    id: r.id,
    kind: r.kind,
    reporter: who(r.reported_by) ?? { id: r.reported_by, name: "someone" },
    confirmer: who(r.confirmed_by),
    note: r.note_sealed ? unseal(p.key, r.note_sealed, noteAad(r.id)) : null,
    evidence: r.evidence_sealed
      ? (JSON.parse(unseal(p.key, r.evidence_sealed, evidenceAad(r.id))) as Evidence)
      : null,
    status: r.status,
    createdAt: r.created_at,
    confirmBy: r.confirm_by,
    releaseAt: r.release_at,
    cancelReason: r.cancel_reason,
    cancelledAt: r.cancelled_at,
  };
}

/** When a confirmed report opens the plan: the planner's wait from now, as a date to say. */
function opensOn(p: OpenPlan): Date {
  return new Date(Date.now() + p.plan.wait_days * DAY);
}

export async function waitingReport(p: OpenPlan): Promise<Report | null> {
  const [r] = await pg()<ReportRow[]>`
    select * from afterword.reports where plan_id = ${p.plan.id} and status = 'waiting'`;
  return r ? shape(p, r, await names(p)) : null;
}

/** The last report to end, within the last two weeks: so the circle sees what happened. */
export async function lastEnded(p: OpenPlan): Promise<Report | null> {
  const [r] = await pg()<ReportRow[]>`
    select * from afterword.reports where plan_id = ${p.plan.id} and status = 'cancelled'
      and cancelled_at > now() - interval '14 days'
    order by cancelled_at desc limit 1`;
  return r ? shape(p, r, await names(p)) : null;
}

/** The others in the circle who could confirm a report from this member. */
/**
 * Who may confirm a report: a trusted contact, in the circle for at least 30 days, so a person
 * invited yesterday can't confirm a false one (docs/research/03-trust-release-security.md, sections
 * 1.6 and 5). Helpers and everyone else are still told, and can still say it's a mistake.
 */
export const CONFIRMER_DAYS = 30;

async function mayConfirm(planId: string, except: string): Promise<{ id: string }[]> {
  return pg()<{ id: string }[]>`
    select id from afterword.members
    where plan_id = ${planId} and role = 'trusted' and removed_at is null and approved_at is not null
      and accepted_at <= now() - make_interval(days => ${CONFIRMER_DAYS}) and id <> ${except}`;
}

/** Whether nobody but this person could confirm a report now. */
export async function noOtherConfirmer(p: OpenPlan): Promise<boolean> {
  return (await mayConfirm(p.plan.id, p.member.id)).length === 0;
}

/** When an incapacity release ends unless renewed, and when renewing opens. */
export function incapacityDates(p: OpenPlan): { ends: Date; renewFrom: Date } | null {
  if (p.state !== "incapacity" || !p.plan.released_at) return null;
  const at = p.plan.released_at.getTime();
  return {
    ends: new Date(at + INCAPACITY_DAYS * DAY),
    renewFrom: new Date(at + RENEW_FROM_DAYS * DAY),
  };
}

/** Whether this person has been in the circle long enough to confirm a report. */
export function canConfirm(p: OpenPlan): boolean {
  return (
    p.role === "trusted" &&
    !!p.member.accepted_at &&
    p.member.accepted_at.getTime() <= Date.now() - CONFIRMER_DAYS * DAY
  );
}

async function confirmers(
  planId: string,
  except: string,
): Promise<{ id: string; email: string }[]> {
  return pg()<{ id: string; email: string }[]>`
    select id, email from afterword.members
    where plan_id = ${planId} and role <> 'planner' and removed_at is null
      and accepted_at is not null and approved_at is not null and id <> ${except}`;
}

async function plannerEmail(planId: string): Promise<string | null> {
  const [r] = await pg()<{ email: string }[]>`
    select u.email from afterword.plans p join afterword.users u on u.id = p.planner_user_id
    where p.id = ${planId}`;
  return r?.email ?? null;
}

/**
 * The planner's "I'm here" link for a report: the same in every email about it, made from the
 * report's id with a server secret, so a press on the first email works as well as on the last.
 * Only its hash is stored (cancel_hash).
 */
export function hereToken(reportId: string): string {
  return createHmac("sha256", env().CODE_SECRET).update(`here:${reportId}`).digest("base64url");
}

function plannerLetter(
  p: OpenPlan,
  kind: "death" | "incapacity",
  reporter: string,
  token: string,
  again: boolean,
  /** When it opens, once that's set: confirmed by someone, or a report nobody else could confirm. */
  confirmed?: { by?: string; opens: Date },
) {
  const planner = firstName(p.name);
  const stopToo =
    kind === "death"
      ? "Signing in to Afterword stops it too."
      : "You can also stop it from your plan on Afterword.";
  return letter({
    to: "",
    subject: confirmed
      ? `Are you all right? Your plan opens to your circle on ${dateWords(confirmed.opens)} unless you stop it`
      : again
        ? "Reminder: are you all right?"
        : "Are you all right? Someone has contacted Afterword about you",
    heading: `${planner}, are you all right?`,
    body: [
      kind === "death"
        ? `${reporter} told Afterword that you have died. ${planner}, if you're reading this, it's a mistake, and you can stop it with one click.`
        : `${reporter} told Afterword that you can no longer manage your own affairs. If that's not so, you can stop it with one click.`,
      confirmed
        ? `${confirmed.by ? `${confirmed.by} has confirmed it. ` : ""}Unless you stop it, on ${dateWords(confirmed.opens)} each person you chose can open what you chose for them. ${stopToo}`
        : `If one of your trusted contacts confirms it, each person you chose can open what you chose for them ${p.plan.wait_days} days later. ${stopToo}`,
      `If you're reading this email for ${planner}, you don't need to do anything.`,
    ],
    action: { label: "I'm here: stop this", url: `${env().PUBLIC_ORIGIN}/here/${token}` },
    footnote:
      "This link only stops the report. It doesn't sign you in or show your plan to anyone.",
    key: `planner-alert:${sha256(token).slice(0, 16)}:${confirmed?.by && !again ? "confirmed" : again ? Date.now() : 0}`,
  });
}

/** Someone in the circle tells Afterword. */
export async function makeReport(
  p: OpenPlan,
  input: { kind: string; note?: string; obituary?: string; funeralHome?: string },
): Promise<Report> {
  if (p.isPlanner)
    throw new AppError(400, "planner", "This is for the people around a plan, not its planner.");
  if (p.settingUp) {
    throw new AppError(
      409,
      "not_taken_over",
      `${firstName(p.name)} hasn't taken this plan over yet, so nothing in it can be passed on.`,
    );
  }
  const kind = input.kind === "death" || input.kind === "incapacity" ? input.kind : null;
  if (!kind) throw new AppError(400, "bad_kind", "Choose what has happened.");
  if (p.state === "death") throw new AppError(409, "kept", "This plan has already been passed on.");
  const open = incapacityDates(p);
  if (open && kind === "incapacity" && open.renewFrom.getTime() > Date.now()) {
    throw new AppError(
      409,
      "already",
      `This plan is already open to the people who look after things, until ${dateWords(open.ends)}. From ${dateWords(open.renewFrom)}, you can tell Afterword again to keep it open.`,
    );
  }
  const [recent] = await pg()<{ id: string }[]>`
    select id from afterword.reports
    where plan_id = ${p.plan.id} and reported_by = ${p.member.id} and cancel_reason = 'planner'
      and cancelled_at > now() - interval '30 days'`;
  if (recent) {
    throw new AppError(
      429,
      "too_soon",
      `${firstName(p.name)} stopped your last report, so you can't make another for 30 days. If you're worried, please contact them, or someone close to them.`,
    );
  }
  const others = await confirmers(p.plan.id, p.member.id);
  // Only someone who could confirm it counts: when nobody can, the wait is doubled instead.
  const sole = await noOtherConfirmer(p);
  const able = new Set((await mayConfirm(p.plan.id, p.member.id)).map((m) => m.id));
  const evidence: Evidence = {};
  const obituary = obituaryUrl(input.obituary ?? "");
  if (obituary) evidence.obituary = obituary;
  const funeralHome = input.funeralHome?.trim().slice(0, 200);
  if (funeralHome) evidence.funeralHome = funeralHome;
  if (sole && kind === "death" && !evidence.obituary && !evidence.funeralHome) {
    throw new AppError(
      400,
      "evidence",
      "Nobody else can confirm this yet, so add a link to the obituary, or the name of the funeral home.",
    );
  }
  const id = newId("r");
  const token = hereToken(id);
  const note = input.note?.trim().slice(0, 2000) || null;
  const now = Date.now();
  const releaseAt = sole
    ? new Date(now + Math.max(CONFIRM_DAYS, p.plan.wait_days * 2) * DAY)
    : null;
  try {
    await pg().begin(async (tx) => {
      await tx`
        insert into afterword.reports
          (id, plan_id, kind, reported_by, note_sealed, evidence_sealed, confirm_by, release_at, cancel_hash)
        values (${id}, ${p.plan.id}, ${kind}, ${p.member.id}, ${note ? seal(p.key, note, noteAad(id)) : null},
                ${Object.keys(evidence).length ? seal(p.key, JSON.stringify(evidence), evidenceAad(id)) : null},
                ${sole ? null : new Date(now + CONFIRM_DAYS * DAY)}, ${releaseAt}, ${sha256(token)})`;
      await logEvent(
        p.actor,
        {
          planId: p.plan.id,
          action: "release.reported",
          target: id,
          detail: { kind, sole, renewal: !!open },
        },
        tx,
      );
    });
  } catch (e) {
    if ((e as { code?: string }).code === "23505") {
      throw new AppError(
        409,
        "waiting",
        "Someone has already told Afterword. You can confirm it, or say it's a mistake.",
      );
    }
    throw e;
  }
  const reporter = memberName(p.key, p.member);
  const planner = firstName(p.name);
  const to = await plannerEmail(p.plan.id);
  if (to) {
    await sendQuietly({
      ...plannerLetter(
        p,
        kind,
        reporter,
        token,
        false,
        releaseAt ? { opens: releaseAt } : undefined,
      ),
      to,
    });
  }
  const what = kind === "death" ? "has died" : "can no longer manage their own affairs";
  for (const o of others) {
    await sendQuietly(
      letter({
        to: o.email,
        subject: `${reporter} has told Afterword that ${planner} ${what}`,
        heading: `${reporter} has told Afterword that ${planner} ${what}`,
        body: [
          able.has(o.id)
            ? `Before anyone can open what ${planner} chose for them, one of ${planner}'s trusted contacts needs to confirm it. You can: open Afterword to confirm it, or to say it isn't true, and it stops.`
            : `Before anyone can open what ${planner} chose for them, one of ${planner}'s trusted contacts needs to confirm it. If it isn't true, you can say so in Afterword, and it stops.`,
          kind === "death"
            ? `In case this is a mistake, we have emailed ${planner} too. If ${planner} signs in, it stops at once.`
            : `We have emailed ${planner} too. If ${planner} tells us they're managing, it stops.`,
        ],
        action: {
          label: able.has(o.id) ? "Confirm, or say it's a mistake" : "Open Afterword",
          url: `${env().PUBLIC_ORIGIN}/plan/${p.plan.id}/report`,
        },
        key: `reported:${id}:${o.id}`,
      }),
    );
  }
  return (await waitingReport(p))!;
}

export async function confirmReport(p: OpenPlan, reportId: string): Promise<void> {
  const [r] = await pg()<ReportRow[]>`
    select * from afterword.reports where id = ${reportId} and plan_id = ${p.plan.id} and status = 'waiting'`;
  if (!r) throw new AppError(404, "not_found", "That report has ended.");
  if (p.isPlanner || r.reported_by === p.member.id) {
    throw new AppError(403, "not_you", "Someone else in the circle needs to confirm this.");
  }
  if (r.confirmed_at) throw new AppError(409, "confirmed", "This has already been confirmed.");
  if (p.role !== "trusted") {
    throw new AppError(
      403,
      "not_trusted",
      `Only ${firstName(p.name)}'s trusted contacts can confirm this. You can still say it's a mistake.`,
    );
  }
  if (!canConfirm(p)) {
    throw new AppError(
      403,
      "too_new",
      `Only someone who has been in the circle for at least ${CONFIRMER_DAYS} days can confirm this. You can still say it's a mistake.`,
    );
  }
  const releaseAt = new Date(Date.now() + p.plan.wait_days * DAY);
  const rows = await pg()`
    update afterword.reports set confirmed_by = ${p.member.id}, confirmed_at = now(), release_at = ${releaseAt},
      reminders = 0
    where id = ${reportId} and status = 'waiting' and confirmed_at is null`;
  if (!rows.count) throw new AppError(409, "confirmed", "This has already been confirmed.");
  await logEvent(p.actor, { planId: p.plan.id, action: "release.confirmed", target: reportId });
  const who = memberName(p.key, p.member);
  const planner = firstName(p.name);
  // The planner hears it first: the wait that ends in passing their plan on has started.
  const plannerTo = await plannerEmail(p.plan.id);
  const [rep] = await pg()<
    MemberRow[]
  >`select * from afterword.members where id = ${r.reported_by}`;
  if (plannerTo && rep) {
    await sendQuietly({
      ...plannerLetter(p, r.kind, memberName(p.key, rep), hereToken(reportId), false, {
        by: who,
        opens: opensOn(p),
      }),
      to: plannerTo,
    });
  }
  const all = await confirmers(p.plan.id, p.member.id);
  for (const o of all) {
    await sendQuietly(
      letter({
        to: o.email,
        subject: `${who} has confirmed it`,
        heading: `${who} has confirmed it`,
        body: [
          r.kind === "death"
            ? `On ${dateWords(opensOn(p))}, each person can open what ${planner} chose for them, unless ${planner} signs in or someone in the circle says it's a mistake.`
            : `On ${dateWords(opensOn(p))}, each person can open what ${planner} chose for them, unless ${planner} tells us they're managing or someone in the circle says it's a mistake.`,
          "We'll email you then.",
        ],
        action: { label: "Open Afterword", url: `${env().PUBLIC_ORIGIN}/plan/${p.plan.id}/report` },
        key: `confirmed:${reportId}:${o.id}`,
      }),
    );
  }
}

/** "This is a mistake" from anyone in the circle, or the reporter taking it back. */
export async function stopReport(p: OpenPlan, reportId: string, why?: string): Promise<void> {
  if (p.isPlanner) throw new AppError(400, "planner", "Opening your plan already stopped it.");
  const [r] = await pg()<ReportRow[]>`
    select * from afterword.reports where id = ${reportId} and plan_id = ${p.plan.id} and status = 'waiting'`;
  if (!r) throw new AppError(404, "not_found", "That report has already ended.");
  const reason = r.reported_by === p.member.id ? "withdrawn" : "objected";
  await pg()`
    update afterword.reports set status = 'cancelled', cancelled_at = now(), cancelled_by = ${p.actor.id},
      cancel_reason = ${reason}, cancel_hash = null
    where id = ${reportId} and status = 'waiting'`;
  await logEvent(p.actor, {
    planId: p.plan.id,
    action: "release.stopped",
    target: reportId,
    detail: { reason },
  });
  const who = memberName(p.key, p.member);
  const planner = firstName(p.name);
  const said = why?.trim().slice(0, 500);
  const everyone = await confirmers(p.plan.id, p.member.id);
  const plannerTo = await plannerEmail(p.plan.id);
  for (const o of [...everyone, ...(plannerTo ? [{ id: "planner", email: plannerTo }] : [])]) {
    await sendQuietly(
      letter({
        to: o.email,
        subject: `${who} stopped the report about ${planner}`,
        heading: `${who} stopped the report about ${planner}`,
        body: [
          reason === "withdrawn"
            ? `${who} took back what they told Afterword. Nothing has been passed on.`
            : `${who} said the report about ${planner} is a mistake, so we've stopped it. Nothing has been passed on.`,
          ...(said ? [`${who} wrote: "${said}"`] : []),
          "If it is true after all, anyone in the circle can tell Afterword again.",
        ],
        key: `stopped:${reportId}:${o.id}`,
      }),
    );
  }
}

/** What a planner's "I'm here" link is about, so its page can say so; null once it has ended. */
export async function reportByLink(token: string): Promise<{ kind: Report["kind"] } | null> {
  if (!/^[A-Za-z0-9_-]{43}$/.test(token)) return null;
  const [r] = await pg()<{ kind: Report["kind"] }[]>`
    select kind from afterword.reports where cancel_hash = ${sha256(token)} and status = 'waiting'`;
  return r ?? null;
}

/**
 * The planner's "I'm here" link from the email: stops a waiting report without signing in. Pressing
 * it is the planner's own answer, so for a report that they can't manage it counts as "I'm
 * managing", which a visit never does.
 */
export async function stopByLink(token: string): Promise<{ planName: string } | null> {
  if (!/^[A-Za-z0-9_-]{43}$/.test(token)) return null;
  const [r] = await pg()<
    (ReportRow & { data_key: string; name_sealed: string; planner_user_id: string })[]
  >`
    select r.*, p.data_key, p.name_sealed, p.planner_user_id
    from afterword.reports r join afterword.plans p on p.id = r.plan_id
    where r.cancel_hash = ${sha256(token)} and r.status = 'waiting'`;
  if (!r) return null;
  const { openPlanKey } = await import("../crypto");
  const key = openPlanKey(r.plan_id, r.data_key);
  const planName = unseal(key, r.name_sealed, `plan:${r.plan_id}:name`);
  const actor: Actor = {
    id: `user:${r.planner_user_id}`,
    label: planName,
    via: "site",
    userId: r.planner_user_id,
  };
  const { managingAgain, signOfLife } = await import("./life");
  await signOfLife(actor, { id: r.plan_id }, planName);
  if (r.kind === "incapacity") await managingAgain(actor, { id: r.plan_id }, planName);
  await pg()`update afterword.plans set planner_seen_at = now() where id = ${r.plan_id}`;
  return { planName };
}

/**
 * The planner's "I'm managing my own affairs": stops a report that they can't, or ends an
 * incapacity release. Only the planner, on Afterword's site, by pressing it: never an assistant,
 * and never just a visit.
 */
export async function managing(p: OpenPlan): Promise<"report" | "release" | null> {
  if (!p.isPlanner || p.actor.via !== "site") {
    throw new AppError(403, "planner_only", "Only the planner can do this.");
  }
  const { managingAgain } = await import("./life");
  return managingAgain(p.actor, p.plan, p.name);
}

/**
 * The planner, alive, takes back a plan that was passed on after a report of their death. It needs
 * the planner's own fresh sign-in and a press, never just a visit: someone else using their still
 * signed-in tablet after a real death mustn't undo it by opening the plan. The circle is told, and
 * the reporter can't report again for 30 days, as when the planner stops a waiting report.
 */
export async function takeBackPlan(p: OpenPlan, fresh: boolean): Promise<void> {
  if (!p.isPlanner) throw new AppError(403, "planner_only", "Only the planner can do this.");
  if (p.state !== "death") return;
  if (!fresh) {
    throw new AppError(
      403,
      "not_fresh",
      "To take your plan back, sign in again first with the code we email you.",
    );
  }
  const undone = await pg().begin(async (tx) => {
    const u = await tx`
      update afterword.plans set release_state = 'none', released_at = null
      where id = ${p.plan.id} and release_state = 'death'`;
    if (!u.count) return false;
    await tx`
      update afterword.reports set status = 'cancelled', cancelled_at = now(), cancelled_by = ${p.actor.id},
        cancel_reason = 'planner'
      where plan_id = ${p.plan.id} and status = 'released' and kind = 'death'`;
    // Letters to people outside the circle: links stop working, and nothing more goes out.
    await resetOutside(p.plan.id, tx);
    await logEvent(p.actor, { planId: p.plan.id, action: "release.undone" }, tx);
    return true;
  });
  if (!undone) return;
  const planner = firstName(p.name);
  for (const o of await confirmers(p.plan.id, p.member.id)) {
    await sendQuietly(
      letter({
        to: o.email,
        subject: `${planner} is here: the plan was passed on by mistake`,
        heading: `${planner} is here`,
        body: [
          `Afterword was told that ${planner} had died, and the plan was passed on. ${planner} has signed in and taken it back, so it's private to them again, as it was before.`,
          "If you have questions, please talk with them directly.",
        ],
        key: `undone:${p.plan.id}:${Date.now()}`,
      }),
    );
  }
}

/** The planner's choice of how long a confirmed report waits. */
export async function setWait(p: OpenPlan, fresh: boolean, days: number): Promise<void> {
  if (!p.isPlanner) throw new AppError(403, "planner_only", "Only the planner decides this.");
  if (!fresh)
    throw new AppError(
      403,
      "not_fresh",
      "To change this, sign in again first. It keeps your plan safe.",
    );
  if (!WAITS.includes(days as (typeof WAITS)[number]))
    throw new AppError(400, "bad_wait", "Choose one of the waits shown.");
  // A shorter wait passes the plan on sooner: it waits while a pause holds. A longer one never does.
  if (days < p.plan.wait_days) requireNotPaused(p);
  await pg()`update afterword.plans set wait_days = ${days} where id = ${p.plan.id}`;
  await logEvent(p.actor, { planId: p.plan.id, action: "release.wait_changed", detail: { days } });
}

export interface Received {
  /** What everyone in the circle would see. */
  everyone: PreviewItem[];
  /** What only some would see, person by person, beyond what everyone does. */
  only: { id: string; name: string; items: PreviewItem[] }[];
  /** What nobody would ever see. */
  nobody: PreviewItem[];
  /** Letters emailed to people outside the circle (after a death only), with their addresses. */
  outside: (PreviewItem & { to: string[] })[];
}
export interface PreviewItem {
  id: string;
  label: string;
}

/**
 * What each person would see once the plan is passed on, for the planner to check while it's easy
 * to change: once for what everyone gets, then what's only for one person, then what reaches nobody
 * (a letter to someone outside the circle, say).
 */
/** "Bank account: First Federal", or just "Will" when the entry is called by its kind. */
const named = (label: string, title: string) => (title === label ? label : `${label}: ${title}`);

export async function preview(
  p: OpenPlan,
): Promise<{ people: number; trusted: number; death: Received; incapacity: Received }> {
  const members = await pg()<MemberRow[]>`
    select * from afterword.members where plan_id = ${p.plan.id} and role <> 'planner'
      and removed_at is null and approved_at is not null order by created_at`;
  const rows = await pg()<
    { id: string; kind: string; sharing: Sharing; title_sealed: string; status: string }[]
  >`
    select id, kind, sharing, title_sealed, status from afterword.items
    where plan_id = ${p.plan.id} and deleted_at is null
    order by section, created_at`;
  const items = rows.map((i) => ({
    id: i.id,
    sharing: i.sharing,
    // An entry nobody has checked yet is passed on too, so the planner sees it named as such.
    label: `${named(kindOf(i.kind)?.label ?? i.kind, unseal(p.key, i.title_sealed, `item:${i.id}:title`))}${i.status === "draft" ? " (not yet checked)" : ""}`,
  }));
  const strip = ({ id, label }: PreviewItem) => ({ id, label });
  const emailed = await outsideByItem(p);
  const group = (state: ReleaseState): Received => {
    const sees = members.map((m) => {
      const v = { memberId: m.id, role: m.role, executor: m.executor };
      return { m, ids: new Set(items.filter((i) => canSee(v, i.sharing, state)).map((i) => i.id)) };
    });
    const everyone = members.length ? items.filter((i) => sees.every((x) => x.ids.has(i.id))) : [];
    const common = new Set(everyone.map((i) => i.id));
    return {
      everyone: everyone.map(strip),
      only: sees
        .map(({ m, ids }) => ({
          id: m.id,
          name: memberName(p.key, m),
          items: items.filter((i) => ids.has(i.id) && !common.has(i.id)).map(strip),
        }))
        .filter((x) => x.items.length),
      nobody: items
        .filter((i) => !sees.some((x) => x.ids.has(i.id)))
        .filter((i) => state !== "death" || !emailed.has(i.id))
        .map(strip),
      outside:
        state === "death"
          ? items
              .filter((i) => emailed.has(i.id))
              .map((i) => ({ ...strip(i), to: emailed.get(i.id) ?? [] }))
          : [],
    };
  };
  return {
    people: members.length,
    trusted: members.filter((m) => m.role === "trusted" && m.accepted_at).length,
    death: group("death"),
    incapacity: group("incapacity"),
  };
}

/** Every 15 minutes: lapse, remind, release, and send letters outside the circle. Counts only. */
/**
 * `only` limits it to some plans. The cron never passes it; tests do, because they share one
 * database and a run with a date weeks ahead would otherwise lapse or release another test's plan.
 */
export async function runRelease(
  now = new Date(),
  only?: readonly string[],
): Promise<{
  lapsed: number;
  reminded: number;
  released: number;
  letters: number;
  ended: number;
}> {
  const sys = systemActor("release");
  // Unconfirmed reports past their deadline lapse.
  const lapsed = await pg()<{ id: string; plan_id: string; reported_by: string }[]>`
    update afterword.reports set status = 'cancelled', cancelled_at = ${now}, cancel_reason = 'expired', cancel_hash = null
    where status = 'waiting' and confirmed_at is null and confirm_by is not null and confirm_by < ${now}
      ${only ? pg()`and plan_id = any(${only as string[]})` : pg()``}
    returning id, plan_id, reported_by`;
  for (const r of lapsed) {
    await logEvent(sys, { planId: r.plan_id, action: "release.lapsed", target: r.id });
    const [m] = await pg()<
      { email: string }[]
    >`select email from afterword.members where id = ${r.reported_by}`;
    if (m) {
      await sendQuietly(
        letter({
          to: m.email,
          subject: "Your report to Afterword has lapsed",
          heading: "Your report has lapsed",
          body: [
            `Nobody else in the circle confirmed it within ${CONFIRM_DAYS} days, so nothing has been passed on.`,
            "If it's true, you can tell Afterword again, and ask someone else in the circle to confirm it.",
          ],
          key: `lapsed:${r.id}`,
        }),
      );
    }
  }
  // Reminders to the planner on days 2, 4 and 6 of a waiting report, counted again from its
  // confirmation, so the planner hears all through the wait that matters. The same link each time.
  const due = await pg()<
    (ReportRow & { data_key: string; name_sealed: string; wait_days: number })[]
  >`
    select r.*, p.data_key, p.name_sealed, p.wait_days from afterword.reports r join afterword.plans p on p.id = r.plan_id
    where r.status = 'waiting' and r.reminders < 3
      ${only ? pg()`and r.plan_id = any(${only as string[]})` : pg()``}
      and coalesce(r.confirmed_at, r.created_at)
          <= ${now}::timestamptz - make_interval(days => 2 * (r.reminders + 1))`;
  let reminded = 0;
  for (const r of due) {
    const token = hereToken(r.id);
    const claimed = await pg()`
      update afterword.reports set reminders = reminders + 1, reminded_at = ${now}
      where id = ${r.id} and reminders = ${r.reminders} and status = 'waiting'`;
    if (!claimed.count) continue;
    const { openPlanKey } = await import("../crypto");
    const key = openPlanKey(r.plan_id, r.data_key);
    const name = unseal(key, r.name_sealed, `plan:${r.plan_id}:name`);
    const [rep] = await pg()<
      MemberRow[]
    >`select * from afterword.members where id = ${r.reported_by}`;
    const to = await plannerEmail(r.plan_id);
    if (!to || !rep) continue;
    const fake = {
      key,
      name,
      plan: { id: r.plan_id, wait_days: r.wait_days },
    } as unknown as OpenPlan;
    // Once confirmed, the reminder says so, and the date it opens.
    const confirmed = r.release_at
      ? { by: r.confirmed_at ? "One of your trusted contacts" : undefined, opens: r.release_at }
      : undefined;
    await sendQuietly({
      ...plannerLetter(fake, r.kind, memberName(key, rep), token, true, confirmed),
      to,
    });
    reminded++;
  }
  // Release what's due.
  const ready = await pg()<ReportRow[]>`
    select * from afterword.reports where status = 'waiting' and release_at is not null and release_at <= ${now}
      ${only ? pg()`and plan_id = any(${only as string[]})` : pg()``}`;
  let released = 0;
  for (const r of ready) {
    const done = await pg().begin(async (tx) => {
      const u = await tx`update afterword.reports set status = 'released', released_at = ${now}
                         where id = ${r.id} and status = 'waiting'`;
      if (!u.count) return false;
      await tx`update afterword.plans set release_state = ${r.kind}, released_at = ${now} where id = ${r.plan_id}`;
      await logEvent(
        sys,
        { planId: r.plan_id, action: "release.released", target: r.id, detail: { kind: r.kind } },
        tx,
      );
      return true;
    });
    if (!done) continue;
    released++;
    await tellRecipients(r.plan_id, r.kind, r.id, now);
    if (r.kind === "death") {
      // Nothing more is charged after a death (research 06, section 2.2).
      const [plan] = await pg()<{ planner_user_id: string | null }[]>`
        select planner_user_id from afterword.plans where id = ${r.plan_id}`;
      if (await stopBillingAfterDeath(plan?.planner_user_id ?? null)) {
        await logEvent(sys, { planId: r.plan_id, action: "billing.stopped", target: r.id });
      }
    }
  }
  const letters = await sendOutsideLetters(now, only);
  const ended = await endIncapacity(now, only);
  return { lapsed: lapsed.length, reminded, released, letters, ended };
}

/**
 * An incapacity release ends after 90 days unless a new report renewed it: the planner is alive
 * and keeps their rights, so access by others doesn't run on forever (03, section 1.7). Everyone
 * in the circle and the planner are told.
 */
async function endIncapacity(now: Date, only?: readonly string[]): Promise<number> {
  const sys = systemActor("release");
  const ended = await pg()<{ id: string; data_key: string; name_sealed: string }[]>`
    update afterword.plans set release_state = 'none', released_at = null
    where release_state = 'incapacity'
      and released_at <= ${now}::timestamptz - make_interval(days => ${INCAPACITY_DAYS})
      ${only ? pg()`and id = any(${only as string[]})` : pg()``}
    returning id, data_key, name_sealed`;
  for (const plan of ended) {
    await logEvent(sys, { planId: plan.id, action: "release.incapacity_lapsed" });
    const { openPlanKey } = await import("../crypto");
    const key = openPlanKey(plan.id, plan.data_key);
    const name = unseal(key, plan.name_sealed, `plan:${plan.id}:name`);
    const planner = firstName(name);
    const members = await pg()<{ id: string; email: string }[]>`
      select id, email from afterword.members where plan_id = ${plan.id} and role <> 'planner'
        and removed_at is null and accepted_at is not null and approved_at is not null`;
    for (const m of members) {
      await sendQuietly(
        letter({
          to: m.email,
          subject: `${planTitle(name)} is private to ${planner} again`,
          heading: `${planTitle(name)} is private to ${planner} again`,
          body: [
            `It was open to the people who look after things for ${INCAPACITY_DAYS} days, while ${planner} couldn't manage. That time is over, so it's private again.`,
            `If ${planner} still can't manage, one of ${planner}'s trusted contacts can tell Afterword again, and another can confirm it.`,
          ],
          action: { label: "Open Afterword", url: `${env().PUBLIC_ORIGIN}/plan/${plan.id}/report` },
          key: `incapacity-lapsed:${plan.id}:${m.id}:${now.toISOString().slice(0, 10)}`,
        }),
      );
    }
    const to = await plannerEmail(plan.id);
    if (to) {
      await sendQuietly(
        letter({
          to,
          subject: "Your plan is private to you again",
          heading: "Your plan is private to you again",
          body: [
            `Your circle could see the parts of your plan you chose for when you couldn't manage, for ${INCAPACITY_DAYS} days. That time is over, so it's private to you again.`,
          ],
          action: { label: "Open your plan", url: `${env().PUBLIC_ORIGIN}/plan/${plan.id}` },
          key: `incapacity-lapsed:${plan.id}:planner:${now.toISOString().slice(0, 10)}`,
        }),
      );
    }
  }
  return ended.length;
}

async function tellRecipients(
  planId: string,
  kind: "death" | "incapacity",
  reportId: string,
  releasedAt: Date,
) {
  const [plan] = await pg()<{ data_key: string; name_sealed: string }[]>`
    select data_key, name_sealed from afterword.plans where id = ${planId}`;
  if (!plan) return;
  const { openPlanKey } = await import("../crypto");
  const key = openPlanKey(planId, plan.data_key);
  const name = unseal(key, plan.name_sealed, `plan:${planId}:name`);
  const planner = firstName(name);
  const members = await pg()<MemberRow[]>`
    select * from afterword.members where plan_id = ${planId} and role <> 'planner' and removed_at is null
      and accepted_at is not null and approved_at is not null`;
  const items = await pg()<{ sharing: Sharing }[]>`
    select sharing from afterword.items where plan_id = ${planId} and deleted_at is null`;
  // So the family can tell them the news first: the letters go out a few days later.
  const outside = kind === "death" ? await outsideWaiting(planId) : 0;
  const outsideNote = outside
    ? [
        `${planner} also asked us to email ${outside === 1 ? "a letter" : `${outside} letters`} to people outside the circle. We'll send ${outside === 1 ? "it" : "them"} on ${dateWords(outsideSendDate(releasedAt))}, so there's time to tell them the news first.`,
      ]
    : [];
  for (const m of members) {
    const v = { memberId: m.id, role: m.role, executor: m.executor };
    const n = items.filter((i) => receives(v, i.sharing, kind)).length;
    if (n === 0 && !m.executor) continue;
    await sendQuietly(
      letter({
        to: m.email,
        subject:
          kind === "death"
            ? `${planner} left some things for you in Afterword`
            : `${planTitle(name)} is open to you while ${planner} can't manage`,
        heading:
          kind === "death"
            ? `${planner} left some things for you`
            : `${planTitle(name)} is open to you for now`,
        body:
          kind === "death"
            ? [
                `${name} used Afterword to write down what the people close to ${planner} would need, and chose some of it for you.`,
                ...(m.executor
                  ? [
                      `${planner} named you executor. What ${planner} wrote down about money, property and papers is a good place to start.`,
                    ]
                  : []),
                "You can read it whenever you're ready. There's no rush, and nothing in it will change.",
                `There's also a list of what to do now, built from ${planner}'s plan, that the family can share out.`,
                ...outsideNote,
              ]
            : [
                `${planner} chose to open some of their plan to you if they couldn't manage their own affairs, so you can look after things for them.`,
                `If ${planner} tells Afterword they're managing their own affairs again, it becomes private to them again. Otherwise it stays open for ${INCAPACITY_DAYS} days, until ${dateWords(new Date(releasedAt.getTime() + INCAPACITY_DAYS * DAY))}, unless a trusted contact tells Afterword again and another confirms it.`,
              ],
        action: { label: `Open ${planTitle(name)}`, url: `${env().PUBLIC_ORIGIN}/plan/${planId}` },
        key: `released:${reportId}:${m.id}`,
      }),
    );
  }
}
