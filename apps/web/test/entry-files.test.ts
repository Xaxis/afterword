/**
 * Papers and photos kept with an entry follow the entry: sealed at rest, seen by whoever may see
 * the entry, changed by whoever may change it, passed on with it, and deleted for good (bytes and
 * all) 30 days after they're removed.
 */
import { readdir, readFile } from "node:fs/promises";
import sharp from "sharp";
import { describe, expect, it } from "vitest";
import { pg } from "../src/server/db";
import { acceptInvitation, invite } from "../src/server/plan/circle";
import {
  addEntryFile,
  entryFile,
  entryFileNames,
  listEntryFiles,
  removeEntryFile,
  restoreEntryFile,
  sweepEntryFiles,
} from "../src/server/plan/entry-files";
import { addItem, removeItem } from "../src/server/plan/items";
import { confirmReport, makeReport, runRelease } from "../src/server/plan/release";
import { inviteToken, open, person, planFor } from "./world";

const photo = () =>
  sharp({ create: { width: 300, height: 400, channels: 3, background: "#f4efe2" } })
    .jpeg()
    .toBuffer();
const stored = (planId: string, fileId: string) =>
  readFile(`${process.env.STORAGE_DIR}/${planId}/${fileId}`);

async function family() {
  const mom = await person("Margaret");
  const p = await planFor(mom);
  const sarah = await person("Sarah");
  await invite(p, true, { name: "Sarah", email: sarah.email, role: "helper" });
  await acceptInvitation(await inviteToken(sarah.email), sarah);
  const tom = await person("Tom");
  await invite(p, true, { name: "Tom", email: tom.email, role: "trusted", executor: true });
  await acceptInvitation(await inviteToken(tom.email), tom);
  // An established circle, long enough in it to confirm a report.
  await pg()`update afterword.members set accepted_at = now() - interval '60 days'
             where plan_id = ${p.plan.id} and role <> 'planner'`;
  return { mom, sarah, tom, p, planId: p.plan.id };
}

