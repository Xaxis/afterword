/**
 * Drives "Make it count" in Chromium against the running app: a new planner with a will sees it on
 * the front page with its next step (the 25 essentials folded until "See all 25"), sees every
 * step on "Make it count", opens the will, presses "Done" on "Sign it at the end", sees
 * "You marked this done on ..." and "1 of 7 steps done" on "Make it count", takes it back with "Not done after all", and sees the notice that
 * this isn't legal advice with its links to free legal help. Then it answers "Which state do you
 * live in?" with Texas and sees Texas's own witness rule with its source, and changes it to
 * Alabama, whose rule isn't confirmed, and sees that said plainly. On the home it sees Alabama's
 * deed tax with its form, and the steps after recording. Erases its own plan at the end.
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
const home = (
  await addItem(await openPlan(actor, mom.id, planId), {
    kind: "property",
    values: { address: "12 Linden Street" },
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
    if (m.type() === "error")
      problems.push(`console: ${m.text().slice(0, Number(process.env.FULL_ERRORS ?? 300))}`);
  });
  await page.goto(`${base}/plan/${planId}`);
  await page.getByRole("heading", { name: "Make it count" }).waitFor();
  await page.getByText("Next: Have a lawyer write it").first().waitFor();
  console.log("ok: the front page shows the will's next step");
  // The 25 essentials stay folded until asked for.
  const deathFacts = page.getByRole("link", { name: /Facts for the death certificate/ });
  if (await deathFacts.isVisible()) throw new Error("the essentials list wasn't folded away");
  await page.getByText("See all 25").click();
  await deathFacts.waitFor();
  console.log("ok: the essentials open from their fold");
  await page.getByRole("link", { name: /See every step/ }).click();
  await page.waitForURL(`**/plan/${planId}/count`);
  await page.getByText("0 of 7 steps done").waitFor();
  console.log("ok: every step, on its own page");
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
  await page.goto(`${base}/plan/${planId}/count`);
  await page.getByText("1 of 7 steps done").waitFor();
  await page.screenshot({ path: `${out}/pathway-count.png`, fullPage: true, caret: "initial" });
  await page.getByRole("link", { name: /1 of 7 steps done/ }).click();
  await page.waitForURL(`**/plan/${planId}/e/${will.id}#count`);
  console.log("ok: and counted there, one step of seven");
  await page.getByRole("button", { name: /^Not done after all\b.*Sign it at the end/ }).click();
  await page.getByRole("button", { name: /^Done\b.*Sign it at the end/ }).waitFor();
  if (await page.getByText("You marked this done on").count()) throw new Error("still marked done");
  console.log("ok: and taken back");

  // The plan's state: asked once, then each step that differs says that state's rule.
  await page.getByText("Some of these steps differ from state to state").waitFor();
  await page.getByLabel("Which state do you live in?").selectOption("TX");
  await page.getByRole("button", { name: "Save" }).click();
  await page.getByText("Each witness must be at least 14.").waitFor();
  await page.getByText("The rule in Texas").first().waitFor();
  await page.getByRole("link", { name: /Texas law, Estates Code 251\.051/ }).waitFor();
  await page.getByText("Showing the rules for Texas.").waitFor();
  await page
    .locator("#step-witnesses")
    .screenshot({ path: `${out}/pathway-state.png`, caret: "initial" });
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

  // The home: what goes with a deed into your own trust in Alabama, with the state's own form.
  await page.goto(`${base}/plan/${planId}/e/${home.id}`);
  await page.getByText("Alabama charges its deed tax on the home's value").first().waitFor();
  await page
    .getByRole("link", { name: /Alabama Form RT-1/ })
    .first()
    .waitFor();
  await page.getByText("After recording, tell the people who need to know").first().waitFor();
  await page.getByText("doesn't cover a reverse mortgage").waitFor();
  await page
    .getByText("A deed in Alabama")
    .count()
    .then((n) => {
      if (n) throw new Error("Alabama's deed signing rule isn't confirmed, but was shown");
    });
  await page
    .locator("#step-witnesses")
    .getByText("We haven't confirmed Alabama's rule for this yet.")
    .waitFor();
  await page
    .locator("#step-record")
    .screenshot({ path: `${out}/pathway-home.png`, caret: "initial" });
  console.log("ok: the home shows Alabama's deed tax and its form, and what to do after recording");
  if (problems.length) throw new Error(problems.join("\n"));
  console.log("pathway check passed");
} finally {
  await pg()`select afterword.erase_plan(${planId})`;
  await browser.close();
  await closeDb();
}
