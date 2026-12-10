/**
 * Drives "I'm not sure" and "It's still right" in Chromium against the running app: a new planner
 * answers the first guided question that allows it with "I'm not sure", moves on to the next question, and finds
 * it on the contents page as "Not sure yet: to find out" and in its chapter with a "Not sure yet"
 * pill. Then an entry last changed over a year ago is listed under "Worth a look again"; pressing
 * "It's still right" on it says so and takes it off the list. Erases its own plan at the end.
 * Screenshots into .local/shots/answers-*.png.
 *   heavy pnpm exec tsx --env-file=../../.env scripts/answers-check.ts [port]
 */
import { mkdir } from "node:fs/promises";
import { chromium, type Page } from "playwright";
import { root, sessionCookie } from "./local-env";

const port = Number(process.argv[2] ?? process.env.PORT ?? 3570);
const base = `http://localhost:${port}`;
const out = `${root}/.local/shots`;
await mkdir(out, { recursive: true });

const MOM = `answers.${Date.now().toString(36)}@example.com`;
const cookie = await sessionCookie(port, MOM, "Ruth Mendes");

const { closeDb, pg } = await import("../src/server/db");
const { userByEmail } = await import("../src/server/auth/users");
const { createPlan, openPlan } = await import("../src/server/plan/access");
const { addItem } = await import("../src/server/plan/items");
const { answersFor, KINDS } = await import("@afterword/core");
const mom = (await userByEmail(MOM))!;
const actor = { id: `user:${mom.id}`, label: "check", via: "site" as const, userId: mom.id };
const planId = await createPlan(actor, mom, { name: "Ruth Mendes" });
const doctor = (
  await addItem(await openPlan(actor, mom.id, planId), {
    kind: "doctor",
    values: { name: "Dr. Okafor" },
  })
).item;
await pg()`update afterword.items set updated_at = now() - interval '400 days' where id = ${doctor.id}`;
// The first guided question that "I'm not sure" can answer (never your own name), reached by
// passing over the ones before it, as "Come back to this later" does.
const firstAt = KINDS.findIndex(
  (k) => k.essential && k.key !== "doctor" && answersFor(k).includes("not_sure"),
);
const first = KINDS[firstAt]!;
const before = KINDS.slice(0, firstAt).findLast((k) => k.essential);

const browser = await chromium.launch({
  args: ["--use-angle=swiftshader", "--use-gl=angle", "--disable-gpu"],
});
const problems: string[] = [];
try {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 900 } });
  await ctx.addCookies([
    { ...cookie, domain: "localhost", path: "/", secure: true, httpOnly: true, sameSite: "Lax" },
  ]);
  const page: Page = await ctx.newPage();
  page.on("pageerror", (e) => problems.push(`page: ${e.message.slice(0, 300)}`));
  page.on("console", (m) => {
    if (m.type() === "error") problems.push(`console: ${m.text().slice(0, 300)}`);
  });

  await page.goto(`${base}/plan/${planId}/next${before ? `?after=${before.key}` : ""}`);
  await page.getByRole("heading", { name: first.prompt }).waitFor();
  await page.screenshot({ path: `${out}/answers-next.png`, fullPage: true, caret: "initial" });
  await page.getByRole("button", { name: "I'm not sure" }).click();
  await page.waitForURL((u) => u.searchParams.get("after") === first.key);
  if (await page.getByRole("heading", { name: first.prompt }).count()) {
    throw new Error("the same question was asked again");
  }
  console.log(`ok: "I'm not sure" on "${first.prompt}" moved on to the next question`);

  // The essentials are folded on the contents page: counted in one line, listed once opened.
  await page.goto(`${base}/plan/${planId}`);
  await page.getByText(/1 not sure yet\./).waitFor();
  await page.getByText(/^See all \d+$/).click();
  await page.getByText("Not sure yet: to find out").waitFor();
  await page.goto(`${base}/plan/${planId}/s/${first.section}#k-${first.key}`);
  await page.locator(`#k-${first.key}`).getByText("Not sure yet").first().waitFor();
  await page.locator(`#k-${first.key}`).getByText("You weren't sure about this yet.").waitFor();
  await page
    .locator(`#k-${first.key}`)
    .screenshot({ path: `${out}/answers-chapter.png`, caret: "initial" });
  console.log("ok: the contents and the chapter keep it as something to find out");

  await page.goto(`${base}/plan/${planId}`);
  await page.getByRole("heading", { name: "Worth a look again" }).waitFor();
  await page
    .getByRole("link", { name: /Dr\. Okafor/ })
    .first()
    .click();
  await page.getByRole("button", { name: "It's still right" }).click();
  await page.getByText("We'll remember you looked at it today.").waitFor();
  await page.getByText(/Last looked at .*, and still right\./).waitFor();
  await page.screenshot({ path: `${out}/answers-entry.png`, fullPage: true, caret: "initial" });
  await page.goto(`${base}/plan/${planId}`);
  await page.getByRole("heading", { name: "Your plan" }).or(page.locator("h1")).first().waitFor();
  if (await page.getByRole("heading", { name: "Worth a look again" }).count()) {
    throw new Error("the entry is still listed as worth a look again");
  }
  console.log('ok: a year-old entry was worth a look again, and "It\'s still right" settled it');
  if (problems.length) throw new Error(problems.join("\n"));
  console.log("answers check passed");
} finally {
  await pg()`select afterword.erase_plan(${planId})`;
  await browser.close();
  await closeDb();
}
