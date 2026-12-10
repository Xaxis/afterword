import { describe, expect, it } from "vitest";
import { pg } from "../src/server/db";
import { acceptInvitation, invite } from "../src/server/plan/circle";
import { addItem } from "../src/server/plan/items";
import { fineByLink, keepInTouch, setCheckOn, setNudge } from "../src/server/plan/touch";
import { inviteToken, mailTo, open, person, planFor } from "./world";

const DAY = 86_400_000;
const later = (days: number) => new Date(Date.now() + days * DAY);

async function family() {
  const mom = await person("Margaret");
  const p = await planFor(mom);
  await addItem(p, { kind: "bank_account", values: { bank: "First Federal" } });
  const tom = await person("Tom");
  await invite(p, true, { name: "Tom", email: tom.email, role: "trusted" });
  await acceptInvitation(await inviteToken(tom.email), tom);
  const sarah = await person("Sarah");
  await invite(p, true, { name: "Sarah", email: sarah.email, role: "helper" });
  await acceptInvitation(await inviteToken(sarah.email), sarah);
  await pg()`update afterword.members set accepted_at = now() - interval '60 days'
             where plan_id = ${p.plan.id} and role <> 'planner'`;
  return { mom, tom, sarah, planId: p.plan.id };
}

const fineIn = (text: string) => text.match(/\/fine\/([A-Za-z0-9_-]{43})/)![1]!;

describe("your plan, six months on", () => {
  it("writes to the planner when the plan has sat untouched, once each time, and never after a death", async () => {
    const { mom, sarah, planId } = await family();
    expect((await keepInTouch(later(10), [planId])).nudged).toBe(0);
    expect((await keepInTouch(later(200), [planId])).nudged).toBe(1);
    const mail = (await mailTo(mom.email)).at(-1)!;
    expect(mail.subject).toBe("Your plan, six months on");
    expect(mail.text).toContain("Nothing needs doing.");
    expect(mail.text).toContain("in Settings");
    // Nothing from the plan is in it.
    expect(mail.text).not.toContain("First Federal");
    expect((await keepInTouch(later(201), [planId])).nudged).toBe(0);
    // Six months after the last note, another.
    expect((await keepInTouch(later(390), [planId])).nudged).toBe(1);
    expect((await mailTo(sarah.email)).some((m) => m.subject.startsWith("Your plan"))).toBe(false);
    await pg()`update afterword.plans set release_state = 'death' where id = ${planId}`;
    expect((await keepInTouch(later(800), [planId])).nudged).toBe(0);
  });

  it("is the planner's to change or stop, to one of the times offered", async () => {
    const { mom, sarah, planId } = await family();
    await setNudge(await open(mom, planId), 12);
    expect((await keepInTouch(later(200), [planId])).nudged).toBe(0);
    expect((await keepInTouch(later(370), [planId])).nudged).toBe(1);
    expect((await mailTo(mom.email)).at(-1)!.subject).toBe("Your plan, a year on");
    await setNudge(await open(mom, planId), null);
    expect((await keepInTouch(later(900), [planId])).nudged).toBe(0);
    await expect(setNudge(await open(mom, planId), 5)).rejects.toMatchObject({ status: 400 });
    await expect(setNudge(await open(sarah, planId), 6)).rejects.toMatchObject({ status: 403 });
  });
});

describe("check on me", () => {
  it("is off until chosen, then checks in four times, asks the circle on day 30, and never passes anything on", async () => {
    const { mom, tom, sarah, planId } = await family();
    expect((await keepInTouch(later(400), [planId])).checkins).toBe(0);
    await setCheckOn(await open(mom, planId), 6);
    const start = 200;
    const run = (day: number) => keepInTouch(later(start + day), [planId]);
    expect((await run(0)).checkins).toBe(1);
    const first = (await mailTo(mom.email)).at(-1)!;
    expect(first.subject).toBe("Are you all right, Margaret?");
    expect(first.text).toContain("Nothing in your plan is passed on because of this.");
    const token = fineIn(first.text);
    expect((await run(0)).checkins).toBe(0);
    expect((await run(6)).checkins).toBe(0);
    for (const day of [7, 14, 21]) expect((await run(day)).checkins).toBe(1);
    // The same link in every check-in of the round.
    expect(fineIn((await mailTo(mom.email)).at(-1)!.text)).toBe(token);
    expect(await run(25)).toMatchObject({ checkins: 0, asked: 0 });
    expect((await run(30)).asked).toBe(1);
    for (const who of [tom, sarah]) {
      const asked = (await mailTo(who.email)).at(-1)!;
      expect(asked.subject).toBe("Please check on Margaret");
      expect(asked.text).toContain("We haven't heard from Margaret in seven months.");
      expect(asked.text).toContain("Nothing in Margaret's plan is passed on because of this.");
    }
    expect((await run(31)).asked).toBe(0);
    const [plan] = await pg()<{ release_state: string }[]>`
      select release_state from afterword.plans where id = ${planId}`;
    expect(plan!.release_state).toBe("none");
    const reports = await pg()`select 1 from afterword.reports where plan_id = ${planId}`;
    expect(reports).toHaveLength(0);

    // "I'm fine": the round ends, and the people who were asked hear she's all right.
    expect(await fineByLink(token)).toMatchObject({ planName: "Margaret Ellis" });
    expect((await mailTo(sarah.email)).at(-1)!.subject).toBe("Margaret is all right");
    expect(await fineByLink(token)).toBeNull();
    expect((await keepInTouch(later(100), [planId])).checkins).toBe(0);
  });

  it("ends a round when the planner opens the plan, not when someone else does", async () => {
    const { mom, sarah, planId } = await family();
    await setCheckOn(await open(mom, planId), 3);
    expect((await keepInTouch(later(100), [planId])).checkins).toBe(1);
    await open(sarah, planId);
    const round = async () =>
      (
        await pg()<{ checkin_started_at: Date | null }[]>`
          select checkin_started_at from afterword.plans where id = ${planId}`
      )[0]!.checkin_started_at;
    expect(await round()).not.toBeNull();
    await open(mom, planId);
    expect(await round()).toBeNull();
    // The circle was never asked, so it isn't told anything.
    expect((await mailTo(sarah.email)).some((m) => m.subject === "Margaret is all right")).toBe(
      false,
    );
  });

  it("is set by the planner alone, to one of the times offered", async () => {
    const { mom, tom, planId } = await family();
    await expect(setCheckOn(await open(tom, planId), 6)).rejects.toMatchObject({ status: 403 });
    await expect(setCheckOn(await open(mom, planId), 1)).rejects.toMatchObject({ status: 400 });
    await setCheckOn(await open(mom, planId), 12);
    await setCheckOn(await open(mom, planId), null);
    expect((await keepInTouch(later(900), [planId])).checkins).toBe(0);
  });
});

describe("a trusted contact's yearly note", () => {
  it("tells each trusted contact once a year that they still are, and nobody else", async () => {
    const { tom, sarah, planId } = await family();
    expect((await keepInTouch(later(100), [planId])).reminded).toBe(0);
    expect((await keepInTouch(later(320), [planId])).reminded).toBe(1);
    expect((await mailTo(tom.email)).at(-1)!.subject).toBe(
      "You're still Margaret's trusted contact",
    );
    expect((await mailTo(sarah.email)).some((m) => m.subject.startsWith("You're still"))).toBe(
      false,
    );
    expect((await keepInTouch(later(321), [planId])).reminded).toBe(0);
  });
});
