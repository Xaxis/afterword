/**
 * Drives keeping in touch in Chromium against the running app, on a phone-sized page: a throwaway
 * planner turns on "Check on me" on "How your plan is passed on" and sets "Emails about your plan"
 * to once a year in Settings; the daily job, run here as if 400 days had passed, writes "Are you
 * all right, June?" with an "I'm fine" link; opening the link shows one button, and pressing it ends
 * the round. Local database only; never touches the demo plan.
 *   heavy pnpm exec tsx --env-file=../../.env scripts/touch-check.ts [port]
 */
import { mkdir, readdir, readFile } from "node:fs/promises";
import { chromium } from "playwright";
import { root, sessionCookie } from "./local-env";

const port = Number(process.argv[2] ?? process.env.PORT ?? 3570);
const base = `http://localhost:${port}`;
const out = `${root}/.local/shots`;
const mailDir = `${root}/.local/mail-${port}`;
await mkdir(out, { recursive: true });
const email = `alone.${Date.now()}@example.com`;
const cookie = await sessionCookie(port, email, "June Okafor");
const { ensureUser } = await import("../src/server/auth/users");
const { createPlan, openPlan } = await import("../src/server/plan/access");
const { erasePlan } = await import("../src/server/plan/erase");
const { keepInTouch } = await import("../src/server/plan/touch");
const { closeDb, pg } = await import("../src/server/db");
const { user } = await ensureUser(email);
const actor = { id: `user:${user.id}`, label: email, via: "site" as const, userId: user.id };
const planId = await createPlan(actor, user, { name: "June Okafor" });

async function lastMailTo(to: string): Promise<{ subject: string; text: string } | undefined> {
  const files = (await readdir(mailDir).catch(() => [] as string[]))
    .filter((f) => f.endsWith(`-${to}.json`))
    .sort();
  const last = files.at(-1);
  return last ? JSON.parse(await readFile(`${mailDir}/${last}`, "utf8")) : undefined;
}
const plan = async () =>
  (
    await pg()<
      {
        check_on_months: number | null;
        nudge_months: number | null;
        checkin_started_at: Date | null;
      }[]
    >`select check_on_months, nudge_months, checkin_started_at from afterword.plans where id = ${planId}`
  )[0]!;

const browser = await chromium.launch({
  args: ["--use-angle=swiftshader", "--use-gl=angle", "--disable-gpu"],
});
try {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 900 } });
  await ctx.addCookies([
    { ...cookie, domain: "localhost", path: "/", secure: true, httpOnly: true, sameSite: "Lax" },
  ]);
  const page = await ctx.newPage();
  const problems: string[] = [];
  page.on("pageerror", (e) => problems.push(`page: ${e.message.slice(0, 600)}`));
  page.on("console", (m) => {
    if (m.type() === "error") problems.push(`console: ${m.text().slice(0, 600)}`);
  });

  await page.goto(`${base}/plan/${planId}/release`);
  const card = page.locator("#check-on-me");
  await card.getByText("There's nobody in your circle yet for us to ask.").waitFor();
  await card.getByLabel("Don't check on me").isChecked();
  await card.getByLabel(/Six months/).check();
  await card.getByRole("button", { name: "Save" }).click();
  await page.getByText("Saved. We'll check on you if we don't hear from you.").waitFor();
  if ((await plan()).check_on_months !== 6) throw new Error("Check on me wasn't saved");
  await card.screenshot({ path: `${out}/touch-release-phone.png`, caret: "initial" });
  console.log("ok: Check on me turned on, after six months");

  await page.goto(`${base}/settings`);
  const emails = page.locator("#emails");
  if (!(await emails.getByLabel(/Every six months/).isChecked())) {
    throw new Error("six months wasn't the starting choice");
  }
  await emails.getByLabel("Once a year").check();
  await emails.getByRole("button", { name: "Save" }).click();
  await page.locator("#emails").getByText("Saved.").waitFor();
  if ((await plan()).nudge_months !== 12) throw new Error("the emails choice wasn't saved");
  await page
    .locator("#emails")
    .screenshot({ path: `${out}/touch-settings-phone.png`, caret: "initial" });
  console.log("ok: emails about the plan set to once a year");

  const counts = await keepInTouch(new Date(Date.now() + 400 * 86_400_000), [planId]);
  if (counts.checkins !== 1 || counts.nudged !== 1) {
    throw new Error(`the daily job sent ${JSON.stringify(counts)}`);
  }
  const mail = await lastMailTo(email);
  if (mail?.subject !== "Are you all right, June?") throw new Error(`last mail: ${mail?.subject}`);
  const link = mail.text.match(/\/fine\/[A-Za-z0-9_-]{43}/)?.[0];
  if (!link) throw new Error("no I'm fine link in the check-in");
  console.log("ok: 400 quiet days later, a check-in with an I'm fine link");

  const fresh = await browser.newContext({ viewport: { width: 390, height: 900 } });
  const anyone = await fresh.newPage();
  anyone.on("pageerror", (e) => problems.push(`page: ${e.message.slice(0, 600)}`));
  await anyone.goto(`${base}${link}`);
  await anyone.getByRole("heading", { name: "Are you all right?" }).waitFor();
  if (!(await plan()).checkin_started_at) throw new Error("opening the link answered by itself");
  await anyone.getByRole("button", { name: "I'm fine" }).click();
  await anyone.getByRole("heading", { name: "Thank you. We're glad you're well." }).waitFor();
  await anyone.screenshot({
    path: `${out}/touch-fine-phone.png`,
    fullPage: true,
    caret: "initial",
  });
  if ((await plan()).checkin_started_at) throw new Error("the round didn't end");
  await anyone.goto(`${base}${link}`);
  await anyone.getByRole("button", { name: "I'm fine" }).click();
  await anyone
    .getByRole("heading", { name: "Thank you. Nothing is waiting on this link" })
    .waitFor();
  console.log(
    "ok: I'm fine, pressed without signing in, ends the round; a second press finds nothing",
  );
  await fresh.close();

  if (problems.length) throw new Error(`the pages logged problems:\n${problems.join("\n")}`);
  console.log("touch check passed");
} finally {
  await browser.close();
  await erasePlan(await openPlan(actor, user.id, planId), true).catch(() => {});
  await closeDb();
}
