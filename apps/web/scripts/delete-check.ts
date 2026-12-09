/**
 * Drives deleting a plan for real, in Chromium against the running app: a throwaway planner with
 * a helper finds "Delete this plan" on their contents page, is told what goes, ticks the box,
 * deletes it, lands on their plans with a word saying so, and the plan's address is gone. Makes its
 * own people, never touches the demo plan. Local only.
 *   heavy pnpm exec tsx scripts/delete-check.ts [port]
 */
import { mkdir } from "node:fs/promises";
import { chromium } from "playwright";
import { root, sessionCookie } from "./local-env";

const port = Number(process.argv[2] ?? process.env.PORT ?? 3570);
const base = `http://localhost:${port}`;
const out = `${root}/.local/shots`;
await mkdir(out, { recursive: true });
const email = `leaving.${Date.now()}@example.com`;
const cookie = await sessionCookie(port, email, "Rose Delgado");
const { ensureUser } = await import("../src/server/auth/users");
const { createPlan } = await import("../src/server/plan/access");
const { closeDb } = await import("../src/server/db");
const { user } = await ensureUser(email);
const planId = await createPlan(
  { id: `user:${user.id}`, label: email, via: "site", userId: user.id },
  user,
  { name: "Rose Delgado" },
);
await closeDb();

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
  page.on("console", (m) => {
    if (m.type() === "error") problems.push(m.text().slice(0, 300));
  });
  await page.goto(`${base}/plan/${planId}`);
  await page.getByRole("link", { name: "Delete this plan" }).click();
  await page.getByRole("heading", { name: "Delete this plan" }).waitFor();
  await page.screenshot({ path: `${out}/delete-phone.png`, fullPage: true, caret: "initial" });
  await page.getByLabel("I understand that my plan will be deleted for good.").check();
  await page.getByRole("button", { name: "Delete my plan for good" }).click();
  await page.waitForURL(/\/plans\?deleted=1/, { timeout: 20_000 }).catch(async (e) => {
    throw new Error(
      `after deleting, the page was ${page.url()}: ${((await page.locator("main").textContent()) ?? "").slice(0, 300)} (${e.message.slice(0, 80)})`,
    );
  });
  await page.getByText("Your plan has been deleted").waitFor();
  console.log("ok: deleted from its own page, and told so");
  const gone = await page.goto(`${base}/plan/${planId}`);
  if (gone?.status() !== 404) throw new Error(`the deleted plan answered ${gone?.status()}`);
  console.log("ok: the plan's address is gone");
  if (problems.filter((p) => !p.includes("404")).length) {
    throw new Error(`the pages logged problems:\n${problems.join("\n")}`);
  }
  console.log("delete check passed");
} finally {
  await browser.close();
}