describe("papers and photos on an entry", () => {
  it("keeps a photo sealed, and gives it back only as it was", async () => {
    const { mom, planId } = await family();
    const { item } = await addItem(await open(mom, planId), {
      kind: "will",
      values: { where: "The fireproof box in the hall closet" },
    });
    const bytes = await photo();
    const f = await addEntryFile(await open(mom, planId), item.id, {
      name: "Will, page 1.jpg",
      bytes,
    });
    expect(f).toMatchObject({ name: "Will, page 1.jpg", mime: "image/jpeg", size: bytes.length });
    // At rest it is neither the photo nor anything that looks like one.
    const box = await stored(planId, f.id);
    expect(box.includes(bytes.subarray(0, 64))).toBe(false);
    expect(box.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]))).toBe(false);
    const back = await entryFile(await open(mom, planId), item.id, f.id);
    expect(back.bytes.equals(bytes)).toBe(true);
    expect((await entryFileNames(await open(mom, planId), [item.id])).get(item.id)).toEqual([
      "Will, page 1.jpg",
    ]);
  });

  it("takes only photos and PDFs, and only from people who may change the entry", async () => {
    const { mom, sarah, tom, planId } = await family();
    const { item } = await addItem(await open(mom, planId), {
      kind: "doctor",
      values: { name: "Dr. Amy Ruiz" },
      sharing: { now: "circle", after: "circle", people: [], incapacity: true },
    });
    await expect(
      addEntryFile(await open(mom, planId), item.id, {
        name: "a.txt",
        bytes: Buffer.from("password: x"),
      }),
    ).rejects.toMatchObject({ code: "bad_file" });
    await expect(
      addEntryFile(await open(mom, planId), item.id, {
        name: "big.jpg",
        bytes: Buffer.concat([await photo(), Buffer.alloc(5 * 1024 * 1024)]),
      }),
    ).rejects.toMatchObject({ code: "too_big" });
    // A helper may add to what's shared with helpers; a trusted contact can only look.
    const f = await addEntryFile(await open(sarah, planId), item.id, {
      name: "card.jpg",
      bytes: await photo(),
    });
    expect((await listEntryFiles(await open(tom, planId), item.id)).map((x) => x.id)).toEqual([
      f.id,
    ]);
    await expect(
      addEntryFile(await open(tom, planId), item.id, { name: "x.jpg", bytes: await photo() }),
    ).rejects.toMatchObject({ code: "read_only" });
    await expect(removeEntryFile(await open(tom, planId), item.id, f.id)).rejects.toMatchObject({
      code: "read_only",
    });
  });

  it("shows nobody the files of an entry they can't see", async () => {
    const { mom, sarah, planId } = await family();
    const { item } = await addItem(await open(mom, planId), {
      kind: "life_insurance",
      values: { insurer: "Mutual of Omaha" },
      sharing: { now: "me", after: "executor", people: [], incapacity: false },
    });
    const f = await addEntryFile(await open(mom, planId), item.id, {
      name: "policy.jpg",
      bytes: await photo(),
    });
    await expect(listEntryFiles(await open(sarah, planId), item.id)).rejects.toMatchObject({
      code: "not_found",
    });
    await expect(entryFile(await open(sarah, planId), item.id, f.id)).rejects.toMatchObject({
      code: "not_found",
    });
    // A file id from another entry doesn't open through this one.
    const { item: other } = await addItem(await open(mom, planId), {
      kind: "doctor",
      values: { name: "Dr. Lee" },
      sharing: { now: "circle", after: "circle", people: [], incapacity: true },
    });
    await expect(entryFile(await open(sarah, planId), other.id, f.id)).rejects.toMatchObject({
      code: "not_found",
    });
  });

  it("can be brought back for 30 days, then is gone for good, bytes and all", async () => {
    const { mom, planId } = await family();
    const { item } = await addItem(await open(mom, planId), {
      kind: "will",
      values: { where: "Desk" },
    });
    const f = await addEntryFile(await open(mom, planId), item.id, {
      name: "w.jpg",
      bytes: await photo(),
    });
    expect(await removeEntryFile(await open(mom, planId), item.id, f.id)).toBe("w.jpg");
    expect(await listEntryFiles(await open(mom, planId), item.id)).toEqual([]);
    expect(await restoreEntryFile(await open(mom, planId), item.id, f.id)).toBe("w.jpg");
    expect(await listEntryFiles(await open(mom, planId), item.id)).toHaveLength(1);

    await removeEntryFile(await open(mom, planId), item.id, f.id);
    await pg()`update afterword.files set deleted_at = now() - interval '31 days' where id = ${f.id}`;
    await expect(restoreEntryFile(await open(mom, planId), item.id, f.id)).rejects.toMatchObject({
      code: "not_found",
    });
    expect(await sweepEntryFiles()).toBeGreaterThanOrEqual(1);
    expect(await readdir(`${process.env.STORAGE_DIR}/${planId}`)).not.toContain(f.id);
    const [row] = await pg()`select id from afterword.files where id = ${f.id}`;
    expect(row).toBeUndefined();
  });

  it("goes with its entry when the entry is removed and swept", async () => {
    const { mom, planId } = await family();
    const { item } = await addItem(await open(mom, planId), {
      kind: "will",
      values: { where: "Desk" },
    });
    const f = await addEntryFile(await open(mom, planId), item.id, {
      name: "w.jpg",
      bytes: await photo(),
    });
    await removeItem(await open(mom, planId), item.id);
    await pg()`update afterword.items set deleted_at = now() - interval '31 days' where id = ${item.id}`;
    await sweepEntryFiles();
    expect(await readdir(`${process.env.STORAGE_DIR}/${planId}`)).not.toContain(f.id);
  });

  it("is passed on with its entry, and kept as it was after a death", async () => {
    const { mom, sarah, tom, planId } = await family();
    const { item } = await addItem(await open(mom, planId), {
      kind: "life_insurance",
      values: { insurer: "Mutual of Omaha" },
      sharing: { now: "me", after: "executor", people: [], incapacity: false },
    });
    const bytes = await photo();
    const f = await addEntryFile(await open(mom, planId), item.id, { name: "policy.jpg", bytes });
    await expect(listEntryFiles(await open(tom, planId), item.id)).rejects.toMatchObject({
      code: "not_found",
    });
    // Sarah reports; Tom, a trusted contact, confirms.
    const r = await makeReport(await open(sarah, planId), { kind: "death" });
    await confirmReport(await open(tom, planId), r.id);
    await runRelease(new Date(Date.now() + 30 * 86_400_000), [planId]);
    const tp = await open(tom, planId);
    expect(tp.state).toBe("death");
    expect((await entryFile(tp, item.id, f.id)).bytes.equals(bytes)).toBe(true);
    await expect(
      addEntryFile(await open(tom, planId), item.id, { name: "x.jpg", bytes }),
    ).rejects.toMatchObject({ code: "kept" });
  });
});
