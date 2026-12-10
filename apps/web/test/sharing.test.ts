/**
 * Who sees what, set a chapter at a time: only the planner, only that chapter, never after a death,
 * and each entry still free to differ afterwards. And changing only who sees an entry never counts
 * as checking it.
 */
import { describe, expect, it } from "vitest";
import { pg } from "../src/server/db";
import { acceptInvitation, invite } from "../src/server/plan/circle";
import { addItem, getItem, listItems, shareSection, updateItem } from "../src/server/plan/items";
import { inviteToken, open, person, planFor } from "./world";

async function family() {
  const mom = await person("Margaret");
  const p = await planFor(mom);
  const sarah = await person("Sarah");
  await invite(p, true, { name: "Sarah", email: sarah.email, role: "helper" });
  await acceptInvitation(await inviteToken(sarah.email), sarah);
  // An established helper: a new one waits a week for money and property (safeguards.test.ts).
  await pg()`update afterword.members set accepted_at = now() - interval '30 days'
             where plan_id = ${p.plan.id} and role = 'helper'`;
  const bank = (await addItem(p, { kind: "bank_account", values: { bank: "First Federal" } })).item;
  const life = (await addItem(p, { kind: "life_insurance", values: { insurer: "MetLife" } })).item;
  const doctor = (await addItem(p, { kind: "doctor", values: { name: "Dr. Lee" } })).item;
  return { mom, sarah, planId: p.plan.id, bank, life, doctor };
}

const toCircle = { now: "circle", after: "circle", people: [], incapacity: true };

describe("sharing a whole chapter", () => {
  it("changes every entry in that chapter and nothing else", async () => {
    const f = await family();
    const mp = await open(f.mom, f.planId);
    expect(await shareSection(mp, "money", toCircle)).toBe(2);
    expect((await getItem(mp, f.bank.id)).sharing).toMatchObject(toCircle);
    expect((await getItem(mp, f.life.id)).sharing).toMatchObject(toCircle);
    // Another chapter keeps its own.
    expect((await getItem(mp, f.doctor.id)).sharing.now).toBe("helpers");
    // Sarah, a helper, now sees the money chapter.
    const seen = (await listItems(await open(f.sarah, f.planId))).map((i) => i.id);
    expect(seen).toEqual(expect.arrayContaining([f.bank.id, f.life.id]));
    // And each entry can still differ.
    await updateItem(await open(f.mom, f.planId), f.life.id, {
      sharing: { now: "me", after: "executor", people: [], incapacity: false },
    });
    expect((await getItem(await open(f.mom, f.planId), f.life.id)).sharing.now).toBe("me");
    expect((await getItem(await open(f.mom, f.planId), f.bank.id)).sharing.now).toBe("circle");
    const [e] = await pg()<{ detail: { entries: number } }[]>`
      select detail from afterword.events where plan_id = ${f.planId} and action = 'section.shared'`;
    expect(e!.detail.entries).toBe(2);
  });

  it("is the planner's alone, for a real chapter, with a real choice, never after a death", async () => {
    const f = await family();
    await expect(
      shareSection(await open(f.sarah, f.planId), "money", toCircle),
    ).rejects.toMatchObject({ code: "planner_only" });
    const mp = await open(f.mom, f.planId);
    await expect(shareSection(mp, "nowhere", toCircle)).rejects.toMatchObject({
      code: "not_found",
    });
    await expect(shareSection(mp, "money", { now: "everyone" })).rejects.toMatchObject({
      code: "bad_sharing",
    });
    await pg()`update afterword.plans set release_state = 'death', released_at = now() where id = ${f.planId}`;
    await expect(
      shareSection(await open(f.mom, f.planId), "money", toCircle),
    ).rejects.toMatchObject({ code: "kept" });
  });
});

describe("changing who sees an entry", () => {
  it("leaves an entry that needs checking still needing it", async () => {
    const f = await family();
    const mp = await open(f.mom, f.planId);
    const draft = (await addItem(mp, { kind: "pet", values: { name: "Biscuit" }, status: "draft" }))
      .item;
    expect(draft.status).toBe("draft");
    await updateItem(mp, draft.id, { sharing: toCircle });
    expect((await getItem(await open(f.mom, f.planId), draft.id)).status).toBe("draft");
    await shareSection(await open(f.mom, f.planId), "people", toCircle);
    expect((await getItem(await open(f.mom, f.planId), draft.id)).status).toBe("draft");
    // Changing what it says, on the site, is what checks it.
    await updateItem(await open(f.mom, f.planId), draft.id, { values: { name: "Biscuit Ellis" } });
    expect((await getItem(await open(f.mom, f.planId), draft.id)).status).toBe("done");
  });
});
