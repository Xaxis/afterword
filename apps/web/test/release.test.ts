import { describe, expect, it } from "vitest";
import { pg } from "../src/server/db";
import { acceptInvitation, invite } from "../src/server/plan/circle";
import { addItem, listItems } from "../src/server/plan/items";
import {
  confirmReport,
  makeReport,
  managing,
  preview,
  reportByLink,
  runRelease,
  stopByLink,
  stopReport,
  takeBackPlan,
  waitingReport,
} from "../src/server/plan/release";
import { inviteToken, mailTo, open, person, planFor } from "./world";

const DAY = 86_400_000;
const later = (days: number) => new Date(Date.now() + days * DAY);

async function family() {
  const mom = await person("Margaret");
  const p = await planFor(mom);
  await addItem(p, { kind: "bank_account", values: { bank: "First Federal" } });
  await addItem(p, { kind: "funeral", values: { body: "Burial" } });
  await addItem(p, { kind: "doctor", values: { name: "Dr. Lee" } });
  const tom = await person("Tom");
  await invite(p, true, { name: "Tom", email: tom.email, role: "trusted", executor: true });
  await acceptInvitation(await inviteToken(tom.email), tom);
  const sarah = await person("Sarah");
  await invite(p, true, { name: "Sarah", email: sarah.email, role: "helper" });
  await acceptInvitation(await inviteToken(sarah.email), sarah);
  // A second trusted contact: only trusted contacts confirm a report.
  const ann = await person("Ann");
  await invite(p, true, { name: "Ann", email: ann.email, role: "trusted" });
  await acceptInvitation(await inviteToken(ann.email), ann);
  // An established circle: they joined two months ago, so they may confirm a report.
  await pg()`update afterword.members set accepted_at = now() - interval '60 days'
             where plan_id = ${p.plan.id} and role <> 'planner'`;
  return { mom, tom, sarah, ann, planId: p.plan.id };
}

function linkIn(text: string): string {
  return text.match(/\/here\/([A-Za-z0-9_-]{43})/)![1]!;
}

