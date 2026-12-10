/**
 * Drives the recovery sheet in Chromium against the running app, on phone-sized pages: a throwaway
 * planner makes a recovery sheet in Settings (the code shown once, the sheet alone on the page);
 * then, in a browser that has never signed in, "Use your recovery sheet" on the sign-in page takes
 * the code and a new address, the six numbers mailed there finish it, and the planner lands back in
 * with their plan, told the sheet is used. Local database only; erases its plan.
 *   heavy pnpm exec tsx --env-file=../../.env scripts/recovery-check.ts [port]
 */
import { mkdir, readdir, readFile } from "node:fs/promises";
import { chromium, type Page } from "playwright";
import { root, sessionCookie } from "./local-env";

const port = Number(process.argv[2] ?? process.env.PORT ?? 3570);
const base = `http://localhost:${port}`;
const out = `${root}/.local/shots`;
const mailDir = `${root}/.local/mail-${port}`;
await mkdir(out, { recursive: true });
const stamp = Date.now();
const email = `ruth.${stamp}@example.com`;
const fresh = `ruth.new.${stamp}@example.com`;
const cookie = await sessionCookie(port, email, "Ruth Adler");
const { ensureUser } = await import("../src/server/auth/users");
const { createPlan, openPlan } = await import("../src/server/plan/access");
const { erasePlan } = await import("../src/server/plan/erase");
const { closeDb, pg } = await import("../src/server/db");
const { user } = await ensureUser(email);
const actor = { id: `user:${user.id}`, label: email, via: "site" as const, userId: user.id };
const planId = await createPlan(actor, user, { name: "Ruth Adler" });

async function codeFor(to: string): Promise<string> {
  for (let i = 0; i < 40; i++) {
    const files = (await readdir(mailDir).catch(() => [] as string[]))
      .filter((f) => f.endsWith(`-${to}.json`))
      .sort();
    const last = files.at(-1);
    if (last) {
      const m = JSON.parse(await readFile(`${mailDir}/${last}`, "utf8"));
      const code = String(m.text).match(/\b(\d{6})\b/)?.[1];
      if (code) return code;
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error(`no code mailed to ${to}`);
}

const browser = await chromium.launch({
  args: ["--use-angle=swiftshader", "--use-gl=angle", "--disable-gpu"],
});
const problems: string[] = [];
const watch = (page: Page, who: string) => {
  page.on("pageerror", (e) => problems.push(`${who} page: ${e.message.slice(0, 600)}`));
  page.on("console", (m) => {
    if (m.type() === "error") problems.push(`${who} console: ${m.text().slice(0, 600)}`);
  });
};
try {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 900 } });
  await ctx.addCookies([
    { ...cookie, domain: "localhost", path: "/", secure: true, httpOnly: true, sameSite: "Lax" },
  ]);
  const page = await ctx.newPage();
  watch(page, "ruth");
  await page.goto(`${base}/settings#recovery`);
  await page.getByText("You haven't made one yet.").waitFor();
  await page.getByRole("button", { name: "Make my recovery sheet" }).click();
  await page.getByRole("dialog", { name: "Recovery sheet" }).waitFor();
  const shown = (await page.getByTestId("recovery-code").innerText()).trim();
  if (!/^[2-9A-Z]{5}( [2-9A-Z]{5}){3}$/.test(shown)) throw new Error(`odd code: ${shown}`);
  // The sheet covers the whole screen, from the top, not a box inside the page.
  const box = await page.getByRole("dialog", { name: "Recovery sheet" }).boundingBox();
  if (!box || box.y !== 0 || box.height < 900)
    throw new Error(`the sheet sits at ${JSON.stringify(box)}`);
  await page.screenshot({ path: `${out}/recovery-sheet-phone.png`, caret: "initial" });
  await page.getByRole("link", { name: "I've printed it or written it down" }).click();
  await page.getByText("Your recovery sheet is made.").waitFor();
  await page.getByText(/You made a recovery sheet on /).waitFor();
  console.log("ok: a recovery sheet made in Settings, its code shown once");

  const stranger = await browser.newContext({ viewport: { width: 390, height: 900 } });
  const lost = await stranger.newPage();
  watch(lost, "lost");
  await lost.goto(`${base}/signin`);
  await lost.getByRole("link", { name: "Use your recovery sheet" }).click();
  await lost.getByRole("heading", { name: "Lost your email?" }).waitFor();
  await lost.getByLabel("The code on your recovery sheet").fill(shown.toLowerCase());
  await lost.getByLabel("Your new email address").fill(fresh);
  await lost.screenshot({
    path: `${out}/recovery-start-phone.png`,
    fullPage: true,
    caret: "initial",
  });
  await lost.getByRole("button", { name: "Continue" }).click();
  await lost.getByRole("heading", { name: "Check your new email" }).waitFor();
  await lost.getByLabel("The code from the email").fill(await codeFor(fresh));
  await lost.getByRole("button", { name: "Move my account and sign in" }).click();
  await lost.waitForURL("**/plans?recovered=1");
  await lost.getByText("You're back in.").waitFor();
  await lost.getByText("Ruth's plan").first().waitFor();
  const [now] = await pg()<
    { email: string }[]
  >`select email from afterword.users where id = ${user.id}`;
  if (now!.email !== fresh) throw new Error(`the account is still ${now!.email}`);
  // The old browser was signed out.
  await page.goto(`${base}/settings`);
  await page.waitForURL("**/signin**");
  console.log("ok: signed out elsewhere, the sheet and a new address get back in, plan and all");

  if (problems.length) throw new Error(`the pages logged problems:\n${problems.join("\n")}`);
  console.log("recovery check passed");
} finally {
  await browser.close();
  const p = await openPlan(actor, user.id, planId).catch(() => null);
  if (p) await erasePlan(p, true).catch(() => {});
  await closeDb();
}
