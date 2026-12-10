/**
 * Letters for people outside the circle: only the planner adds an address, only to a letter; the
 * email goes out some days after a release on death and never on an incapacity one; its link opens
 * that letter and its photos and nothing else, and stops working when the plan is taken back or the
 * letter is removed.
 */
import sharp from "sharp";
import { describe, expect, it } from "vitest";
import { randomId } from "../src/server/crypto";
import { pg } from "../src/server/db";
import { acceptInvitation, invite } from "../src/server/plan/circle";
import { addEntryFile } from "../src/server/plan/entry-files";
import { addItem, removeItem } from "../src/server/plan/items";
import {
  addOutside,
  letterFile,
  listOutside,
  OUTSIDE_DELAY_DAYS,
  OUTSIDE_MAX,
  readLetter,
  removeOutside,
} from "../src/server/plan/letters";
import {
  confirmReport,
  makeReport,
  preview,
  runRelease,
  takeBackPlan,
} from "../src/server/plan/release";
import { inviteToken, mailTo, open, person, planFor } from "./world";

const DAY = 86_400_000;
const later = (days: number) => new Date(Date.now() + days * DAY);
const outsider = () => `jamie.${randomId(8).toLowerCase()}@example.com`;
const photo = () =>
  sharp({ create: { width: 200, height: 260, channels: 3, background: "#f4efe2" } })
    .jpeg()
    .toBuffer();

async function family() {
  const mom = await person("Margaret");
  const p = await planFor(mom);
  const { item: letter } = await addItem(p, {
    kind: "letter",
    values: { to: "Jamie", body: "Dear Jamie, the sky goes orange because the sun is tucking in." },
  });
  const { item: bank } = await addItem(p, {
    kind: "bank_account",
    values: { bank: "First Federal" },
  });
  const tom = await person("Tom");
  await invite(p, true, { name: "Tom", email: tom.email, role: "trusted", executor: true });
  await acceptInvitation(await inviteToken(tom.email), tom);
  const sarah = await person("Sarah");
  await invite(p, true, { name: "Sarah", email: sarah.email, role: "helper" });
  await acceptInvitation(await inviteToken(sarah.email), sarah);
  // A second trusted contact: only trusted contacts confirm a report.
  const ann = await person("Ann");
  await invite(p, true, { name: "Ann", email: ann.email, role: "trusted" });
  await acceptInvitation(await inviteToken(ann.email), ann);
  await pg()`update afterword.members set accepted_at = now() - interval '60 days'
             where plan_id = ${p.plan.id} and role <> 'planner'`;
  return { mom, tom, sarah, ann, planId: p.plan.id, letterId: letter.id, bankId: bank.id };
}

/** Tom reports, Ann confirms, and the plan's 7-day wait passes: released at `later(8)`. */
async function passOn(f: Awaited<ReturnType<typeof family>>, kind: "death" | "incapacity") {
  const r = await makeReport(await open(f.tom, f.planId), { kind });
  await confirmReport(await open(f.ann, f.planId), r.id);
  await runRelease(later(8));
  expect((await open(f.tom, f.planId)).state).toBe(kind);
}

const linkIn = (text: string) => text.match(/\/letter\/([A-Za-z0-9_-]{43})/)?.[1];

