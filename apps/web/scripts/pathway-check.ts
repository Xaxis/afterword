/**
 * Drives "Make it count" in Chromium against the running app: a new planner with a will sees it on
 * the front page with its next step, opens it, presses "Done" on "Sign it at the end", sees
 * "You marked this done on ...", takes it back with "Not done after all", and sees the notice that
 * this isn't legal advice with its links to free legal help. Then it answers "Which state do you
 * live in?" with Texas and sees Texas's own witness rule with its source, and changes it to
 * Alabama, whose rule isn't confirmed, and sees that said plainly. Erases its own plan at the end.
 * Screenshots into .local/shots/pathway-*.png.
 *   heavy pnpm exec tsx --env-file=../../.env scripts/pathway-check.ts [port]
 */
import { mkdir } from "node:fs/promises";
import { chromium, type Page } from "playwright";
import { root, sessionCookie } from "./local-env";

const port = Number(process.argv[2] ?? process.env.PORT ?? 3570);
const base = `http://localhost:${port}`;
const out = `${root}/.local/shots`;
await mkdir(out, { recursive: true });

const MOM = `pathway.${Date.now().toString(36)}@example.com`;
const cookie = await sessionCookie(port, MOM, "Ruth Mendes");

const { closeDb, pg } = await import("../src/server/db");
const { userByEmail } = await import("../src/server/auth/users");
const { createPlan, openPlan } = await import("../src/server/plan/access");
const { addItem } = await import("../src/server/plan/items");
const mom = (await userByEmail(MOM))!;
const actor = { id: `user:${mom.id}`, label: "check", via: "site" as const, userId: mom.id };
const planId = await createPlan(actor, mom, { name: "Ruth Mendes" });
const will = (
  await addItem(await openPlan(actor, mom.id, planId), {
    kind: "will",
    values: { where: "The fireproof box" },
  })
).item;

const browser = await chromium.launch({
  args: ["--use-angle=swiftshader", "--use-gl=angle", "--disable-gpu"],
});
const problems: string[] = [];
try {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  await ctx.addCookies([
    { ...cookie, domain: "localhost", path: "/", secure: true, httpOnly: true, sameSite: "Lax" },
  ]);
  const page: Page = await ctx.newPage();
  page.on("pageerror", (e) => problems.push(`page: ${e.message.slice(0, 300)}`));
  page.on("console", (m) => {
    if (m.type() === "error") problems.push(`console: ${m.text().slice(0, 300)}`);
  });
  await page.goto(`${base}/plan/${planId}`);
  await page.getByRole("heading", { name: "Make it count" }).waitFor();
  await page.getByText("Next: Have a lawyer write it").first().waitFor();
  console.log("ok: the front page shows the will's next step");
  await page.goto(`${base}/plan/${planId}/e/${will.id}`);
  await page.getByText("A will counts once it is signed").waitFor();
  await page.getByText("not a substitute for the advice of an attorney").waitFor();
  await page
    .getByRole("link", { name: /Eldercare Locator/ })
    .first()
    .waitFor();
  await page.getByRole("button", { name: /^Done\b.*Sign it at the end/ }).click();
  await page.getByText("You marked this done on").waitFor();
  await page.screenshot({ path: `${out}/pathway-entry.png`, fullPage: true, caret: "initial" });
  console.log("ok: a step marked done shows as the person's own report");
  await page.getByRole("button", { name: /^Not done after all\b.*Sign it at the end/ }).click();
  await page.getByRole("button", { name: /^Done\b.*Sign it at the end/ }).waitFor();
  if (await page.getByText("You marked this done on").count()) throw new Error("still marked done");
  console.log("ok: and taken back");

  // The plan's state: asked once, then each step that differs says that state's rule.
  await page.getByText("Some of these steps differ from state to state").waitFor();
  await page.getByLabel("Which state do you live in?").selectOption("TX");
  await page.getByRole("button", { name: "Save" }).click();
  await page.getByText("Each witness must be at least 14.").waitFor();
  await page.getByText("In Texas:").first().waitFor();
  await page.getByRole("link", { name: /Texas law, Estates Code 251\.051/ }).waitFor();
  await page.getByText("Showing the rules for Texas.").waitFor();
  await page.locator("#step-witnesses").screenshot({ path: `${out}/pathway-state.png` });
  console.log("ok: Texas's own witness rule, with its source");
  await page.getByText("Showing the rules for Texas.").click();
  await page.getByLabel("Which state do you live in?").selectOption("AL");
  await page.getByRole("button", { name: "Save" }).click();
  await page.getByText("We haven't confirmed Alabama's rule for this yet.").waitFor();
  if (await page.getByText("at least 14").count()) throw new Error("Texas's rule still shown");
  await page.screenshot({
    path: `${out}/pathway-unconfirmed.png`,
    fullPage: true,
    caret: "initial",
  });
  console.log("ok: a rule not confirmed from the law itself says so, never a guess");
  if (problems.length) throw new Error(problems.join("\n"));
  console.log("pathway check passed");
} finally {
  await pg()`select afterword.erase_plan(${planId})`;
  await browser.close();
  await closeDb();
}
