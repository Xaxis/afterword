/**
 * Safeguards against someone taking advantage of the planner (research 03, section 5.4): a new
 * helper's first week without money and property, and a trusted contact's pause on every change
 * that would give anyone more of the plan.
 */
import { describe, expect, it } from "vitest";
import { pg } from "../src/server/db";
import { acceptInvitation, changeMember, invite, removeMember } from "../src/server/plan/circle";
import { addItem, getItem, listItems, shareSection, updateItem } from "../src/server/plan/items";
import { addOutside } from "../src/server/plan/letters";
import { setWait } from "../src/server/plan/release";
import { endPause, pauseChanges } from "../src/server/plan/safeguards";
import { inviteToken, mailTo, open, person, planFor } from "./world";

const everyone = { now: "circle", after: "circle", people: [], incapacity: false };

async function family() {
  const mom = await person("Margaret");
  const p = await planFor(mom);
  const bank = (
    await addItem(p, { kind: "bank_account", values: { bank: "First Federal" }, sharing: everyone })
  ).item;
  const doctor = (await addItem(p, { kind: "doctor", values: { name: "Dr. Lee" } })).item;
  const letter = (await addItem(p, { kind: "letter", values: { to: "Ann", body: "Dear Ann" } }))
    .item;
  const tom = await person("Tom");
  await invite(p, true, { name: "Tom Ellis", email: tom.email, role: "trusted" });
  await acceptInvitation(await inviteToken(tom.email), tom);
  const ann = await person("Ann");
  await invite(p, true, { name: "Ann Ellis", email: ann.email, role: "trusted" });
  await acceptInvitation(await inviteToken(ann.email), ann);
  return { mom, tom, ann, planId: p.plan.id, bank, doctor, letter };
}

describe("a new helper's first week", () => {
  it("keeps money and property from them, but not what they add, and not after a week", async () => {
    const f = await family();
    const sarah = await person("Sarah");
    await invite(await open(f.mom, f.planId), true, {
      name: "Sarah",
      email: sarah.email,
      role: "helper",
    });
    await acceptInvitation(await inviteToken(sarah.email), sarah);
    const sp = await open(sarah, f.planId);
    expect(sp.settlingUntil).not.toBeNull();
    const seen = (await listItems(sp)).map((i) => i.id);
    expect(seen).toContain(f.doctor.id);
    expect(seen).not.toContain(f.bank.id);
    await expect(getItem(sp, f.bank.id)).rejects.toMatchObject({ status: 404 });
    // What she adds herself, she sees.
    const hers = (await addItem(sp, { kind: "bank_account", values: { bank: "Arvest" } })).item;
    expect((await listItems(await open(sarah, f.planId))).map((i) => i.id)).toContain(hers.id);
    // A trusted contact sees what's shared with everyone from the start.
    expect((await listItems(await open(f.tom, f.planId))).map((i) => i.id)).toContain(f.bank.id);
    // A week on, she sees it.
    await pg()`update afterword.members set accepted_at = now() - interval '8 days'
               where plan_id = ${f.planId} and user_id = ${sarah.id}`;
    const later = await open(sarah, f.planId);
    expect(later.settlingUntil).toBeNull();
    expect((await getItem(later, f.bank.id)).id).toBe(f.bank.id);
  });
});

