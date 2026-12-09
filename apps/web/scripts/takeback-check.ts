/**
 * Drives a living planner taking back a plan passed on by mistake, in Chromium against the running
 * app: a throwaway plan is marked passed on after a death (local database only), its planner signs
 * in, sees what happened on the contents page, presses "It's me: take my plan back", and the plan
 * is theirs again. Never touches the demo plan.
 *   heavy pnpm exec tsx scripts/takeback-check.ts [port]
 */
import { mkdir } from "node:fs/promises";
import { chromium } from "playwright";
import { root, sessionCookie } from "./local-env";

const port = Number(process.argv[2] ?? process.env.PORT ?? 3570);
const base = `http://localhost:${port}`;
const out = `${root}/.local/shots`;
await mkdir(out, { recursive: true });
const email = `alive.${Date.now()}@example.com`;
const cookie = await sessionCookie(port, email, "June Okafor");
const { ensureUser } = await import("../src/server/auth/users");
const { createPlan } = await import("../src/server/plan/access");
const { closeDb, pg } = await import("../src/server/db");
const { user } = await ensureUser(email);
const planId = await createPlan(
  { id: `user:${user.id}`, label: email, via: "site", userId: user.id },
  user,
  { name: "June Okafor" },
);
await pg()`update afterword.plans set release_state = 'death', released_at = now() where id = ${planId}`;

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
    if (m.type() === "error" || m.type() === "warning") problems.push(m.text().slice(0, 6000));
  });
  await page.goto(`${base}/plan/${planId}`);
  await page.getByText("Afterword was told that you had died").waitFor();
  await page.screenshot({ path: `${out}/takeback-phone.png`, fullPage: true, caret: "initial" });
  await page.getByRole("button", { name: "It's me: take my plan back" }).click();
  await page.getByText("Your plan is yours again").waitFor();
  await page.screenshot({
    path: `${out}/takeback-done-phone.png`,
    fullPage: true,
    caret: "initial",
  });
  const [row] = await pg()<{ release_state: string }[]>`
    select release_state from afterword.plans where id = ${planId}`;
  if (row?.release_state !== "none") throw new Error(`the plan is still ${row?.release_state}`);
  if (await page.getByText("Afterword was told that you had died").isVisible()) {
    throw new Error("the banner is still there");
  }
  console.log("ok: the planner took the plan back with one press, and it's theirs again");
  if (problems.length) throw new Error(`the pages logged problems:\n${problems.join("\n")}`);
  console.log("takeback check passed");
} finally {
  await browser.close();
  await closeDb();
}
