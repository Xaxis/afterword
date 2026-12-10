/**
 * Drives notes for real, in Chromium against the running app (started with
 * AFTERWORD_READER=standin, so no model is called): Margaret finds "Notes and photos" from her
 * contents, sends a photo with a typed note that includes a password, waits for the reading,
 * saves one suggestion after changing it, sets the other aside, and finds the entry in her plan.
 * The password must appear nowhere. Clears the demo plan's notes first. Screenshots into
 * .local/shots.
 *   heavy pnpm exec tsx scripts/notes-check.ts [port]
 */
import { mkdir, writeFile } from "node:fs/promises";
import { chromium, type Page } from "playwright";
import sharp from "sharp";
import { root, sessionCookie } from "./local-env";

const port = Number(process.argv[2] ?? process.env.PORT ?? 3570);
const base = `http://localhost:${port}`;
const out = `${root}/.local/shots`;
await mkdir(out, { recursive: true });
const photo = `${root}/.local/note-photo.png`;
await writeFile(
  photo,
  await sharp({ create: { width: 900, height: 1200, channels: 3, background: "#f4efe2" } })
    .composite([
      {
        input: Buffer.from(
          `<svg width="900" height="1200" xmlns="http://www.w3.org/2000/svg"><text x="80" y="200" font-size="56" font-family="serif" fill="#2a2a2a">Bank: Second National</text><text x="80" y="300" font-size="56" font-family="serif" fill="#2a2a2a">Doctor: Dr. Amy Ruiz</text></svg>`,
        ),
      },
    ])
    .png()
    .toBuffer(),
);

const cookie = await sessionCookie(port, "margaret@example.com");
const { closeDb, pg } = await import("../src/server/db");
// Start from no notes, so the check can run again (local only: sessionCookie refuses otherwise).
await pg()`delete from afterword.files where capture_id is not null and plan_id in
  (select plan_id from afterword.members m join afterword.users u on u.id = m.user_id
   where u.email = 'margaret@example.com' and m.role = 'planner')`;
await pg()`delete from afterword.captures where plan_id in
  (select plan_id from afterword.members m join afterword.users u on u.id = m.user_id
   where u.email = 'margaret@example.com' and m.role = 'planner')`;

const browser = await chromium.launch({
  args: ["--use-angle=swiftshader", "--use-gl=angle", "--disable-gpu"],
});
const step = (s: string) => console.log(`ok: ${s}`);
const problems: string[] = [];
async function expectText(page: Page, text: string, timeout = 20_000) {
  await page.getByText(text, { exact: false }).first().waitFor({ timeout });
}
async function shot(page: Page, name: string) {
  await page.screenshot({ path: `${out}/notes-${name}.png`, fullPage: true, caret: "initial" });
}

try {
  for (const [label, width] of [
    ["phone", 390],
    ["desktop", 1280],
  ] as const) {
    const ctx = await browser.newContext({ viewport: { width, height: 900 } });
    await ctx.addCookies([
      { ...cookie, domain: "localhost", path: "/", secure: true, httpOnly: true, sameSite: "Lax" },
    ]);
    const page = await ctx.newPage();
    page.on("console", (m) => {
      if (m.type() === "error" || m.type() === "warning")
        problems.push(`${label}: ${m.text().slice(0, 3000)}`);
    });
    page.on("pageerror", (e) => problems.push(`${label}: ${e.message.slice(0, 300)}`));
    await page.goto(`${base}/plans`);
    await page.waitForURL(/\/plan\/[^/]+$/);
    const planUrl = page.url();
    await page.getByRole("link", { name: "Add notes", exact: true }).click();
    await page.getByRole("heading", { name: "Notes and photos", level: 1 }).waitFor();
    await shot(page, `list-${label}`);

    await page.getByLabel("A photo of your notes, or a document").setInputFiles(photo);
    await page
      .getByLabel("Or type or paste your notes")
      .fill(
        `Bank: Second National ${label} 4417\nDoctor: Dr. Amy Ruiz\nPassword: Rex2010\nbuy stamps`,
      );
    await page.getByRole("button", { name: "Read my note" }).click();
    await page.waitForURL(/\/notes\/n_/, { timeout: 30_000 });
    await expectText(page, "2 things to check", 40_000);
    await expectText(page, "We left it out and didn't keep it");
    if ((await page.content()).includes("Rex2010"))
      throw new Error("the password reached the page");
    const src = await page.locator("img.note-photo").first().getAttribute("src");
    const res = await page.request.get(base + src);
    if (res.status() !== 200 || !res.headers()["content-type"]?.startsWith("image/")) {
      throw new Error(`the note's photo answered ${res.status()} ${res.headers()["content-type"]}`);
    }
    await page.waitForFunction(
      () => {
        const img = document.querySelector<HTMLImageElement>("img.note-photo");
        return !!img && img.complete && img.naturalWidth > 0;
      },
      undefined,
      { timeout: 15_000 },
    );
    await shot(page, `check-${label}`);
    step(`${label}: photo and typed note read into 2 suggestions, the password left out`);

    const bank = page.locator("li#s1");
    await bank.getByLabel("Checking").check();
    // The account's number was read from the note: it isn't saved until it's ticked as checked.
    await bank.getByRole("button", { name: "Save to the plan" }).click();
    await expectText(page, "against your note, and tick the box beside it");
    await page.locator("li#s1").getByLabel("Checking").check();
    await page
      .locator("li#s1")
      .getByLabel(/I checked this number against my note/)
      .check();
    await page.locator("li#s1").getByRole("button", { name: "Save to the plan" }).click();
    await expectText(page, "saved ✓");
    await page.locator("li#s2").getByRole("button", { name: "Not this" }).click();
    await expectText(page, "All checked");
    await shot(page, `done-${label}`);
    await page.getByRole("link", { name: "Open it" }).click();
    await expectText(page, `Second National ${label}`);
    await expectText(page, "Checking");
    step(
      `${label}: one kept (changed first, its number ticked as checked), one set aside, the entry is in the plan`,
    );

    await page.goto(planUrl);
    if (await page.getByText(/waiting for you to check/).count()) {
      throw new Error("the contents still says a note is waiting");
    }
    await page.goto(`${planUrl}/notes/email`);
    await expectText(page, "Who may email notes to your plan?");
    await shot(page, `email-${label}`);
    await page.goto(`${base}/settings#own-key`);
    await page.getByText("Your own AI key").click();
    await page.getByLabel("The key").fill("too-short");
    await page.getByRole("button", { name: "Check and save" }).click();
    await expectText(page, "That doesn't look like a whole key.");
    if (!(await page.locator("#own-key details").evaluate((d: HTMLDetailsElement) => d.open))) {
      throw new Error("a problem with the key left its section closed");
    }
    await shot(page, `settings-${label}`);
    step(`${label}: a key that isn't whole is refused in its own section, before any request`);
    await ctx.close();
  }
  if (problems.length) throw new Error(`the pages logged problems:\n${problems.join("\n")}`);
  console.log("notes check passed");
} finally {
  await browser.close();
  await closeDb();
}
