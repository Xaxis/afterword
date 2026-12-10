/**
 * Paying for Afterword (billing.ts), against a fake Admission: Free's limits stop adding past them
 * and nothing else; Keeper lifts them; the planner's account decides for everyone in the plan;
 * billing stops after a death; and when Admission can't be reached, nobody is stopped.
 */
import sharp from "sharp";
import { afterEach, describe, expect, it } from "vitest";
import { Admission } from "../src/server/admission-client";
import { admission, keeperPrice, money, planSummary, swapAdmission } from "../src/server/billing";
import { pg } from "../src/server/db";
import { acceptInvitation, invite } from "../src/server/plan/circle";
import { addEntryFile } from "../src/server/plan/entry-files";
import { addItem } from "../src/server/plan/items";
import { finishNote, getNote, readNote, startNote } from "../src/server/plan/notes";
import { confirmReport, makeReport, runRelease } from "../src/server/plan/release";
import { FAKE_KEY, type FakeAdmission, fakeAdmission } from "./fake-admission";
import { inviteToken, open, person, planFor } from "./world";

const DAY = 86_400_000;

function billed(free?: NonNullable<Parameters<typeof fakeAdmission>[0]>["free"]): FakeAdmission {
  const fake = fakeAdmission({ free });
  swapAdmission(
    new Admission({ key: FAKE_KEY, baseUrl: "https://admission.test", fetch: fake.fetch }),
  );
  return fake;
}

afterEach(() => swapAdmission(undefined));

async function planner() {
  const mom = await person("Margaret");
  const p = await planFor(mom);
  return { mom, planId: p.plan.id };
}

const someone = async (i: number) => {
  const u = await person(`Friend${i}`);
  return { name: `Friend ${i}`, email: u.email, role: "trusted" as const };
};

