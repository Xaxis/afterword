/**
 * Getting a plan out: a real ZIP, read back by a separate tool (Python's zipfile), holding the plan
 * as a page and every paper as it was, and only what the person downloading may see.
 */
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import sharp from "sharp";
import { describe, expect, it } from "vitest";
import { pg } from "../src/server/db";
import { acceptInvitation, invite } from "../src/server/plan/circle";
import { addEntryFile } from "../src/server/plan/entry-files";
import { planArchive } from "../src/server/plan/export";
import { addItem } from "../src/server/plan/items";
import { inviteToken, open, person, planFor } from "./world";

async function unzip(stream: ReadableStream<Uint8Array>): Promise<Record<string, string>> {
  const bytes = Buffer.from(await new Response(stream).arrayBuffer());
  const dir = await mkdtemp(join(tmpdir(), "aw-export-"));
  const file = join(dir, "plan.zip");
  await writeFile(file, bytes);
  // Each member: its sha256, and its text when it's text.
  const out = execFileSync("python3", [
    "-I",
    "-c",
    `import zipfile,hashlib,json,sys
z=zipfile.ZipFile(sys.argv[1]); assert z.testzip() is None
print(json.dumps({n:(z.read(n).decode() if n.endswith(('.html','.txt')) else hashlib.sha256(z.read(n)).hexdigest()) for n in z.namelist()}))`,
    file,
  ]);
  return JSON.parse(out.toString());
}

describe("downloading a plan", () => {
  it("is a real archive of the page and every paper, holding only what the person may see", async () => {
    const mom = await person("Margaret");
    const p = await planFor(mom);
    const planId = p.plan.id;
    const sarah = await person("Sarah");
    await invite(p, true, { name: "Sarah", email: sarah.email, role: "helper" });
    await acceptInvitation(await inviteToken(sarah.email), sarah);
    const { item: will } = await addItem(await open(mom, planId), {
      kind: "will",
      values: { where: 'The desk <script>alert("x")</script>' },
      sharing: { now: "helpers", after: "circle", people: [], incapacity: true },
    });
    const { item: secret } = await addItem(await open(mom, planId), {
      kind: "life_insurance",
      values: { insurer: "Mutual of Omaha" },
      sharing: { now: "me", after: "executor", people: [], incapacity: false },
    });
    const photo = await sharp({
      create: { width: 40, height: 40, channels: 3, background: "#eee" },
    })
      .jpeg()
      .toBuffer();
    await addEntryFile(await open(mom, planId), will.id, { name: "Will page 1.jpg", bytes: photo });
    await addEntryFile(await open(mom, planId), secret.id, { name: "policy.jpg", bytes: photo });

    const mine = await planArchive(await open(mom, planId));
    expect(mine.fileName).toMatch(/^Margaret's plan, \d{4}-\d{2}-\d{2}\.zip$/);
    const all = await unzip(mine.stream);
    const names = Object.keys(all);
    const top = names[0]!.split("/")[0]!;
    expect(names).toContain(`${top}/README.txt`);
    expect(names).toContain(`${top}/plan.html`);
    const html = all[`${top}/plan.html`]!;
    expect(html).toContain("Mutual of Omaha");
    expect(html).not.toContain("<script>alert");
    expect(html).toContain("&lt;script&gt;");
    const paper = names.find((n) => n.endsWith("/Will page 1.jpg"))!;
    expect(all[paper]).toBe(createHash("sha256").update(photo).digest("hex"));
    expect(html).toContain(encodeURIComponent("Will page 1.jpg"));
    expect(names.filter((n) => n.includes("/papers/"))).toHaveLength(2);

    // Sarah, a helper, gets what's shared with helpers: no life insurance, no policy photo.
    const hers = await unzip((await planArchive(await open(sarah, planId))).stream);
    const herHtml = Object.entries(hers).find(([n]) => n.endsWith("plan.html"))![1];
    expect(herHtml).not.toContain("Mutual of Omaha");
    expect(Object.keys(hers).filter((n) => n.includes("/papers/"))).toHaveLength(1);
    const [ev] = await pg()<{ n: number }[]>`
      select count(*)::int as n from afterword.events where plan_id = ${planId} and action = 'plan.downloaded'`;
    expect(ev?.n).toBe(2);
  });
});
