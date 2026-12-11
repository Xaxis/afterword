/**
 * A plan started for someone else: a son sets one up for his mother, he and the helpers he brings
 * in build it, nothing in it can be passed on, and the trusted contacts and every decision about
 * who sees and receives what wait for her. Then she takes it over, and it is hers.
 */
import { describe, expect, it } from "vitest";
import { pg } from "../src/server/db";
import { createPlanFor } from "../src/server/plan/access";
import {
  acceptInvitation,
  changeTakeOverEmail,
  invite,
  inviteToTakeOver,
  listMembers,
  takeOverOffer,
} from "../src/server/plan/circle";
import { addItem, listItems } from "../src/server/plan/items";
import { makeReport } from "../src/server/plan/release";
import { inviteToken, mailTo, open, person, planFor, siteActor } from "./world";

async function startedForJune() {
  const tom = await person("Tom");
  const june = await person("June");
  const planId = await createPlanFor(siteActor(tom), tom, {
    name: "June Ellis Parker",
    email: june.email,
    relationship: "my mother",
  });
  return { tom, june, planId };
}

describe("a plan started for someone else", () => {
  it("is built by its helpers, and can't be passed on before she takes it over", async () => {
    const { tom, june, planId } = await startedForJune();
    const asTom = await open(tom, planId);
    expect(asTom.isPlanner).toBe(false);
    expect(asTom.role).toBe("helper");
    expect(asTom.settingUp).toBe(true);
    expect(asTom.name).toBe("June Ellis Parker");
    // Nothing of hers to hold back from the person setting it up.
    expect(asTom.viewer.settling).toBe(false);
    await addItem(asTom, { kind: "bank_account", values: { bank: "First Federal" } });

    // A sister he brings in to help joins at once, and sees what he wrote.
    const sarah = await person("Sarah");
    await invite(await open(tom, planId), true, {
      name: "Sarah",
      email: sarah.email,
      role: "helper",
    });
    await acceptInvitation(await inviteToken(sarah.email), sarah);
    const asSarah = await open(sarah, planId);
    expect((await listItems(asSarah)).map((i) => i.title)).toContain("First Federal");

    // A trusted contact waits for June: no invitation goes out yet.
    const ruth = await person("Ruth");
    await invite(await open(tom, planId), true, {
      name: "Ruth",
      email: ruth.email,
      role: "trusted",
    });
    expect(await mailTo(ruth.email)).toEqual([]);
    const ruthRow = (await listMembers(await open(tom, planId))).find((m) => m.name === "Ruth")!;
    expect(ruthRow.status).toBe("waiting");

    // Nothing can be reported or passed on.
    await expect(makeReport(await open(sarah, planId), { kind: "death" })).rejects.toMatchObject({
      code: "not_taken_over",
    });
    // And June can't open it until she takes it over.
    await expect(open(june, planId)).rejects.toMatchObject({ status: 404 });
  });

  it("is hers once she takes it over: her seat, her decisions, her helpers told", async () => {
    const { tom, june, planId } = await startedForJune();
    await addItem(await open(tom, planId), { kind: "pet", values: { name: "Biscuit" } });
    expect(await takeOverOffer(await open(tom, planId))).toMatchObject({ sentAt: null });
    await inviteToTakeOver(await open(tom, planId));
    const offer = (await mailTo(june.email)).at(-1)!;
    expect(offer.subject).toBe("Tom has started a plan for you on Afterword");
    expect(offer.text).toContain("Nothing in it is passed on to anyone until you take it over");

    await acceptInvitation(await inviteToken(june.email), june);
    const asJune = await open(june, planId);
    expect(asJune.isPlanner).toBe(true);
    expect(asJune.settingUp).toBe(false);
    expect((await listItems(asJune)).map((i) => i.title)).toContain("Biscuit");
    const [plan] = await pg()<{ planner_user_id: string }[]>`
      select planner_user_id from afterword.plans where id = ${planId}`;
    expect(plan!.planner_user_id).toBe(june.id);
    // Tom is told, stays a helper, and the plan is no longer being set up for him either.
    expect((await mailTo(tom.email)).at(-1)!.subject).toBe("June has taken over June's plan");
    const asTom = await open(tom, planId);
    expect(asTom.role).toBe("helper");
    expect(asTom.settingUp).toBe(false);
    // He set it up: he isn't a new helper waiting out a first week.
    expect(asTom.viewer.settling).toBe(false);
    // The link works once.
    await expect(acceptInvitation(await inviteToken(june.email), june)).rejects.toMatchObject({
      status: 404,
    });
  });

  it("is never someone's second plan of their own", async () => {
    const { tom, planId } = await startedForJune();
    const june2 = await person("June");
    await planFor(june2, "June Ellis Parker");
    // The seat was for another address; give it this June's to test the rule itself.
    await pg()`update afterword.members set email = ${june2.email}
               where plan_id = ${planId} and role = 'planner'`;
    await inviteToTakeOver(await open(tom, planId));
    await expect(acceptInvitation(await inviteToken(june2.email), june2)).rejects.toMatchObject({
      code: "has_plan",
    });
  });

  it("refuses the starter's own address for the person it's about", async () => {
    const tom = await person("Tom");
    await expect(
      createPlanFor(siteActor(tom), tom, { name: "June", email: tom.email }),
    ).rejects.toMatchObject({ code: "own_email" });
  });
  it("lets the son correct her address before she takes it over, and the old invitation stops", async () => {
    const { tom, planId } = await startedForJune();
    await inviteToTakeOver(await open(tom, planId));
    const wrong = (await takeOverOffer(await open(tom, planId)))!.email;
    const oldToken = await inviteToken(wrong);
    // Not his own address: the plan has to reach her.
    await expect(changeTakeOverEmail(await open(tom, planId), tom.email)).rejects.toMatchObject({
      code: "own_email",
    });
    await expect(
      changeTakeOverEmail(await open(tom, planId), "not an address"),
    ).rejects.toMatchObject({ code: "bad_email" });
    const june = await person("Junie");
    await changeTakeOverEmail(await open(tom, planId), june.email.toUpperCase());
    const offer = (await takeOverOffer(await open(tom, planId)))!;
    expect(offer).toEqual({ email: june.email, sentAt: null });
    // The invitation that went to the old address no longer opens anything.
    await expect(acceptInvitation(oldToken, await person("Someone"))).rejects.toThrow();
    await inviteToTakeOver(await open(tom, planId));
    await acceptInvitation(await inviteToken(june.email), june);
    expect((await open(june, planId)).isPlanner).toBe(true);
    // Once it's hers, nobody else changes where it's sent.
    await expect(
      changeTakeOverEmail(await open(tom, planId), "x@example.com"),
    ).rejects.toMatchObject({ code: "not_setting_up" });
  });
});
