/**
 * Notes are read into suggestions that a person keeps or sets aside; nothing reaches the plan
 * until they do. Files are stored encrypted, secrets never survive the reading, and only the
 * planner sees everyone's notes. Read with the stand-in reader (no model is called in tests).
 */
import { readdir, readFile } from "node:fs/promises";
import sharp from "sharp";
import { describe, expect, it } from "vitest";
import { pg } from "../src/server/db";
import { acceptInvitation, invite } from "../src/server/plan/circle";
import { listItems } from "../src/server/plan/items";
import {
  addNoteFile,
  finishNote,
  getNote,
  keepSuggestion,
  listNotes,
  noteFile,
  readNote,
  setAsideSuggestion,
  startNote,
  sweepNotes,
} from "../src/server/plan/notes";
import { setOwnKey } from "../src/server/plan/own-key";
import { inviteToken, open, person, planFor, siteActor } from "./world";

const names = new Map<string, string>();

async function typed(planId: string, who: Awaited<ReturnType<typeof person>>, text: string) {
  const p = await open(who, planId);
  const id = await startNote(p, { text });
  await finishNote(p, id);
  expect(["ready", "done"]).toContain(await readNote(id));
  return id;
}

describe("notes", () => {
  it("reads a typed note into suggestions, and only what the person keeps is saved", async () => {
    const mom = await person("Margaret");
    const p = await planFor(mom);
    const id = await typed(
      p.plan.id,
      mom,
      "Bank: First Federal of Tulsa\nDoctor: Dr. Priya Patel\nbuy milk",
    );
    expect(await readNote(id)).toBeNull();
    const note = await getNote(await open(mom, p.plan.id), id, names);
    expect(note.reading!.suggestions.map((s) => s.kind)).toEqual(["bank_account", "doctor"]);
    expect(await listItems(await open(mom, p.plan.id))).toHaveLength(0);

    const [bank, doctor] = note.reading!.suggestions;
    const { itemId } = await keepSuggestion(await open(mom, p.plan.id), id, bank!.id, {
      bank: "First Federal of Tulsa",
      kind: "Checking",
    });
    await setAsideSuggestion(await open(mom, p.plan.id), id, doctor!.id);
    const items = await listItems(await open(mom, p.plan.id));
    expect(items.map((i) => [i.id, i.kind.key, i.values.kind])).toEqual([
      [itemId, "bank_account", "Checking"],
    ]);
    expect((await getNote(await open(mom, p.plan.id), id, names)).status).toBe("done");
  });

  it("keeps a number only once the person ticks it as checked against the note", async () => {
    const mom = await person("Margaret");
    const p = await planFor(mom);
    const id = await typed(p.plan.id, mom, "Bank: First Federal 4417\nDoctor: Dr. Lee");
    await readNote(id);
    const note = await getNote(await open(mom, p.plan.id), id, names);
    const [bank, doctor] = note.reading!.suggestions;
    expect(bank!.values.bank).toContain("4417");
    await expect(
      keepSuggestion(await open(mom, p.plan.id), id, bank!.id, { bank: "First Federal 4417" }),
    ).rejects.toMatchObject({ code: "check_numbers" });
    expect(await listItems(await open(mom, p.plan.id))).toHaveLength(0);
    await keepSuggestion(
      await open(mom, p.plan.id),
      id,
      bank!.id,
      { bank: "First Federal 4417" },
      new Set(["bank"]),
    );
    // A number the person typed themselves, not read from the note, needs no tick.
    await keepSuggestion(await open(mom, p.plan.id), id, doctor!.id, {
      name: "Dr. Lee",
      phone: "907-555-0142",
    });
    expect((await listItems(await open(mom, p.plan.id))).map((i) => i.kind.key).sort()).toEqual([
      "bank_account",
      "doctor",
    ]);
  });

  it("never keeps a password from a note", async () => {
    const mom = await person("Margaret");
    const p = await planFor(mom);
    const id = await typed(p.plan.id, mom, "Password: Tulip1948!");
    const [row] = await pg()<
      { reading_sealed: string }[]
    >`select reading_sealed from afterword.captures where id = ${id}`;
    expect(row!.reading_sealed).not.toContain("Tulip");
    const note = await getNote(await open(mom, p.plan.id), id, names);
    // Left out of the note itself before it was kept, so the reader never saw it either.
    expect(note.secrets).toBe(1);
    expect(note.text).not.toContain("Tulip");
    expect(JSON.stringify(note)).not.toContain("Tulip1948");
  });

  it("stores photos encrypted, and gives them back whole to the person checking", async () => {
    const mom = await person("Margaret");
    const p = await planFor(mom);
    const png = await sharp({
      create: { width: 40, height: 30, channels: 3, background: "#f5f0e6" },
    })
      .png()
      .toBuffer();
    const id = await startNote(p, {});
    await addNoteFile(p, id, { name: "kitchen-drawer.png", bytes: png });
    await expect(
      addNoteFile(p, id, { name: "x.txt", bytes: Buffer.from("not a photo at all") }),
    ).rejects.toMatchObject({ code: "bad_file" });
    await finishNote(p, id);
    // The stand-in finds nothing in a photo, so the note is done at once.
    expect(await readNote(id)).toBe("done");
    const note = await getNote(p, id, names);
    expect(note.files.map((f) => [f.name, f.mime])).toEqual([["kitchen-drawer.png", "image/png"]]);
    const stored = await readFile(`${process.env.STORAGE_DIR}/${p.plan.id}/${note.files[0]!.id}`);
    expect(stored.equals(png)).toBe(false);
    expect((await noteFile(p, id, note.files[0]!.id)).bytes.equals(png)).toBe(true);
  });

  it("drops an empty note instead of reading it", async () => {
    const mom = await person("Margaret");
    const p = await planFor(mom);
    const id = await startNote(p, { text: "   " });
    expect(await finishNote(p, id)).toBe(false);
    expect(await listNotes(p, names)).toHaveLength(0);
  });

  it("shows the planner every note, a helper only their own, and a trusted contact can't add one", async () => {
    const mom = await person("Margaret");
    const p = await planFor(mom);
    const sarah = await person("Sarah");
    await invite(p, true, { name: "Sarah", email: sarah.email, role: "helper" });
    await acceptInvitation(await inviteToken(sarah.email), sarah);
    const tom = await person("Tom");
    await invite(p, true, { name: "Tom", email: tom.email, role: "trusted" });
    await acceptInvitation(await inviteToken(tom.email), tom);
    const momNote = await typed(p.plan.id, mom, "Doctor: Dr. Lee");
    const sarahNote = await typed(p.plan.id, sarah, "Medicine: Lisinopril");
    expect((await listNotes(await open(mom, p.plan.id), names)).map((n) => n.id).sort()).toEqual(
      [momNote, sarahNote].sort(),
    );
    expect((await listNotes(await open(sarah, p.plan.id), names)).map((n) => n.id)).toEqual([
      sarahNote,
    ]);
    await expect(getNote(await open(sarah, p.plan.id), momNote, names)).rejects.toMatchObject({
      code: "not_found",
    });
    await expect(startNote(await open(tom, p.plan.id), { text: "x" })).rejects.toMatchObject({
      code: "read_only",
    });
  });

  it("deletes notes and their files after 30 days", async () => {
    const mom = await person("Margaret");
    const p = await planFor(mom);
    const png = await sharp({ create: { width: 8, height: 8, channels: 3, background: "#fff" } })
      .png()
      .toBuffer();
    const id = await startNote(p, { text: "Bank: Old Bank" });
    await addNoteFile(p, id, { name: "a.png", bytes: png });
    await finishNote(p, id);
    await pg()`update afterword.captures set created_at = now() - interval '31 days' where id = ${id}`;
    expect(await sweepNotes()).toBeGreaterThanOrEqual(1);
    expect(await listNotes(p, names)).toHaveLength(0);
    expect(await readdir(`${process.env.STORAGE_DIR}/${p.plan.id}`)).toHaveLength(0);
  });

  it("checks an own key's shape before calling anyone", async () => {
    const mom = await person("Margaret");
    await expect(
      setOwnKey(siteActor(mom), mom.id, { provider: "anthropic", apiKey: "short" }),
    ).rejects.toMatchObject({ code: "bad_key" });
    await expect(
      setOwnKey(siteActor(mom), mom.id, { provider: "gemini", apiKey: "x".repeat(40) }),
    ).rejects.toMatchObject({ code: "bad_key" });
  });
});
