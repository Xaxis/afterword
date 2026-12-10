/**
 * Drives two things that make the plan comfortable for an older reader, in Chromium against the
 * running app: Margaret chooses "Largest" writing in Settings and every page grows with it, with
 * nothing pushed sideways off a phone's screen; and "Stop for today" on a guided question takes her
 * back to her contents, saying where it will pick up. Puts her writing back to Regular after.
 *   heavy pnpm exec tsx scripts/comfort-check.ts [port]
 */
import { mkdir } from "node:fs/promises";
import { chromium, type Page } from "playwright";
import { root, sessionCookie } from "./local-env";

const port = Number(process.argv[2] ?? process.env.PORT ?? 3570);
const base = `http://localhost:${port}`;
const out = `${root}/.local/shots`;
await mkdir(out, { recursive: true });
const cookie = await sessionCookie(port, "margaret@example.com");
const { closeDb } = await import("../src/server/db");
await closeDb();

const browser = await chromium.launch({
  args: ["--use-angle=swiftshader", "--use-gl=angle", "--disable-gpu"],
});
const rootSize = (page: Page) =>
  page.evaluate(() => Number.parseFloat(getComputedStyle(document.documentElement).fontSize));
const sideways = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);

async function writing(page: Page, label: "Regular" | "Larger" | "Largest") {
  await page.goto(`${base}/settings#pages`);
  await page.getByLabel(label, { exact: true }).check();
  await page.locator("#pages").getByRole("button", { name: "Save" }).click();
  await page.getByText("Saved.").first().waitFor();
}

try {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  await ctx.addCookies([
    { ...cookie, domain: "localhost", path: "/", secure: true, httpOnly: true, sameSite: "Lax" },
  ]);
  const page = await ctx.newPage();
  await page.goto(`${base}/plans`);
  await page.waitForURL(/\/plan\/[^/]+$/);
  const planUrl = page.url();
  const regular = await rootSize(page);

  await writing(page, "Largest");
  for (const path of [planUrl, `${planUrl}/s/money`, `${base}/settings`]) {
    await page.goto(path);
    const size = await rootSize(page);
    if (size < regular * 1.24) throw new Error(`${path}: the writing is ${size}px, not larger`);
    const over = await sideways(page);
    if (over > 1) throw new Error(`${path}: the page scrolls ${over}px sideways at Largest`);
  }
  await page.goto(planUrl);
  await page.screenshot({
    path: `${out}/comfort-largest-phone.png`,
    fullPage: true,
    caret: "initial",
  });
  console.log(
    `ok: Largest writing (${await rootSize(page)}px from ${regular}px), nothing pushed sideways`,
  );

  await page.goto(`${planUrl}/next`);
  await page.getByRole("link", { name: "Stop for today" }).click();
  await page.getByText("That's plenty for today.").waitFor();
  await page.getByText("Next time, we'll pick up at").waitFor();
  console.log("ok: Stop for today goes back to the contents and says where it will pick up");

  await writing(page, "Regular");
  if ((await rootSize(page)) !== regular) throw new Error("the writing didn't go back to Regular");
  console.log("comfort check passed");
} finally {
  await browser.close();
}
