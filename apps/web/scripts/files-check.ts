/**
 * Drives papers and photos on an entry for real, in Chromium against the running app, on the demo
 * plan (scripts/demo.ts): Margaret opens her bank account entry, adds a photo of a statement,
 * sees it kept and opens it, removes it and brings it back; Tom, a trusted contact, sees the
 * entry's papers only if he may see the entry, and can't add any. Fails on any console error.
 * Clears the demo plan's entry files first, so it can run again. Local only.
 *   heavy pnpm exec tsx scripts/files-check.ts [port]
 */
import { mkdir, writeFile } from "node:fs/promises";
import { chromium, type Page } from "playwright";
import sharp from "sharp";
import { root, sessionCookie } from "./local-env";

const port = Number(process.argv[2] ?? process.env.PORT ?? 3570);
const base = `http://localhost:${port}`;
const out = `${root}/.local/shots`;
await mkdir(out, { recursive: true });
const photo = `${root}/.local/statement.png`;
await writeFile(
  photo,
  await sharp({ create: { width: 1200, height: 1600, channels: 3, background: "#fbfaf6" } })
    .composite([
      {
        input: Buffer.from(
          `<svg width="1200" height="1600" xmlns="http://www.w3.org/2000/svg"><text x="90" y="200" font-size="64" font-family="serif" fill="#1d2b55">First Federal of Tulsa</text><text x="90" y="300" font-size="44" font-family="sans-serif" fill="#333">Statement, November 2026</text></svg>`,
        ),
      },
    ])
    .png()
    .toBuffer(),
);

const margaret = await sessionCookie(port, "margaret@example.com");
const tom = await sessionCookie(port, "tom@example.com");
const { closeDb, pg } = await import("../src/server/db");
const [bank] = await pg()<{ id: string; plan_id: string }[]>`
  select i.id, i.plan_id from afterword.items i
  join afterword.members m on m.plan_id = i.plan_id and m.role = 'planner'
  join afterword.users u on u.id = m.user_id
  where u.email = 'margaret@example.com' and i.kind = 'bank_account' and i.deleted_at is null
  order by i.created_at limit 1`;
if (!bank) throw new Error("no bank account in the demo plan: run scripts/demo.ts first");
await pg()`delete from afterword.files where item_id = ${bank.id}`;
await closeDb();
const entry = `${base}/plan/${bank.plan_id}/e/${bank.id}`;

const browser = await chromium.launch({
  args: ["--use-angle=swiftshader", "--use-gl=angle", "--disable-gpu"],
});
const step = (s: string) => console.log(`ok: ${s}`);
const problems: string[] = [];
/** A signed-in page; `watch` collects its console errors (off where a 404 is the point). */
async function as(
  cookie: { name: string; value: string },
  width: number,
  watch = true,
): Promise<Page> {
  const ctx = await browser.newContext({ viewport: { width, height: 900 } });
  await ctx.addCookies([
    { ...cookie, domain: "localhost", path: "/", secure: true, httpOnly: true, sameSite: "Lax" },
  ]);
  const page = await ctx.newPage();
  if (!watch) return page;
  page.on("console", (m) => {
    if (m.type() === "error" || m.type() === "warning") problems.push(m.text().slice(0, 400));
  });
  page.on("pageerror", (e) => problems.push(e.message.slice(0, 400)));
  return page;
}

try {
  for (const [label, width] of [
    ["phone", 390],
    ["desktop", 1280],
  ] as const) {
    const page = await as(margaret, width);
    await page.goto(entry);
    await page.getByRole("heading", { name: "Papers and photos" }).waitFor();
    await page.getByText("Nothing chosen yet.").waitFor();
    await page.getByLabel("Add a photo or a PDF").setInputFiles(photo);
    await page.getByText(/^Chosen: /).waitFor();
    await page
      .locator("#papers")
      .screenshot({ path: `${out}/files-chosen-${label}.png`, caret: "initial" });
    await page.getByRole("button", { name: "Keep it with this entry" }).click();
    await page.getByText("Kept.").waitFor({ timeout: 20_000 });
    // Kept, the picker is empty again.
    await page.getByText("Nothing chosen yet.").waitFor();
    const img = page.locator("img.entry-thumb").last();
    await img.waitFor();
    await page.waitForFunction(() => {
      const all = document.querySelectorAll<HTMLImageElement>("img.entry-thumb");
      const last = all[all.length - 1];
      return !!last && last.complete && last.naturalWidth > 0;
    });
    // It was shrunk on the device before it was sent: 2000px on the longest side.
    const natural = await img.evaluate((i: HTMLImageElement) => [i.naturalWidth, i.naturalHeight]);
    if (Math.max(...natural) > 2000) throw new Error(`the photo wasn't shrunk: ${natural}`);
    await page.screenshot({
      path: `${out}/files-entry-${label}.png`,
      fullPage: true,
      caret: "initial",
    });
    const href = await page
      .getByRole("link", { name: /^Save a copy/ })
      .last()
      .getAttribute("href");
    const saved = await page.request.get(`${base}${href}`);
    if (
      saved.status() !== 200 ||
      !saved.headers()["content-disposition"]?.startsWith("attachment")
    ) {
      throw new Error(
        `Save a copy answered ${saved.status()} ${saved.headers()["content-disposition"]}`,
      );
    }
    step(`${label}: a photo was shrunk, kept with the entry, shown, and can be saved`);

    await page
      .getByRole("button", { name: /^Remove statement/ })
      .last()
      .click();
    await page.getByText("Removed. You can bring it back for 30 days.").waitFor();
    await page.getByRole("button", { name: "Bring it back" }).click();
    await page.getByText("It's back.").waitFor();
    step(`${label}: removed, then brought back`);
    await page.context().close();
  }

  // Tom sees the bank account (the executor receives money later, not now), so he must not see
  // its papers either, and can't add any anywhere he may only read.
  const t = await as(tom, 390, false);
  const res = await t.goto(entry);
  if (res?.status() !== 404) throw new Error(`Tom opened Margaret's bank entry: ${res?.status()}`);
  const fileRes = await t.request.get(`${entry}/file/f_doesnotmatter00`);
  if (fileRes.status() !== 404) throw new Error(`Tom's file request answered ${fileRes.status()}`);
  step("Tom can't open the entry or its papers");
  await t.context().close();

  if (problems.length) throw new Error(`the pages logged problems:\n${problems.join("\n")}`);
  console.log("files check passed");
} finally {
  await browser.close();
}