describe("letters for people outside the circle", () => {
  it("lets only the planner add an address, only to a letter, and keeps it sealed", async () => {
    const f = await family();
    const to = outsider();
    await addOutside(await open(f.mom, f.planId), f.letterId, `  ${to.toUpperCase()} `);
    expect(
      (await listOutside(await open(f.mom, f.planId), f.letterId)).map((s) => s.email),
    ).toEqual([to]);
    // The address is sealed at rest, and the record holds ids only.
    const [row] = await pg()<{ email_sealed: string }[]>`
      select email_sealed from afterword.letter_sends where item_id = ${f.letterId}`;
    expect(row!.email_sealed).not.toContain("jamie");
    const events = await pg()<{ detail: unknown }[]>`
      select detail from afterword.events where plan_id = ${f.planId} and action = 'letter.outside_added'`;
    expect(JSON.stringify(events)).not.toContain("jamie");

    const mp = await open(f.mom, f.planId);
    await expect(addOutside(mp, f.letterId, to)).rejects.toMatchObject({ code: "already" });
    await expect(addOutside(mp, f.letterId, "not an address")).rejects.toMatchObject({
      code: "bad_email",
    });
    await expect(addOutside(mp, f.bankId, outsider())).rejects.toMatchObject({
      code: "not_a_letter",
    });
    // A helper who can see the letter still can't send it outside the circle.
    await pg()`update afterword.items set sharing = sharing || '{"now":"helpers"}' where id = ${f.letterId}`;
    await expect(
      addOutside(await open(f.sarah, f.planId), f.letterId, outsider()),
    ).rejects.toMatchObject({ code: "planner_only" });
    expect(await listOutside(await open(f.sarah, f.planId), f.letterId)).toEqual([]);
    for (let i = 1; i < OUTSIDE_MAX; i++) await addOutside(mp, f.letterId, outsider());
    await expect(addOutside(mp, f.letterId, outsider())).rejects.toMatchObject({
      code: "too_many",
    });
    const [first] = await listOutside(mp, f.letterId);
    await removeOutside(mp, f.letterId, first!.id);
    expect(await listOutside(mp, f.letterId)).toHaveLength(OUTSIDE_MAX - 1);
  });

  it("emails the letter some days after a death, and its link opens that letter alone", async () => {
    const f = await family();
    const to = outsider();
    await addOutside(await open(f.mom, f.planId), f.letterId, to);
    const kept = await addEntryFile(await open(f.mom, f.planId), f.letterId, {
      name: "Jamie at four.jpg",
      bytes: await photo(),
    });
    const other = await addEntryFile(await open(f.mom, f.planId), f.bankId, {
      name: "Statement.jpg",
      bytes: await photo(),
    });
    // The planner sees where it goes before anything happens.
    const pv = await preview(await open(f.mom, f.planId));
    expect(pv.death.outside.map((o) => [o.id, o.to])).toEqual([[f.letterId, [to]]]);
    expect(pv.death.nobody.map((o) => o.id)).not.toContain(f.letterId);

    await passOn(f, "death");
    // The circle hears that letters will follow, so they can tell Jamie first.
    expect((await mailTo(f.tom.email)).at(-1)?.text).toContain("outside the circle");
    // runRelease serves every plan in the shared test database, and other test files run it with
    // dates further ahead: so judge the wait by when the letter went, whoever sent it.
    await runRelease(later(8 + OUTSIDE_DELAY_DAYS + 0.1));
    const [when] = await pg()<{ sent_at: Date; released_at: Date }[]>`
      select s.sent_at, p.released_at from afterword.letter_sends s
      join afterword.plans p on p.id = s.plan_id where s.item_id = ${f.letterId}`;
    expect(when!.sent_at.getTime() - when!.released_at.getTime()).toBeGreaterThanOrEqual(
      OUTSIDE_DELAY_DAYS * DAY,
    );
    const mails = await mailTo(to);
    expect(mails).toHaveLength(1);
    expect(mails[0]!.subject).toBe("A letter from Margaret Ellis");
    const token = linkIn(mails[0]!.text)!;
    expect(token).toBeTruthy();
    // Once only.
    await runRelease(later(8 + OUTSIDE_DELAY_DAYS + 1));
    expect(await mailTo(to)).toHaveLength(1);

    const l = await readLetter(token);
    expect(l).toMatchObject({ from: "Margaret Ellis", to: "Jamie" });
    expect(l!.body).toContain("tucking in");
    expect(l!.files.map((x) => x.id)).toEqual([kept.id]);
    expect((await letterFile(token, kept.id))?.name).toBe("Jamie at four.jpg");
    // Nothing else of the plan: not another entry's file, not a made-up link.
    expect(await letterFile(token, other.id)).toBeNull();
    expect(await readLetter("a".repeat(43))).toBeNull();
    expect(await readLetter(`${token}x`)).toBeNull();
    // The first opening is recorded, once.
    await readLetter(token);
    const opened = await pg()<{ n: number }[]>`
      select count(*)::int as n from afterword.events where plan_id = ${f.planId} and action = 'letter.opened'`;
    expect(opened[0]!.n).toBe(1);
    expect(
      (
        await pg()`select 1 from afterword.letter_sends where item_id = ${f.letterId} and opened_at is not null`
      ).count,
    ).toBe(1);
  });

  it("never sends on an incapacity release", async () => {
    const f = await family();
    const to = outsider();
    await addOutside(await open(f.mom, f.planId), f.letterId, to);
    await passOn(f, "incapacity");
    await runRelease(later(30));
    expect(await mailTo(to)).toEqual([]);
  });

  it("stops the link when the planner takes the plan back, and sends nothing for a removed letter", async () => {
    const f = await family();
    const to = outsider();
    await addOutside(await open(f.mom, f.planId), f.letterId, to);
    const { item: second } = await addItem(await open(f.mom, f.planId), {
      kind: "letter",
      values: { to: "Ruth", body: "Dear Ruth" },
    });
    const ruth = outsider();
    await addOutside(await open(f.mom, f.planId), second.id, ruth);
    await removeItem(await open(f.mom, f.planId), second.id);
    await passOn(f, "death");
    await runRelease(later(8 + OUTSIDE_DELAY_DAYS + 0.1));
    expect(await mailTo(ruth)).toEqual([]);
    const token = linkIn((await mailTo(to))[0]!.text)!;
    expect(await readLetter(token)).not.toBeNull();

    await takeBackPlan(await open(f.mom, f.planId), true);
    expect(await readLetter(token)).toBeNull();
    const rows = await pg()<{ sent_at: Date | null; link_hash: string | null }[]>`
      select sent_at, link_hash from afterword.letter_sends where item_id = ${f.letterId}`;
    expect(rows.map((r) => ({ ...r }))).toEqual([{ sent_at: null, link_hash: null }]);
  });
});
