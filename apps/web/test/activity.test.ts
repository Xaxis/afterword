/**
 * What others have done in a plan, for its planner (research 03, section 5.4): views recorded,
 * a page of the last 30 days, and a weekly note in counts only.
 */
import { describe, expect, it } from "vitest";
import { pg } from "../src/server/db";
import { activity, noteViewed } from "../src/server/plan/activity";
import { acceptInvitation, invite } from "../src/server/plan/circle";
import { addItem, updateItem } from "../src/server/plan/items";
import { pauseChanges } from "../src/server/plan/safeguards";
import { keepInTouch } from "../src/server/plan/touch";
import { inviteToken, mailTo, open, person, planFor } from "./world";

async function family() {
  const mom = await person("Margaret");
  const p = await planFor(mom);
  const doctor = (await addItem(p, { kind: "doctor", values: { name: "Dr. Lee" } })).item;
  const sarah = await person("Sarah");
  await invite(p, true, { name: "Sarah Ellis", email: sarah.email, role: "helper" });
  await acceptInvitation(await inviteToken(sarah.email), sarah);
  const tom = await person("Tom");
  await invite(p, true, { name: "Tom Ellis", email: tom.email, role: "trusted" });
  await acceptInvitation(await inviteToken(tom.email), tom);
  return { mom, sarah, tom, planId: p.plan.id, doctor };
}

const viewed = async (planId: string) =>
  (
    await pg()<{ n: number }[]>`
      select count(*)::int as n from afterword.events where plan_id = ${planId} and action = 'item.viewed'`
  )[0]!.n;

describe("what others have done", () => {
  it("records others opening an entry, once an hour, and never the planner", async () => {
    const f = await family();
    await noteViewed(await open(f.sarah, f.planId), f.doctor.id);
    await noteViewed(await open(f.sarah, f.planId), f.doctor.id);
    await noteViewed(await open(f.mom, f.planId), f.doctor.id);
    expect(await viewed(f.planId)).toBe(1);
  });

  it("shows the planner, alone, who did what, in words, and never who asked for a pause", async () => {
    const f = await family();
    const sp = await open(f.sarah, f.planId);
    await noteViewed(sp, f.doctor.id);
    await updateItem(sp, f.doctor.id, { values: { name: "Dr. Lee", phone: "918-555-0100" } });
    await pauseChanges(await open(f.tom, f.planId));
    const days = await activity(await open(f.mom, f.planId));
    expect(days).toHaveLength(1);
    const lines = days[0]!.lines.map((l) => `${l.who} ${l.what}`);
    expect(lines).toContain("Sarah Ellis looked at Doctor: Dr. Lee");
    expect(lines).toContain("Sarah Ellis changed Doctor: Dr. Lee");
    // Tom joined, and that shows; that he asked for a pause never does.
    expect(lines.filter((l) => l.startsWith("Tom"))).toEqual(["Tom Ellis joined your circle"]);
    expect(lines.join(" ")).not.toMatch(/pause|worried/);
    // The planner's own changes aren't listed.
    expect(lines.some((l) => l.startsWith("you"))).toBe(false);
    await expect(activity(await open(f.sarah, f.planId))).rejects.toMatchObject({ status: 403 });
  });

  it("sends a weekly note when someone else did something, in counts, with nothing from the plan", async () => {
    const f = await family();
    expect((await keepInTouch(new Date(), [f.planId])).digests).toBe(1);
    // Joining counts; then a quiet week sends nothing.
    expect((await keepInTouch(new Date(Date.now() + 8 * 86_400_000), [f.planId])).digests).toBe(0);
    // A week on, Sarah looks and changes something.
    await pg()`update afterword.plans set digest_sent_at = now() - interval '8 days' where id = ${f.planId}`;
    const sp = await open(f.sarah, f.planId);
    await noteViewed(sp, f.doctor.id);
    await updateItem(sp, f.doctor.id, { values: { name: "Dr. Lee", phone: "918-555-0100" } });
    expect((await keepInTouch(new Date(), [f.planId])).digests).toBe(1);
    const note = (await mailTo(f.mom.email)).at(-1)!;
    expect(note.subject).toBe("What happened in your plan this week");
    // The week since the last note: Sarah and Tom joined in it too.
    expect(note.text).toContain(
      "Sarah Ellis joined your circle, looked at 1 entry and made 1 change.",
    );
    expect(note.text).toContain("Tom Ellis joined your circle.");
    expect(note.text).not.toContain("Dr. Lee");
    expect(note.text).toContain(`/plan/${f.planId}/activity`);
  });
});
