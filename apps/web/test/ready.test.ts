/**
 * Whether a plan could reach the family: money and property go to "my executor" by default, so
 * with nobody marked they'd reach nobody; a death needs two trusted contacts, one to tell and one
 * to confirm. The planner is shown what only she can put in place.
 */
import { describe, expect, it } from "vitest";
import { acceptInvitation, changeMember, invite, listMembers } from "../src/server/plan/circle";
import { addItem } from "../src/server/plan/items";
import { readiness } from "../src/server/plan/ready";
import { inviteToken, open, person, planFor } from "./world";

describe("a plan that could reach the family", () => {
  it("names the executor missing, suggests the one her will names, and counts what reaches nobody", async () => {
    const mom = await person("June");
    const p = await planFor(mom, "June Ellis Parker");
    await addItem(p, { kind: "bank_account", values: { bank: "First Federal" } });
    await addItem(p, { kind: "will", values: { where: "The desk", executor: "Tom Parker" } });
    let r = (await readiness(await open(mom, p.plan.id)))!;
    expect(r).toMatchObject({ executor: false, toExecutor: 1, trusted: 0, people: 0 });
    expect(r.willExecutor).toBe("Tom Parker");

    const tom = await person("Tom");
    await invite(await open(mom, p.plan.id), true, {
      name: "Tom Parker",
      email: tom.email,
      role: "trusted",
    });
    await acceptInvitation(await inviteToken(tom.email), tom);
    r = (await readiness(await open(mom, p.plan.id)))!;
    const tomId = (await listMembers(await open(mom, p.plan.id))).find(
      (m) => m.name === "Tom Parker",
    )!.id;
    expect(r.willNames).toEqual({ memberId: tomId, name: "Tom Parker" });
    expect(r.trusted).toBe(1);
    // The bank account is for the executor: with nobody marked, it reaches nobody.
    expect(r.nobody).toBeGreaterThanOrEqual(1);

    await changeMember(await open(mom, p.plan.id), true, tomId, {
      role: "trusted",
      executor: true,
    });
    r = (await readiness(await open(mom, p.plan.id)))!;
    expect(r.executor).toBe(true);
    expect(r.nobody).toBe(0);
  });

  it("is only the planner's to see, and only while the plan is hers to change", async () => {
    const mom = await person("June");
    const p = await planFor(mom);
    const sarah = await person("Sarah");
    await invite(p, true, { name: "Sarah", email: sarah.email, role: "helper" });
    await acceptInvitation(await inviteToken(sarah.email), sarah);
    expect(await readiness(await open(sarah, p.plan.id))).toBeNull();
  });
});
