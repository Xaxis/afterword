/**
 * Drives "Who sees this chapter" in Chromium against the running app: a new planner with two money
 * entries opens the chapter, chooses "Everyone in my circle" for the whole chapter, saves, and sees
 * both entries changed and an entry elsewhere untouched. Erases its own plan at the end. Screenshots
 * into .local/shots/sharing-*.png.
 *   heavy pnpm exec tsx --env-file=../../.env scripts/sharing-check.ts [port]
 */
import { mkdir } from "node:fs/promises";
import { chromium, type Page } from "playwright";
import { root, sessionCookie } from "./local-env";

const port = Number(process.argv[2] ?? process.env.PORT ?? 3570);
const base = `http://localhost:${port}`;
const out = `${root}/.local/shots`;
await mkdir(out, { recursive: true });

const stamp = Date.now().toString(36);
const MOM = `sharing.${stamp}@example.com`;
const cookie = await sessionCookie(port, MOM, "June Okafor");

const { closeDb, pg } = await import("../src/server/db");
const { userByEmail } = await import("../src/server/auth/users");
const { createPlan, openPlan } = await import("../src/server/plan/access");
const { addItem, getItem } = await import("../src/server/plan/items");
const mom = (await userByEmail(MOM))!;
const actor = { id: `user:${mom.id}`, label: "check", via: "site" as const, userId: mom.id };
const planId = await createPlan(actor, mom, { name: "June Okafor" });
const open = () => openPlan(actor, mom.id, planId);
const bank = (
  await addItem(await open(), { kind: "bank_account", values: { bank: "Credit Union" } })
).item;
const life = (
  await addItem(await open(), { kind: "life_insurance", values: { insurer: "MetLife" } })
).item;
const doctor = (await addItem(await open(), { kind: "doctor", values: { name: "Dr. Ruiz" } })).item;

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
  await page.goto(`${base}/plan/${planId}/s/money`);
  await page.getByRole("link", { name: "Who sees this chapter" }).click();
  await page.getByRole("heading", { name: "Who sees this whole chapter?" }).waitFor();
  await page.getByText("all 2 entries in money and property").first().waitFor();
  await page.getByLabel("Everyone in my circle, trusted contacts too").check();
  await page.getByLabel("Everyone in my circle", { exact: true }).check();
  await page.screenshot({ path: `${out}/sharing-chapter.png`, fullPage: true, caret: "initial" });
  await page.getByRole("button", { name: "Save for the whole chapter" }).click();
  await page.getByText("Who sees all 2 entries in this chapter is changed.").waitFor();
  console.log("ok: the planner set who sees the whole money chapter");
  for (const i of [bank, life]) {
    const s = (await getItem(await open(), i.id)).sharing;
    if (s.now !== "circle" || s.after !== "circle")
      throw new Error(`${i.id} kept ${JSON.stringify(s)}`);
  }
  if ((await getItem(await open(), doctor.id)).sharing.now === "circle") {
    throw new Error("an entry in another chapter changed too");
  }
  console.log("ok: both money entries changed; the doctor in another chapter did not");
  if (problems.length) throw new Error(problems.join("\n"));
  console.log("sharing check passed");
} finally {
  await pg()`select afterword.erase_plan(${planId})`;
  await browser.close();
  await closeDb();
}
