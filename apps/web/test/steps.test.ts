/**
 * "Make it count" progress: the person's own report of each step, sealed with the entry, set only
 * by a person who may change the entry, on the site, and never after a death.
 */
import { describe, expect, it } from "vitest";
import { pg } from "../src/server/db";
import { homeState, openPlan, setHomeState } from "../src/server/plan/access";
import { acceptInvitation, invite } from "../src/server/plan/circle";
import { addItem } from "../src/server/plan/items";
import { entrySteps, setStep, stepsOf } from "../src/server/plan/steps";
import { inviteToken, open, person, planFor } from "./world";

async function family() {
  const mom = await person("Margaret");
  const p = await planFor(mom);
  const will = (await addItem(p, { kind: "will", values: { where: "The safe" } })).item;
  const doctor = (await addItem(p, { kind: "doctor", values: { name: "Dr. Lee" } })).item;
  const sarah = await person("Sarah");
  await invite(p, true, { name: "Sarah", email: sarah.email, role: "helper" });
  await acceptInvitation(await inviteToken(sarah.email), sarah);
  const tom = await person("Tom");
  await invite(p, true, { name: "Tom", email: tom.email, role: "trusted" });
  await acceptInvitation(await inviteToken(tom.email), tom);
  return { mom, sarah, tom, planId: p.plan.id, will, doctor };
}

describe("make it count", () => {
  it("keeps the person's report of each step, sealed", async () => {
    const f = await family();
    const mp = await open(f.mom, f.planId);
    await setStep(mp, f.will.id, "witnesses", { status: "done", on: "2026-05-03" });
    await setStep(mp, f.will.id, "notary", { status: "not_needed" });
    expect(await stepsOf(await open(f.mom, f.planId), f.will.id)).toEqual({
      witnesses: "done:2026-05-03",
      notary: "not_needed",
    });
    const [row] = await pg()<{ steps_sealed: string }[]>`
      select steps_sealed from afterword.items where id = ${f.will.id}`;
    expect(row!.steps_sealed).not.toContain("witnesses");
    const events = await pg()<{ action: string; detail: unknown }[]>`
      select action, detail from afterword.events where plan_id = ${f.planId} and action = 'item.steps_changed'`;
    expect(events).toHaveLength(2);
    expect(JSON.stringify(events)).not.toContain("witnesses");
    // Undone, it's gone.
    await setStep(await open(f.mom, f.planId), f.will.id, "witnesses", { status: "not_started" });
    expect(await stepsOf(await open(f.mom, f.planId), f.will.id)).toEqual({ notary: "not_needed" });
  });

  it("counts where each entry stands, in chapter order, for what this person can see", async () => {
    const f = await family();
    const mp = await open(f.mom, f.planId);
    // Added after the will, but My people comes before Legal papers.
    const pet = (await addItem(mp, { kind: "pet", values: { name: "Biscuit" } })).item;
    await setStep(mp, f.will.id, "witnesses", { status: "done", on: "2026-05-03" });
    await setStep(mp, f.will.id, "notary", { status: "not_needed" });
    const rows = await entrySteps(await open(f.mom, f.planId));
    expect(rows.map((r) => [r.itemId, r.done, r.of])).toEqual([
      [pet.id, 0, 3],
      [f.will.id, 2, 7],
    ]);
    expect(rows[1]!.next).toMatch(/^Have a lawyer write it/);
    // Every step done or not needed: nothing is next.
    for (const step of ["choose_form", "sign", "store_original", "copies", "review"]) {
      await setStep(mp, f.will.id, step, { status: "done", on: "2026-05-04" });
    }
    const [, will] = await entrySteps(await open(f.mom, f.planId));
    expect(will).toMatchObject({ done: 7, of: 7, next: null });
    // Tom sees the pet (shared with the circle from the start), not the will: only the pet counts.
    expect((await entrySteps(await open(f.tom, f.planId))).map((r) => r.itemId)).toEqual([pet.id]);
  });

  it("takes only real steps, and 'not needed' only where a step allows it", async () => {
    const f = await family();
    const mp = await open(f.mom, f.planId);
    await expect(setStep(mp, f.will.id, "sign", { status: "not_needed" })).rejects.toMatchObject({
      code: "bad_step",
    });
    await expect(
      setStep(mp, f.will.id, "dance", { status: "done", on: "2026-01-01" }),
    ).rejects.toMatchObject({ code: "not_found" });
    await expect(
      setStep(mp, f.doctor.id, "sign", { status: "done", on: "2026-01-01" }),
    ).rejects.toMatchObject({ code: "not_found" });
  });

  it("is set by people who may change the entry, never by an assistant, never after a death", async () => {
    const f = await family();
    // A helper may change what they can see, steps included (the will is shared with helpers).
    await setStep(await open(f.sarah, f.planId), f.will.id, "sign", {
      status: "done",
      on: "2026-01-01",
    });
    // A trusted contact sees nothing of it now, so can't mark anything.
    await expect(
      setStep(await open(f.tom, f.planId), f.will.id, "sign", { status: "done", on: "2026-01-01" }),
    ).rejects.toMatchObject({ code: "not_found" });
    const claude = {
      id: "grant:og_test",
      label: "Claude",
      via: "assistant" as const,
      userId: f.mom.id,
    };
    await expect(
      setStep(await openPlan(claude, f.mom.id, f.planId), f.will.id, "sign", {
        status: "done",
        on: "2026-01-01",
      }),
    ).rejects.toMatchObject({ code: "person_only" });
    await pg()`update afterword.plans set release_state = 'death', released_at = now() where id = ${f.planId}`;
    await expect(
      setStep(await open(f.mom, f.planId), f.will.id, "sign", { status: "done", on: "2026-01-01" }),
    ).rejects.toMatchObject({ code: "kept" });
  });
});

describe("the plan's state", () => {
  it("is said by the planner alone, from the list, and can be cleared", async () => {
    const f = await family();
    await setHomeState(await open(f.mom, f.planId), "KY");
    const mp = await open(f.mom, f.planId);
    expect(homeState(mp)).toBe("KY");
    // Nothing else may stand in for a state.
    await expect(setHomeState(mp, "Kentucky")).rejects.toMatchObject({ code: "bad_state" });
    await expect(setHomeState(mp, "ky")).rejects.toMatchObject({ code: "bad_state" });
    // A helper can change entries, but not where the plan's rules come from.
    await expect(setHomeState(await open(f.sarah, f.planId), "TX")).rejects.toMatchObject({
      code: "planner_only",
    });
    expect(homeState(await open(f.mom, f.planId))).toBe("KY");
    await setHomeState(await open(f.mom, f.planId), null);
    expect(homeState(await open(f.mom, f.planId))).toBeNull();
    const events = await pg()<{ action: string }[]>`
      select action from afterword.events where plan_id = ${f.planId} and action = 'plan.state_set'`;
    expect(events).toHaveLength(2);
  });

  it("reads a value that isn't a state as unknown, and is kept after a death", async () => {
    const f = await family();
    await pg()`update afterword.plans set home_state = 'Narnia' where id = ${f.planId}`;
    expect(homeState(await open(f.mom, f.planId))).toBeNull();
    await pg()`update afterword.plans set release_state = 'death', released_at = now() where id = ${f.planId}`;
    await expect(setHomeState(await open(f.mom, f.planId), "OH")).rejects.toMatchObject({
      code: "kept",
    });
  });
});
