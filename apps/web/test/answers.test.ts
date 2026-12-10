/**
 * "I'm not sure" beside "This doesn't apply to me", and "It's still right" on an entry: the
 * answers the plan research asked for (docs/research/01-domain.md: "Not sure" should create a
 * follow-up, not block progress; "last reviewed" should drive gentle reminders).
 */
import { progress } from "@afterword/core";
import { describe, expect, it } from "vitest";
import { pg } from "../src/server/db";
import { openPlan } from "../src/server/plan/access";
import { acceptInvitation, invite } from "../src/server/plan/circle";
import {
  addItem,
  countKinds,
  getItem,
  LOOK_AGAIN_DAYS,
  lastLooked,
  markReviewed,
  setSkipped,
  skipsOf,
} from "../src/server/plan/items";
import { inviteToken, open, person, planFor } from "./world";

async function family() {
  const mom = await person("Margaret");
  const p = await planFor(mom);
  const sarah = await person("Sarah");
  await invite(p, true, { name: "Sarah", email: sarah.email, role: "helper" });
  await acceptInvitation(await inviteToken(sarah.email), sarah);
  const tom = await person("Tom");
  await invite(p, true, { name: "Tom", email: tom.email, role: "trusted" });
  await acceptInvitation(await inviteToken(tom.email), tom);
  return { mom, sarah, tom, planId: p.plan.id };
}

const tally = async (u: Awaited<ReturnType<typeof person>>, planId: string) => {
  const p = await open(u, planId);
  return progress({ counts: await countKinds(p), ...(await skipsOf(p)) });
};

describe("I'm not sure", () => {
  it("keeps it to find out, moves on, and an entry or a later answer settles it", async () => {
    const f = await family();
    const before = await tally(f.mom, f.planId);
    await setSkipped(await open(f.mom, f.planId), "will", "not_sure");
    let t = await tally(f.mom, f.planId);
    expect(t.unsure.map((k) => k.key)).toEqual(["will"]);
    expect(t.missing.map((k) => k.key)).not.toContain("will");
    expect(t.done).toBe(before.done);
    // Found out it doesn't apply after all: counted, and no longer "not sure".
    await setSkipped(await open(f.mom, f.planId), "will", "doesnt_apply");
    t = await tally(f.mom, f.planId);
    expect(t.unsure).toEqual([]);
    expect(t.done).toBe(before.done + 1);
    // Back to not sure, then an entry settles it.
    await setSkipped(await open(f.mom, f.planId), "will", "not_sure");
    await addItem(await open(f.mom, f.planId), { kind: "will", values: { where: "The desk" } });
    t = await tally(f.mom, f.planId);
    expect(t.unsure).toEqual([]);
    expect(t.done).toBe(before.done + 1);
    const events = await pg()<{ action: string }[]>`
      select action from afterword.events where plan_id = ${f.planId} and action like 'kind.%'
      order by id`;
    expect(events.map((e) => e.action)).toEqual(["kind.unsure", "kind.skipped", "kind.unsure"]);
  });

  it("is said by the planner or a helper, never a trusted contact; undo clears it", async () => {
    const f = await family();
    await setSkipped(await open(f.sarah, f.planId), "pet", "not_sure");
    expect((await skipsOf(await open(f.mom, f.planId))).unsure.has("pet")).toBe(true);
    await expect(
      setSkipped(await open(f.tom, f.planId), "pet", "doesnt_apply"),
    ).rejects.toMatchObject({ code: "read_only" });
    await setSkipped(await open(f.mom, f.planId), "pet", "undo");
    const s = await skipsOf(await open(f.mom, f.planId));
    expect(s.unsure.has("pet")).toBe(false);
    expect(s.skipped.has("pet")).toBe(false);
  });
});

describe("answers that fit the question", () => {
  it("refuses 'doesn't apply' where it can't, and 'not sure' about your own name", async () => {
    const f = await family();
    const p = await open(f.mom, f.planId);
    await expect(setSkipped(p, "me", "doesnt_apply")).rejects.toMatchObject({ code: "bad_answer" });
    await expect(setSkipped(p, "me", "not_sure")).rejects.toMatchObject({ code: "bad_answer" });
    await expect(setSkipped(p, "contact", "doesnt_apply")).rejects.toMatchObject({
      code: "bad_answer",
    });
    await setSkipped(p, "contact", "not_sure");
    const s = await skipsOf(await open(f.mom, f.planId));
    expect(s.unsure.has("contact")).toBe(true);
    expect(s.skipped.has("me")).toBe(false);
  });
});

describe("It's still right", () => {
  it("records when someone looked, without changing the entry", async () => {
    const f = await family();
    const { item } = await addItem(await open(f.mom, f.planId), {
      kind: "doctor",
      values: { name: "Dr. Lee" },
    });
    // A year and more ago, it was last changed: worth a look again.
    await pg()`update afterword.items set updated_at = now() - interval '400 days' where id = ${item.id}`;
    const old = await getItem(await open(f.mom, f.planId), item.id);
    expect(lastLooked(old).getTime()).toBeLessThan(Date.now() - LOOK_AGAIN_DAYS * 86_400_000);
    // Sarah, a helper who can change it, looks and keeps it.
    await markReviewed(await open(f.sarah, f.planId), item.id);
    const now = await getItem(await open(f.mom, f.planId), item.id);
    expect(now.rev).toBe(old.rev);
    expect(now.values).toEqual(old.values);
    expect(now.updatedAt.getTime()).toBe(old.updatedAt.getTime());
    expect(lastLooked(now).getTime()).toBeGreaterThan(Date.now() - 60_000);
    const [e] = await pg()<{ action: string; actor_id: string }[]>`
      select action, actor_id from afterword.events where plan_id = ${f.planId} and action = 'item.reviewed'`;
    expect(e?.actor_id).toBe(`user:${f.sarah.id}`);
  });

  it("is a person's word on the site: not a trusted contact's, not an assistant's", async () => {
    const f = await family();
    const { item } = await addItem(await open(f.mom, f.planId), {
      kind: "doctor",
      values: { name: "Dr. Lee" },
    });
    await expect(markReviewed(await open(f.tom, f.planId), item.id)).rejects.toMatchObject({
      code: "not_found",
    });
    const claude = {
      id: "grant:og_test",
      label: "Claude",
      via: "assistant" as const,
      userId: f.mom.id,
    };
    await expect(
      markReviewed(await openPlan(claude, f.mom.id, f.planId), item.id),
    ).rejects.toMatchObject({ code: "person_only" });
  });
});