describe("billing", () => {
  it("lets a Free circle reach 3, then asks for Keeper, which has room for everyone", async () => {
    const fake = billed();
    const { mom, planId } = await planner();
    for (let i = 1; i <= 3; i++) await invite(await open(mom, planId), true, await someone(i));
    await expect(invite(await open(mom, planId), true, await someone(4))).rejects.toMatchObject({
      status: 402,
      code: "limit",
      message: expect.stringContaining("room for 3 people in your circle"),
    });
    await fake.subscribe(mom.id);
    await admission()!.forget(mom.id); // as coming back from Checkout does
    await invite(await open(mom, planId), true, await someone(4));
    const [n] = await pg()<{ n: number }[]>`
      select count(*)::int as n from afterword.members where plan_id = ${planId} and role <> 'planner'`;
    expect(n!.n).toBe(4);
  });

  it("follows the planner's account when a helper invites, and says so in their words", async () => {
    billed({ circle: 1 });
    const { mom, planId } = await planner();
    const sarah = await person("Sarah");
    await invite(await open(mom, planId), true, {
      name: "Sarah",
      email: sarah.email,
      role: "helper",
    });
    await acceptInvitation(await inviteToken(sarah.email), sarah);
    await expect(invite(await open(sarah, planId), true, await someone(9))).rejects.toMatchObject({
      code: "limit",
      message: expect.stringContaining("Margaret's plan is on Free"),
    });
  });

  it("keeps 3 letters on Free, and stops only the next one, from any path", async () => {
    billed();
    const { mom, planId } = await planner();
    for (let i = 1; i <= 3; i++) {
      await addItem(await open(mom, planId), {
        kind: "letter",
        values: { to: `Grandchild ${i}`, body: "With love" },
      });
    }
    await expect(
      addItem(await open(mom, planId), { kind: "letter", values: { to: "Jamie", body: "Hi" } }),
    ).rejects.toMatchObject({ code: "limit", message: expect.stringContaining("keeps 3 letters") });
    // Anything else still goes in.
    await addItem(await open(mom, planId), { kind: "doctor", values: { name: "Dr. Lee" } });
  });

  it("holds papers and photos to the plan's size", async () => {
    const fake = billed({ storage_mb: 0 });
    const { mom, planId } = await planner();
    const { item } = await addItem(await open(mom, planId), {
      kind: "will",
      values: { where: "The desk" },
    });
    const bytes = await sharp({
      create: { width: 300, height: 400, channels: 3, background: "#f4efe2" },
    })
      .jpeg()
      .toBuffer();
    await expect(
      addEntryFile(await open(mom, planId), item.id, { name: "Will.jpg", bytes }),
    ).rejects.toMatchObject({ code: "limit" });
    await fake.subscribe(mom.id);
    await admission()!.forget(mom.id); // as coming back from Checkout does
    await addEntryFile(await open(mom, planId), item.id, { name: "Will.jpg", bytes });
  });

  it("counts note pages read on Afterword's key, once per note, and says when they're used up", async () => {
    const fake = billed({ note_pages: 1 });
    const { mom, planId } = await planner();
    const first = await startNote(await open(mom, planId), { text: "Doctor: Dr. Lee" });
    await finishNote(await open(mom, planId), first);
    expect(await readNote(first)).toBe("ready");
    expect(fake.used(mom.id, "note_pages")).toBe(1);
    const second = await startNote(await open(mom, planId), { text: "Bank: First Federal" });
    await finishNote(await open(mom, planId), second);
    expect(await readNote(second)).toBe("failed");
    const note = await getNote(await open(mom, planId), second, new Map());
    expect(note.error).toContain("note pages on Free are used up");
    expect(fake.used(mom.id, "note_pages")).toBe(1);
  });

  it("stops billing the day a plan is passed on after a death", async () => {
    const fake = billed();
    const { mom, planId } = await planner();
    const tom = await person("Tom");
    await invite(await open(mom, planId), true, { name: "Tom", email: tom.email, role: "trusted" });
    await acceptInvitation(await inviteToken(tom.email), tom);
    const ann = await person("Ann");
    await invite(await open(mom, planId), true, { name: "Ann", email: ann.email, role: "trusted" });
    await acceptInvitation(await inviteToken(ann.email), ann);
    await pg()`update afterword.members set accepted_at = now() - interval '60 days'
               where plan_id = ${planId} and role <> 'planner'`;
    await fake.subscribe(mom.id);
    const r = await makeReport(await open(tom, planId), { kind: "death" });
    await confirmReport(await open(ann, planId), r.id);
    await runRelease(new Date(Date.now() + 8 * DAY), [planId]);
    expect(fake.erased).toEqual([{ customerId: mom.id, canceled: true }]);
    const [e] = await pg()<{ action: string }[]>`
      select action from afterword.events where plan_id = ${planId} and action = 'billing.stopped'`;
    expect(e?.action).toBe("billing.stopped");
  });

  it("stops nobody when Admission can't be reached", async () => {
    const fake = billed({ circle: 1 });
    fake.down = true;
    const { mom, planId } = await planner();
    await invite(await open(mom, planId), true, await someone(1));
    await invite(await open(mom, planId), true, await someone(2));
    expect(await planSummary(mom.id)).toBeNull();
  });

  it("tells Settings what the account is on, and Keeper's price once one is set", async () => {
    const fake = billed();
    const { mom } = await planner();
    expect(await planSummary(mom.id)).toMatchObject({
      name: "Free",
      keeper: false,
      limits: { circle: { limit: 3 }, letters: { limit: 3 }, storage_mb: { limit: 100 } },
    });
    const price = await keeperPrice();
    expect(price && money(price)).toBe("$59");
    await fake.subscribe(mom.id, { currentPeriodEnd: "2027-12-09T00:00:00.000Z" });
    // Back from Checkout, the next look asks Admission afresh.
    await admission()!.forget(mom.id);
    expect(await planSummary(mom.id)).toMatchObject({
      name: "Keeper",
      keeper: true,
      renews: "2027-12-09T00:00:00.000Z",
      paying: true,
    });
  });

  it("limits nothing when billing isn't set up, as in production today", async () => {
    swapAdmission(undefined);
    const { mom, planId } = await planner();
    for (let i = 1; i <= 4; i++) await invite(await open(mom, planId), true, await someone(i));
    expect(await planSummary(mom.id)).toBeNull();
  });
});
