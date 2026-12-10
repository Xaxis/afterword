/**
 * Drives the first visit for real, in Chromium against the running app: a new person signs up
 * with the emailed code, starts a plan, answers the first question, and finds it on the contents
 * page; then a typed secret is caught before saving. Usage: heavy pnpm exec tsx scripts/flow-check.ts [port]
 */
import { readdir, readFile } from "node:fs/promises";
import { KINDS } from "@afterword/core";
import { chromium, type Page } from "playwright";
import { root } from "./local-env";

const port = Number(process.argv[2] ?? process.env.PORT ?? 3570);
const base = `http://localhost:${port}`;
const mailDir = `${root}/.local/mail-${port}`;
const email = `check.${Date.now()}@example.com`;
const ESSENTIALS = KINDS.filter((k) => k.essential).length;

async function codeFor(address: string): Promise<string> {
  for (let i = 0; i < 40; i++) {
    const files = (await readdir(mailDir).catch(() => []))
      .filter((f) => f.endsWith(`-${address}.json`))
      .sort();
    if (files.length) {
      const m = JSON.parse(await readFile(`${mailDir}/${files.at(-1)}`, "utf8"));
      const code = String(m.subject).match(/^(\d{6})\b/)?.[1];
      if (code) return code;
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error("no code mail arrived");
}

function step(name: string) {
  console.log(`ok: ${name}`);
}

async function expectText(page: Page, text: string) {
  await page.getByText(text, { exact: false }).first().waitFor({ timeout: 15_000 });
}

const browser = await chromium.launch({
  args: ["--use-angle=swiftshader", "--use-gl=angle", "--disable-gpu"],
});
const page = await (await browser.newContext({ viewport: { width: 390, height: 844 } })).newPage();
try {
  await page.goto(`${base}/`);
  await page.getByRole("link", { name: "Start your plan" }).first().click();
  await page.getByLabel("Your email address").fill(email);
  await page.getByRole("button", { name: "Email me a code" }).click();
  await expectText(page, "Check your email");
  step("code requested");
  await page.getByLabel("The code from the email").fill(await codeFor(email));
  await page.getByRole("button", { name: "Sign in" }).click();
  await page.waitForURL(/\/plans/);
  step("signed in with the emailed code");
  await page.getByRole("link", { name: "Start your plan" }).click();
  await page.getByLabel("Your full name").fill("Dorothy May Fields");
  await page.getByRole("button", { name: "Start my plan" }).click();
  await expectText(page, "Welcome, Dorothy.");
  step("plan started");
  await page.getByRole("link", { name: "Start with the first question" }).click();
  await expectText(page, "Shall we start with your full name");
  await page.getByRole("link", { name: "Yes, let's write it down" }).click();
  await page.getByLabel("Full legal name").fill("Dorothy May Fields");
  await page.getByLabel("Date of birth").fill("June 2, 1946");
  await page.getByRole("button", { name: /^Save/ }).click();
  await expectText(page, "Saved.");
  step("first question answered");
  await page.getByRole("link", { name: "Contents" }).click();
  await expectText(page, `1 of the ${ESSENTIALS} essentials are in place`);
  step("contents counts it");
  // A password typed into a note is named before it's saved.
  const planUrl = page.url();
  await page.goto(`${planUrl}/add/online_account`);
  await page.getByLabel("Service").fill("Gmail");
  await page.getByRole("button", { name: /^Save/ }).click();
  await page.waitForURL(/\/e\/i_/);
  await page.goto(`${planUrl}/add/online_account`);
  await page.getByLabel("Service").fill("Yahoo");
  await page.getByText("More details, if you know them").click();
  await page.getByLabel("Anything else to know").fill("password: Tulips1948!");
  await page.getByRole("button", { name: /^Save/ }).click();
  await expectText(page, "Before we save this");
  if ((await page.getByLabel("Service").inputValue()) !== "Yahoo")
    throw new Error("typed text was lost");
  step("secret caught, typed text kept");
  console.log("flow check passed");
} catch (e) {
  await page.screenshot({
    path: `${root}/.local/shots/flow-failure.png`,
    fullPage: true,
    caret: "initial",
  });
  console.error(`flow check failed at ${page.url()}:`, e instanceof Error ? e.message : e);
  process.exitCode = 1;
} finally {
  await browser.close();
}
