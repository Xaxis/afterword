/**
 * The live site, end to end, as a new person would use it: https://afterword.diy in Chromium. It
 * signs up with an emailed code (to a Resend test address, the code read back through Resend's API
 * with RESEND_FULL_KEY), starts a plan, answers the first question, adds a will and keeps a photo
 * with it, says the plan's state and sees that state's witness rule on the will, sees the will's
 * steps counted on "Make it count", downloads
 * everything, and deletes the plan; then it removes its own account
 * (DATABASE_URL_ADMIN), so nothing of it stays. No model is called and no real person is mailed.
 *   heavy pnpm exec tsx --env-file=../../.env scripts/live-check.ts
 */
import { execFileSync } from "node:child_process";
import { mkdir, mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import pg from "pg";
import { chromium, type Page } from "playwright";
import sharp from "sharp";
import { root } from "./local-env";

const base = process.env.LIVE_ORIGIN ?? "https://afterword.diy";
const key = process.env.RESEND_FULL_KEY;
const admin = process.env.DATABASE_URL_ADMIN;
if (!key || !admin)
  throw new Error("live-check needs RESEND_FULL_KEY and DATABASE_URL_ADMIN in .env");
const email = `delivered+aw${Date.now()}@resend.dev`;
const out = `${root}/.local/shots`;
await mkdir(out, { recursive: true });
const step = (s: string) => console.log(`ok: ${s}`);

async function resend(path: string) {
  const res = await fetch(`https://api.resend.com${path}`, {
    headers: { authorization: `Bearer ${key}`, "user-agent": "afterword-live-check" },
  });
  return res.json() as Promise<Record<string, unknown>>;
}

/** The code in the newest Afterword email to this address, once Resend has it. */
async function codeFor(address: string): Promise<string> {
  for (let i = 0; i < 20; i++) {
    const list = (await resend("/emails?limit=20")).data as { id: string; to: string[] }[];
    const sent = list?.find((e) => e.to.includes(address));
    if (sent) {
      const full = await resend(`/emails/${sent.id}`);
      const m = /\b(\d{6})\b/.exec(String(full.text ?? full.subject ?? ""));
      if (m) return m[1]!;
    }
    await new Promise((r) => setTimeout(r, 1500));
  }
  throw new Error(`no code arrived for ${address}`);
}

async function expectText(page: Page, text: string, timeout = 20_000) {
  await page.getByText(text, { exact: false }).first().waitFor({ timeout });
}

const photo = join(await mkdtemp(join(tmpdir(), "aw-live-")), "will.jpg");
await writeFile(
  photo,
  await sharp({ create: { width: 1200, height: 1600, channels: 3, background: "#fbfaf6" } })
    .jpeg()
    .toBuffer(),
);

const browser = await chromium.launch({
  args: ["--use-angle=swiftshader", "--use-gl=angle", "--disable-gpu"],
});
const ctx = await browser.newContext({
  viewport: { width: 390, height: 844 },
  acceptDownloads: true,
});
const page = await ctx.newPage();
const problems: string[] = [];
page.on("console", (m) => {
  if (m.type() === "error") problems.push(m.text().slice(0, 300));
});
try {
  await page.goto(`${base}/`);
  await page.getByRole("link", { name: "Start your plan" }).first().click();
  await page.getByLabel("Your email address").fill(email);
  await page.getByRole("button", { name: "Email me a code" }).click();
  await expectText(page, "Check your email");
  await page.getByLabel("The code from the email").fill(await codeFor(email));
  await page.getByRole("button", { name: "Sign in" }).click();
  await page.waitForURL(/\/plans/);
  step("signed up on the live site with a code that came by email");

  await page.getByRole("link", { name: "Start your plan" }).click();
  await page.getByLabel("Your full name").fill("Live Check");
  await page.getByRole("button", { name: "Start my plan" }).click();
  await expectText(page, "Welcome, Live.");
  await page.getByRole("link", { name: "Start with the first question" }).click();
  await page.getByRole("link", { name: "Yes, let's write it down" }).click();
  await page.getByLabel("Full legal name").fill("Live Check");
  await page.getByRole("button", { name: /^Save/ }).click();
  await expectText(page, "Saved.");
  step("started a plan and answered the first question");

  const planUrl = page.url().replace(/\/next.*$/, "");
  await page.goto(`${planUrl}/add/will`);
  await page.getByRole("button", { name: /^Save/ }).click();
  await page.waitForURL(/\/e\/i_/);
  await page.getByLabel("Add a photo or a PDF").setInputFiles(photo);
  await page.getByRole("button", { name: "Keep it with this entry" }).click();
  await expectText(page, "Kept.");
  await page.waitForFunction(() => {
    const img = document.querySelector<HTMLImageElement>("img.entry-thumb");
    return !!img && img.complete && img.naturalWidth > 0;
  });
  step("kept a photo with the will, sealed in live storage, and it shows");
  await page.getByLabel("Which state do you live in?").selectOption("TX");
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expectText(page, "Each witness must be at least 14.");
  step("said the plan's state, and the will shows Texas's own witness rule");

  await page.goto(`${planUrl}/count`);
  await page.getByRole("heading", { name: "Make it count", level: 1 }).waitFor();
  await page.getByText("0 of 7 steps done").waitFor();
  step("the will's steps are counted on Make it count");

  await page.goto(planUrl);
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("link", { name: /^Download everything/ }).click(),
  ]);
  const zip = join(await mkdtemp(join(tmpdir(), "aw-live-zip-")), download.suggestedFilename());
  await download.saveAs(zip);
  const names = JSON.parse(
    execFileSync("python3", [
      "-I",
      "-c",
      "import zipfile,json,sys;z=zipfile.ZipFile(sys.argv[1]);assert z.testzip() is None;print(json.dumps(z.namelist()))",
      zip,
    ]).toString(),
  ) as string[];
  if (!names.some((n) => n.endsWith("/plan.html")) || !names.some((n) => n.endsWith("/will.jpg"))) {
    throw new Error(`the download is missing things: ${names.join(", ")}`);
  }
  step(`downloaded everything as ${download.suggestedFilename()}: ${names.length} files`);

  await page.goto(planUrl);
  await page.getByRole("link", { name: "Delete this plan" }).click();
  await page.getByLabel("I understand that my plan will be deleted for good.").check();
  await page.getByRole("button", { name: "Delete my plan for good" }).click();
  await page.waitForURL(/\/plans\?deleted=1/);
  // Up to here nothing may log an error; the next request's 404 is the point.
  if (problems.length) throw new Error(`the pages logged problems:\n${problems.join("\n")}`);
  const gone = await page.goto(planUrl);
  if (gone?.status() !== 404) throw new Error(`the deleted plan answered ${gone?.status()}`);
  step("deleted the plan; its address is gone");
  console.log("live check passed");
} catch (e) {
  await page.screenshot({ path: `${out}/live-failure.png`, fullPage: true, caret: "initial" });
  console.error(`live check failed at ${page.url()}:`, e instanceof Error ? e.message : e);
  process.exitCode = 1;
} finally {
  await browser.close();
  // Leave nothing behind: the account, its sessions and any plan the run didn't get to delete.
  const db = new pg.Client({ connectionString: admin, ssl: { rejectUnauthorized: false } });
  await db.connect();
  const plans = await db.query(
    "select p.id from afterword.plans p join afterword.users u on u.id = p.planner_user_id where u.email = $1",
    [email],
  );
  for (const r of plans.rows) await db.query("select afterword.erase_plan($1)", [r.id]);
  const users = await db.query("delete from afterword.users where email = $1", [email]);
  await db.end();
  console.log(`cleaned up: ${plans.rowCount} plans left over, ${users.rowCount} account removed`);
}