describe("passing a plan on", () => {
  it("needs a second person, then the wait, then gives each person what was chosen", async () => {
    const { mom, tom, sarah, ann, planId } = await family();
    const r = await makeReport(await open(tom, planId), { kind: "death" });
    expect(r.releaseAt).toBeNull();
    expect((await mailTo(mom.email)).at(-1)?.subject).toContain("Are you all right");
    // Nothing happens without a confirmation, however long it waits... until it lapses.
    await runRelease(later(8), [planId]);
    expect((await open(tom, planId)).state).toBe("none");
    await confirmReport(await open(ann, planId), r.id);
    await runRelease(later(6), [planId]);
    expect((await open(tom, planId)).state).toBe("none");
    await runRelease(later(8), [planId]);
    const tp = await open(tom, planId);
    expect(tp.state).toBe("death");
    // The executor receives the bank account (money goes to the executor by default).
    expect((await listItems(tp)).map((i) => i.kind.key).sort()).toEqual([
      "bank_account",
      "doctor",
      "funeral",
    ]);
    expect((await mailTo(tom.email)).at(-1)?.subject).toContain("left some things for you");
    // And the plan is kept as it was.
    await expect(
      addItem(await open(sarah, planId), { kind: "pet", values: { name: "Rex" } }),
    ).rejects.toMatchObject({ code: "kept" });
  });

  it("stops the moment the planner opens their plan", async () => {
    const { mom, tom, sarah, ann, planId } = await family();
    const r = await makeReport(await open(tom, planId), { kind: "death" });
    await confirmReport(await open(ann, planId), r.id);
    const mp = await open(mom, planId);
    expect(mp.stopped).toBe("report");
    expect(await waitingReport(mp)).toBeNull();
    await runRelease(later(30), [planId]);
    expect((await open(tom, planId)).state).toBe("none");
    expect((await mailTo(sarah.email)).at(-1)?.subject).toContain("is here");
    // And Tom can't report again for 30 days.
    await expect(makeReport(await open(tom, planId), { kind: "death" })).rejects.toMatchObject({
      code: "too_soon",
    });
  });

  it("stops from the emailed link without signing in", async () => {
    const { mom, tom, planId } = await family();
    await makeReport(await open(tom, planId), { kind: "death" });
    const token = linkIn((await mailTo(mom.email)).at(-1)!.text);
    expect(await stopByLink(token)).toMatchObject({ planName: "Margaret Ellis" });
    expect(await stopByLink(token)).toBeNull();
    expect(await waitingReport(await open(tom, planId))).toBeNull();
  });

  it("stops when anyone in the circle says it's a mistake", async () => {
    const { tom, sarah, planId } = await family();
    const r = await makeReport(await open(tom, planId), { kind: "death" });
    await stopReport(await open(sarah, planId), r.id, "Mom is at the lake");
    expect(await waitingReport(await open(tom, planId))).toBeNull();
    expect((await mailTo(tom.email)).at(-1)?.text).toContain("Mom is at the lake");
  });

  it("doesn't let the reporter confirm their own report", async () => {
    const { tom, planId } = await family();
    const r = await makeReport(await open(tom, planId), { kind: "death" });
    await expect(confirmReport(await open(tom, planId), r.id)).rejects.toMatchObject({
      code: "not_you",
    });
  });

  it("lets an unconfirmed report lapse after 14 days", async () => {
    const { tom, planId } = await family();
    await makeReport(await open(tom, planId), { kind: "death" });
    const out = await runRelease(later(15), [planId]);
    expect(out.lapsed).toBe(1);
    expect(await waitingReport(await open(tom, planId))).toBeNull();
  });

  it("covers every plan when the cron runs it with no list", async () => {
    const a = await family();
    const b = await family();
    const ra = await makeReport(await open(a.tom, a.planId), { kind: "death" });
    const rb = await makeReport(await open(b.tom, b.planId), { kind: "death" });
    await pg()`update afterword.reports set confirm_by = now() - interval '1 minute'
               where id in (${ra.id}, ${rb.id})`;
    // A list leaves the other plan alone...
    await runRelease(new Date(), [a.planId]);
    expect(await waitingReport(await open(a.tom, a.planId))).toBeNull();
    expect(await waitingReport(await open(b.tom, b.planId))).not.toBeNull();
    // ...and the cron's run, with none, reaches it.
    await runRelease(new Date());
    expect(await waitingReport(await open(b.tom, b.planId))).toBeNull();
  });

  it("opens only what's marked for incapacity, and closes it only when the planner says so", async () => {
    const { mom, tom, sarah, planId } = await family();
    const r = await makeReport(await open(sarah, planId), { kind: "incapacity" });
    await confirmReport(await open(tom, planId), r.id);
    await runRelease(later(8), [planId]);
    const tp = await open(tom, planId);
    expect(tp.state).toBe("incapacity");
    // The executor sees the doctor and the bank account (both open if the planner can't manage).
    expect((await listItems(tp)).map((i) => i.kind.key).sort()).toEqual([
      "bank_account",
      "doctor",
      "funeral",
    ]);
    // Margaret opening her signed-in tablet isn't an answer: it stays open, and she's asked.
    const mp = await open(mom, planId);
    expect(mp.stopped).toBeNull();
    expect(mp.state).toBe("incapacity");
    expect((await open(tom, planId)).state).toBe("incapacity");
    // An assistant can't answer for her.
    await expect(
      managing({ ...mp, actor: { ...mp.actor, via: "assistant" } }),
    ).rejects.toMatchObject({ code: "planner_only" });
    await expect(managing(await open(tom, planId))).rejects.toMatchObject({ code: "planner_only" });
    // Her own press does, and the circle is told.
    expect(await managing(mp)).toBe("release");
    expect((await open(tom, planId)).state).toBe("none");
    expect((await mailTo(sarah.email)).at(-1)?.subject).toBe(
      "Margaret is managing their own affairs again",
    );
  });

  it("asks the planner about a report that they can't manage, instead of stopping it on a visit", async () => {
    const { mom, tom, sarah, planId } = await family();
    const r = await makeReport(await open(sarah, planId), { kind: "incapacity" });
    // Her letter says how to stop it, without promising that signing in does.
    const alert = (await mailTo(mom.email)).at(-1)!.text;
    expect(alert).toContain("You can also stop it from your plan on Afterword.");
    expect(alert).not.toContain("Signing in to Afterword stops it");
    const mp = await open(mom, planId);
    expect(mp.stopped).toBeNull();
    expect((await waitingReport(await open(tom, planId)))?.id).toBe(r.id);
    // A visit didn't block Sarah from anything; Margaret's press stops it, and then Sarah waits.
    expect(await managing(mp)).toBe("report");
    expect(await waitingReport(await open(tom, planId))).toBeNull();
    expect((await mailTo(tom.email)).at(-1)?.subject).toBe(
      "Margaret is managing: nothing will be opened",
    );
    await expect(
      makeReport(await open(sarah, planId), { kind: "incapacity" }),
    ).rejects.toMatchObject({ code: "too_soon" });
  });

  it("counts the emailed link as the planner's answer to a report that they can't manage", async () => {
    const { mom, tom, sarah, planId } = await family();
    await makeReport(await open(sarah, planId), { kind: "incapacity" });
    const token = linkIn((await mailTo(mom.email)).at(-1)!.text);
    expect(await reportByLink(token)).toEqual({ kind: "incapacity" });
    expect(await stopByLink(token)).toMatchObject({ planName: "Margaret Ellis" });
    expect(await reportByLink(token)).toBeNull();
    expect(await waitingReport(await open(tom, planId))).toBeNull();
  });

  it("shows the planner what each person would receive, and what reaches nobody", async () => {
    const { mom, planId } = await family();
    const p = await open(mom, planId);
    await addItem(p, { kind: "letter", values: { to: "Jamie, my grandson", body: "Dear Jamie" } });
    const { death } = await preview(p);
    expect(death.everyone.some((i) => i.label === "Funeral and service wishes")).toBe(true);
    // Money goes to the executor only, so it shows under Tom alone.
    expect(death.only).toHaveLength(1);
    expect(death.only[0]!.name).toBe("Tom");
    expect(death.only[0]!.items.map((i) => i.label)).toEqual(["Bank account: First Federal"]);
    // A letter to someone outside the circle would reach nobody: the planner needs to see that.
    expect(death.nobody.map((i) => i.label)).toEqual(["Letter: Jamie, my grandson"]);
  });

  it("keeps the first email's link working after reminders, and tells the planner of a confirmation", async () => {
    const { mom, tom, ann, planId } = await family();
    const r = await makeReport(await open(tom, planId), { kind: "death" });
    const first = linkIn((await mailTo(mom.email)).at(-1)!.text);
    // Count this planner's mail on each run.
    const remindedHer = async (at: Date) => {
      const before = (await mailTo(mom.email)).length;
      await runRelease(at, [planId]);
      return (await mailTo(mom.email)).length - before;
    };
    // Day 2: a reminder, with the same link, not a new one that kills the first.
    expect(await remindedHer(later(2.1))).toBe(1);
    expect(linkIn((await mailTo(mom.email)).at(-1)!.text)).toBe(first);
    // Ann confirms: the planner hears it, with the same link.
    await confirmReport(await open(ann, planId), r.id);
    const told = (await mailTo(mom.email)).at(-1)!;
    // With the date it opens, never "passed on", which reads as a death.
    expect(told.subject).toMatch(/opens to your circle on \w+ \d+, \d{4} unless you stop it/);
    expect(told.text).toContain("Ann");
    expect(linkIn(told.text)).toBe(first);
    // Reminders count again from the confirmation (2, 4 and 6 days after it), through the wait,
    // and say it was confirmed, and when it opens.
    expect(await remindedHer(later(1))).toBe(0);
    expect(await remindedHer(later(2.1))).toBe(1);
    expect((await mailTo(mom.email)).at(-1)!.text).toMatch(
      /One of your trusted contacts has confirmed it\. Unless you stop it, on \w+ \d+, \d{4}/,
    );
    expect(await remindedHer(later(4.1))).toBe(1);
    expect(linkIn((await mailTo(mom.email)).at(-1)!.text)).toBe(first);
    expect(await stopByLink(first)).toMatchObject({ planName: "Margaret Ellis" });
    expect(await waitingReport(await open(tom, planId))).toBeNull();
  });

  it("lets a living planner take back a plan passed on by mistake, but only deliberately", async () => {
    const { mom, tom, sarah, ann, planId } = await family();
    const r = await makeReport(await open(tom, planId), { kind: "death" });
    await confirmReport(await open(ann, planId), r.id);
    await runRelease(later(8), [planId]);
    // Opening the plan isn't enough: someone may be using her tablet after a real death.
    const mp = await open(mom, planId);
    expect(mp.state).toBe("death");
    expect((await open(tom, planId)).state).toBe("death");
    await expect(takeBackPlan(mp, false)).rejects.toMatchObject({ code: "not_fresh" });
    await expect(takeBackPlan(await open(tom, planId), true)).rejects.toMatchObject({
      code: "planner_only",
    });
    await takeBackPlan(mp, true);
    expect((await open(tom, planId)).state).toBe("none");
    expect((await open(mom, planId)).state).toBe("none");
    expect((await mailTo(sarah.email)).at(-1)?.subject).toContain("passed on by mistake");
    // Whoever reported it can't report again for 30 days, as when she stops a waiting report.
    await expect(makeReport(await open(tom, planId), { kind: "death" })).rejects.toMatchObject({
      code: "too_soon",
    });
  });

  it("lets only a trusted contact of 30 days confirm, and doubles the wait when nobody can", async () => {
    const { mom, tom, sarah, ann, planId } = await family();
    const newcomer = await person("Jamie");
    await invite(await open(mom, planId), true, {
      name: "Jamie",
      email: newcomer.email,
      role: "trusted",
    });
    await acceptInvitation(await inviteToken(newcomer.email), newcomer);
    const r = await makeReport(await open(tom, planId), { kind: "death" });
    expect(r.confirmBy).not.toBeNull();
    await expect(confirmReport(await open(newcomer, planId), r.id)).rejects.toMatchObject({
      code: "too_new",
    });
    // A helper of long standing still isn't a trusted contact.
    await expect(confirmReport(await open(sarah, planId), r.id)).rejects.toMatchObject({
      code: "not_trusted",
    });
    // Anyone can still say it's a mistake.
    await stopReport(await open(newcomer, planId), r.id);
    expect(await waitingReport(await open(sarah, planId))).toBeNull();

    // If only newcomers and helpers are left, the reporter is alone: the wait is doubled, and a
    // death needs an obituary link or the funeral home's name (never a death certificate).
    await pg()`update afterword.members set removed_at = now() where plan_id = ${planId} and user_id = ${ann.id}`;
    await pg()`delete from afterword.reports where plan_id = ${planId}`;
    await expect(makeReport(await open(tom, planId), { kind: "death" })).rejects.toMatchObject({
      code: "evidence",
    });
    await expect(
      makeReport(await open(tom, planId), { kind: "death", obituary: "my cousin said so" }),
    ).rejects.toMatchObject({ code: "bad_link" });
    const alone = await makeReport(await open(tom, planId), {
      kind: "death",
      obituary: "https://www.legacy.com/us/obituaries/name/margaret-ellis",
    });
    expect(alone.confirmBy).toBeNull();
    expect(alone.releaseAt).not.toBeNull();
    // Everyone in the circle sees what was given; it's sealed in the database.
    expect((await waitingReport(await open(sarah, planId)))?.evidence).toEqual({
      obituary: "https://www.legacy.com/us/obituaries/name/margaret-ellis",
    });
    const [row] = await pg()<{ evidence_sealed: string }[]>`
      select evidence_sealed from afterword.reports where id = ${alone.id}`;
    expect(row!.evidence_sealed).not.toContain("legacy.com");
    // An incapacity report from a lone reporter needs no such thing: the doubled wait is enough.
    await pg()`delete from afterword.reports where plan_id = ${planId}`;
    const lone = await makeReport(await open(tom, planId), { kind: "incapacity" });
    expect(lone.confirmBy).toBeNull();
  });

  it("ends an incapacity release after 90 days unless renewed from day 60", async () => {
    const { mom, tom, sarah, ann, planId } = await family();
    const r = await makeReport(await open(sarah, planId), { kind: "incapacity" });
    await confirmReport(await open(ann, planId), r.id);
    await runRelease(later(8), [planId]);
    expect((await open(tom, planId)).state).toBe("incapacity");
    // Too early to renew: it's still open for weeks.
    await expect(makeReport(await open(tom, planId), { kind: "incapacity" })).rejects.toMatchObject(
      { code: "already" },
    );
    // Day 89 of the release: still open. Day 91: private to Margaret again, and everyone is told.
    await pg()`update afterword.plans set released_at = now() - interval '89 days' where id = ${planId}`;
    await runRelease(new Date(), [planId]);
    expect((await open(tom, planId)).state).toBe("incapacity");
    await pg()`update afterword.plans set released_at = now() - interval '91 days' where id = ${planId}`;
    await runRelease(new Date(), [planId]);
    expect((await open(tom, planId)).state).toBe("none");
    expect((await mailTo(tom.email)).at(-1)?.subject).toContain("is private to Margaret again");
    expect((await mailTo(mom.email)).at(-1)?.subject).toBe("Your plan is private to you again");

    // Opened again, then renewed in time: it runs 90 more days from the renewal's release.
    const again = await makeReport(await open(sarah, planId), { kind: "incapacity" });
    await confirmReport(await open(ann, planId), again.id);
    await runRelease(later(8), [planId]);
    expect((await open(tom, planId)).state).toBe("incapacity");
    await pg()`update afterword.plans set released_at = now() - interval '61 days' where id = ${planId}`;
    const renewal = await makeReport(await open(sarah, planId), { kind: "incapacity" });
    await confirmReport(await open(tom, planId), renewal.id);
    await runRelease(later(8), [planId]);
    const [plan] = await pg()<{ released_at: Date }[]>`
      select released_at from afterword.plans where id = ${planId}`;
    expect(plan!.released_at.getTime()).toBeGreaterThan(Date.now() + 7 * DAY);
    expect((await open(tom, planId)).state).toBe("incapacity");
  });
});
