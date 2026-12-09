/**
 * Deleting a plan leaves nothing readable behind: no rows, no history, no stored bytes, and no
 * way back in for anyone. Only the planner can, with a fresh sign-in, and the circle is told.
 */
import { readdir } from "node:fs/promises";
import sharp from "sharp";
import { describe, expect, it } from "vitest";
import { pg } from "../src/server/db";
import { acceptInvitation, invite } from "../src/server/plan/circle";
import { addEntryFile } from "../src/server/plan/entry-files";
import { erasePlan } from "../src/server/plan/erase";
import { addItem } from "../src/server/plan/items";
import { inviteToken, mailTo, open, person, planFor } from "./world";

describe("deleting a plan", () => {
  it("takes everything with it, and only the planner can, freshly signed in", async () => {
    const mom = await person("Margaret");
    const p = await planFor(mom);
    const planId = p.plan.id;
    const sarah = await person("Sarah");
    await invite(p, true, { name: "Sarah", email: sarah.email, role: "helper" });
    await acceptInvitation(await inviteToken(sarah.email), sarah);
    const { item } = await addItem(await open(mom, planId), {
      kind: "will",
      values: { where: "The desk" },
    });
    const bytes = await sharp({
      create: { width: 50, height: 50, channels: 3, background: "#fff" },
    })
      .jpeg()
      .toBuffer();
    await addEntryFile(await open(mom, planId), item.id, { name: "will.jpg", bytes });
    expect(await readdir(`${process.env.STORAGE_DIR}/${planId}`)).toHaveLength(1);

    await expect(erasePlan(await open(sarah, planId), true)).rejects.toMatchObject({
      code: "planner_only",
    });
    await expect(erasePlan(await open(mom, planId), false)).rejects.toMatchObject({
      code: "not_fresh",
    });
    await erasePlan(await open(mom, planId), true);

    await expect(open(mom, planId)).rejects.toMatchObject({ status: 404 });
    await expect(open(sarah, planId)).rejects.toMatchObject({ status: 404 });
    expect(await readdir(`${process.env.STORAGE_DIR}/${planId}`)).toHaveLength(0);
    const [left] = await pg()<Record<string, number>[]>`
      select
        (select count(*)::int from afterword.items where plan_id = ${planId}) as items,
        (select count(*)::int from afterword.files where plan_id = ${planId}) as files,
        (select count(*)::int from afterword.members where plan_id = ${planId}) as members,
        (select count(*)::int from afterword.reports where plan_id = ${planId}) as reports,
        (select count(*)::int from afterword.captures where plan_id = ${planId}) as captures`;
    expect(left).toEqual({ items: 0, files: 0, members: 0, reports: 0, captures: 0 });
    const [history] =
      await pg()`select count(*)::int as n from afterword.events where plan_id = ${planId}`;
    expect(history?.n).toBe(0);
    expect((await mailTo(sarah.email)).at(-1)?.subject).toBe("Margaret has deleted their plan");
  });
});
