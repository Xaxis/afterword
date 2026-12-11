/**
 * What to do now, after a death: built from the plan for each reader, from the entries they can
 * see, with tasks the family can take on and mark done for each other. Only once a plan is
 * passed on, and never for its planner.
 */
import { describe, expect, it } from "vitest";
import { pg } from "../src/server/db";
import { markTask, tasksNow } from "../src/server/plan/after";
import { acceptInvitation, invite, listMembers } from "../src/server/plan/circle";
import { addItem } from "../src/server/plan/items";
import { inviteToken, open, person, planFor } from "./world";

async function passedOn() {
  const mom = await person("June");
  const p = await planFor(mom, "June Ellis Parker");
  const tom = await person("Tom");
  await invite(p, true, { name: "Tom", email: tom.email, role: "trusted", executor: true });
  await acceptInvitation(await inviteToken(tom.email), tom);
  const sarah = await person("Sarah");
  await invite(await open(mom, p.plan.id), true, {
    name: "Sarah",
    email: sarah.email,
    role: "trusted",
  });
  await acceptInvitation(await inviteToken(sarah.email), sarah);
  const mine = await open(mom, p.plan.id);
  // The bank account goes to the executor; the funeral wishes to everyone.
  const bank = (await addItem(mine, { kind: "bank_account", values: { bank: "First Federal" } }))
    .item;
  await addItem(mine, {
    kind: "funeral",
    values: { body: "Burial", funeral_home: "Hartley & Sons" },
  });
  return { mom, tom, sarah, planId: p.plan.id, bank };
}

describe("what to do now", () => {
  it("waits for the plan to be passed on, and is never the planner's", async () => {
    const f = await passedOn();
    await expect(tasksNow(await open(f.tom, f.planId))).rejects.toMatchObject({
      code: "not_after",
    });
    await pg()`update afterword.plans set release_state = 'death', released_at = now() where id = ${f.planId}`;
    await expect(tasksNow(await open(f.mom, f.planId))).rejects.toMatchObject({
      code: "not_after",
    });
  });

  it("is built from what each person can see, and shared as the family works through it", async () => {
    const f = await passedOn();
    await pg()`update afterword.plans set release_state = 'death', released_at = now() where id = ${f.planId}`;
    const forTom = await tasksNow(await open(f.tom, f.planId));
    const forSarah = await tasksNow(await open(f.sarah, f.planId));
    expect(forTom.find((t) => t.key === "funeral")!.title).toBe("Call Hartley & Sons");
    // The executor sees the bank's task; Sarah, who doesn't receive it, doesn't.
    expect(forTom.map((t) => t.key)).toContain(`acct:${f.bank.id}`);
    expect(forSarah.map((t) => t.key)).not.toContain(`acct:${f.bank.id}`);
    await expect(
      markTask(await open(f.sarah, f.planId), `acct:${f.bank.id}`, "done"),
    ).rejects.toMatchObject({ status: 404 });

    // Sarah takes on Social Security and does it; Tom sees both.
    await markTask(await open(f.sarah, f.planId), "ssa", "claim");
    let ssa = (await tasksNow(await open(f.tom, f.planId))).find((t) => t.key === "ssa")!;
    expect(ssa.claimedBy).toBe("Sarah");
    expect(ssa.mine).toBe(false);
    await markTask(await open(f.sarah, f.planId), "ssa", "done");
    ssa = (await tasksNow(await open(f.tom, f.planId))).find((t) => t.key === "ssa")!;
    expect(ssa.doneBy).toBe("Sarah");
    expect(ssa.doneAt).toBeInstanceOf(Date);
    await markTask(await open(f.tom, f.planId), "ssa", "undone");
    ssa = (await tasksNow(await open(f.sarah, f.planId))).find((t) => t.key === "ssa")!;
    expect(ssa.doneBy).toBeNull();
    // Nothing from the plan is kept with the marks.
    const rows = await pg()<{ key: string }[]>`
      select key from afterword.after_tasks where plan_id = ${f.planId}`;
    expect(rows.map((r) => r.key)).toEqual(["ssa"]);
    expect((await listMembers(await open(f.tom, f.planId))).length).toBe(3);
  });
});