describe("I'm worried about Margaret", () => {
  it("pauses every change that gives anyone more, and none that gives less", async () => {
    const f = await family();
    const until = await pauseChanges(await open(f.tom, f.planId));
    expect(until.getTime()).toBeGreaterThan(Date.now() + 13 * 86_400_000);
    const mp = await open(f.mom, f.planId);
    const paused = { status: 409, code: "paused" };
    const dan = await person("Dan");
    await expect(
      invite(mp, true, { name: "Dan", email: dan.email, role: "helper" }),
    ).rejects.toMatchObject(paused);
    await expect(
      updateItem(mp, f.doctor.id, { sharing: { ...everyone, now: "circle" } }),
    ).rejects.toMatchObject(paused);
    await expect(shareSection(mp, "health", everyone)).rejects.toMatchObject(paused);
    await expect(setWait(mp, true, 3)).rejects.toMatchObject(paused);
    await expect(addOutside(mp, f.letter.id, "ann@example.com")).rejects.toMatchObject(paused);
    const members = await pg()<{ id: string }[]>`
      select id from afterword.members where plan_id = ${f.planId} and user_id = ${f.ann.id}`;
    await expect(changeMember(mp, true, members[0]!.id, { executor: true })).rejects.toMatchObject(
      paused,
    );
    // Narrowing goes through at once: a planner getting away from someone must not wait.
    await updateItem(mp, f.bank.id, {
      sharing: { now: "me", after: "executor", people: [], incapacity: false },
    });
    await setWait(await open(f.mom, f.planId), true, 14);
    expect((await getItem(await open(f.mom, f.planId), f.bank.id)).sharing.now).toBe("me");
  });

  it("tells the planner someone is looking out for them, never who, and the other trusted contacts who", async () => {
    const f = await family();
    await pauseChanges(await open(f.tom, f.planId));
    const toMom = (await mailTo(f.mom.email)).at(-1)!;
    expect(toMom.subject).toBe("Someone in your circle is looking out for you");
    expect(toMom.text).not.toContain("Tom");
    expect(toMom.text).toContain("1-800-677-1116");
    expect((await mailTo(f.ann.email)).at(-1)!.subject).toBe("Tom Ellis is worried about Margaret");
    // Ann ends it once they've talked; Margaret hears, and changes go through again.
    await endPause(await open(f.ann, f.planId));
    expect((await mailTo(f.mom.email)).at(-1)!.subject).toBe(
      "Changes to your plan are no longer paused",
    );
    await setWait(await open(f.mom, f.planId), true, 3);
  });

  it("is for trusted contacts only, and holds back someone joining", async () => {
    const f = await family();
    const sarah = await person("Sarah");
    await invite(await open(f.mom, f.planId), true, {
      name: "Sarah",
      email: sarah.email,
      role: "helper",
    });
    await expect(pauseChanges(await open(f.mom, f.planId))).rejects.toMatchObject({
      status: 403,
    });
    await pauseChanges(await open(f.tom, f.planId));
    await expect(acceptInvitation(await inviteToken(sarah.email), sarah)).rejects.toMatchObject({
      code: "paused",
    });
    // A pause runs out by itself.
    await pg()`update afterword.plans set paused_until = now() - interval '1 minute' where id = ${f.planId}`;
    await acceptInvitation(await inviteToken(sarah.email), sarah);
    const helpers = await pauseChangesBy(f.planId);
    expect(helpers).toBe(1);
  });
});

describe("the isolation check", () => {
  it("asks before removing someone long in the circle soon after someone new, then tells the longest-standing, never who", async () => {
    const f = await family();
    // Tom and Ann have been there for months; Dan joined today.
    await pg()`update afterword.members set created_at = now() - interval '120 days',
                 accepted_at = now() - interval '120 days'
               where plan_id = ${f.planId} and role = 'trusted'`;
    const dan = await person("Dan");
    await invite(await open(f.mom, f.planId), true, {
      name: "Dan",
      email: dan.email,
      role: "helper",
    });
    await acceptInvitation(await inviteToken(dan.email), dan);
    const tomId = (
      await pg()<{ id: string }[]>`
        select id from afterword.members where plan_id = ${f.planId} and user_id = ${f.tom.id}`
    )[0]!.id;
    await expect(removeMember(await open(f.mom, f.planId), true, tomId)).rejects.toMatchObject({
      status: 409,
      code: "check_first",
    });
    // Nothing changed until she says so; then it goes through.
    expect((await listItems(await open(f.tom, f.planId))).length).toBeGreaterThan(0);
    await removeMember(await open(f.mom, f.planId), true, tomId, { checked: true });
    await expect(open(f.tom, f.planId)).rejects.toMatchObject({ status: 404 });
    const toAnn = (await mailTo(f.ann.email)).at(-1)!;
    expect(toAnn.subject).toBe("Margaret changed who is in their circle");
    expect(toAnn.text).not.toContain("Tom");
    expect((await mailTo(dan.email)).some((m) => m.subject.includes("changed who"))).toBe(false);
    // Dan's first stretch without money and property is now two weeks.
    const dp = await open(dan, f.planId);
    const days = (dp.settlingUntil!.getTime() - Date.now()) / 86_400_000;
    expect(days).toBeGreaterThan(13);
  });

  it("never asks when nobody is new, or when the one leaving is new", async () => {
    const f = await family();
    const ids = await pg()<{ id: string; user_id: string }[]>`
      select id, user_id from afterword.members where plan_id = ${f.planId} and role = 'trusted'`;
    // Everyone joined today: removing one is immediate.
    await removeMember(await open(f.mom, f.planId), true, ids[0]!.id);
    await pg()`update afterword.members set created_at = now() - interval '120 days'
               where plan_id = ${f.planId} and role = 'trusted'`;
    // Ann, long-standing, with nobody new: immediate too.
    await removeMember(await open(f.mom, f.planId), true, ids[1]!.id);
  });
});

async function pauseChangesBy(planId: string): Promise<number> {
  const [r] = await pg()<{ n: number }[]>`
    select count(*)::int as n from afterword.events where plan_id = ${planId} and action = 'safeguard.paused'`;
  return r!.n;
}
