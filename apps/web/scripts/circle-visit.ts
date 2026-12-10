/**
 * The circle's first visit, screen by screen, as the people a planner invites see it on a phone:
 * the planner sends two invitations (a daughter as helper, a son as trusted contact); each opens
 * the email, signs up from it, accepts, and looks around. The emails are shot as well as the
 * pages, into .local/shots/circle/NN-name.png, in order. Run against pnpm dev on its port.
 * Usage: heavy pnpm exec tsx scripts/circle-visit.ts [port]. Chromium on SwiftShader.
 */
import { mkdir, readdir, readFile, rm } from "node:fs/promises";
import { type Browser, chromium, type Page } from "playwright";
import { root, sessionCookie } from "./local-env";

const port = Number(process.argv[2] ?? process.env.PORT ?? 3570);
const base = `http://localhost:${port}`;
const mailDir = `${root}/.local/mail-${port}`;
const out = `${root}/.local/shots/circle`;
const stamp = Date.now();
const mom = `june.${stamp}@example.com`;
const daughter = `sarah.${stamp}@example.com`;
const son = `tom.${stamp}@example.com`;
await rm(out, { recursive: true, force: true });
await mkdir(out, { recursive: true });

/** The newest mail to an address, once it has arrived: its subject, text, and html file. */
async function mailTo(address: string, after = 0, subject?: RegExp) {
  for (let i = 0; i < 60; i++) {
    const files = (await readdir(mailDir).catch(() => []))
      .filter((f) => f.endsWith(`-${address}.json`))
      .sort();
    for (const f of files.reverse()) {
      if (Number(f.split("-")[0]) < after) break;
      const m = JSON.parse(await readFile(`${mailDir}/${f}`, "utf8"));
      if (!subject || subject.test(m.subject)) {
        return {
          subject: String(m.subject),
          text: String(m.text),
          html: f.replace(/json$/, "html"),
        };
      }
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error(`no mail to ${address}${subject ? ` matching ${subject}` : ""}`);
}

let n = 0;
async function shot(page: Page, name: string) {
  await page.waitForLoadState("networkidle");
  await page.addStyleTag({ content: "nextjs-portal{display:none!important}" });
  n++;
  const file = `${out}/${String(n).padStart(2, "0")}-${name}.png`;
  await page.screenshot({ path: file, fullPage: true, caret: "initial" });
  console.log(`${file}  ${page.url().replace(base, "")}`);
}

/** An email as a phone's mail app would show it, roughly: its html at phone width. */
async function shotMail(browser: Browser, html: string, name: string) {
  const page = await (
    await browser.newContext({ viewport: { width: 390, height: 844 } })
  ).newPage();
  await page.goto(`file://${mailDir}/${html}`);
  await shot(page, name);
  await page.context().close();
}

async function phone(browser: Browser, cookie?: { name: string; value: string }) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  if (cookie) {
    await ctx.addCookies([
      { ...cookie, domain: "localhost", path: "/", secure: true, httpOnly: true, sameSite: "Lax" },
    ]);
  }
  return ctx.newPage();
}

async function signUpFromInvitation(browser: Browser, address: string, who: string) {
  const since = Date.now();
  const mail = await mailTo(address, 0, /invit|asked|circle/i);
  await shotMail(browser, mail.html, `${who}-email`);
  const link = mail.text.match(/https?:\/\/\S+\/invite\/\S+/)?.[0];
  if (!link) throw new Error("no invitation link in the email");
  const page = await phone(browser);
  await page.goto(link.replace(/^https?:\/\/[^/]+/, base));
  await shot(page, `${who}-invitation`);
  await page.getByRole("link", { name: /^Continue with/ }).click();
  await page.waitForURL(/\/signin/);
  await shot(page, `${who}-signin`);
  await page.getByRole("button", { name: "Email me a code" }).click();
  await page.getByText("Check your email").first().waitFor();
  const code = (await mailTo(address, since, /code/i)).subject.match(/^(\d{6})\b/)?.[1];
  await page.getByLabel("The code from the email").fill(code!);
  await page.getByRole("button", { name: "Sign in" }).click();
  await page.waitForURL(/\/invite\//);
  await shot(page, `${who}-signed-in`);
  await page.getByRole("button", { name: "Accept and open the plan" }).click();
  await page.waitForURL(/\/plan\/[^/]+\?joined=1/);
  await shot(page, `${who}-joined`);
  return page;
}

const browser = await chromium.launch({
  args: ["--use-angle=swiftshader", "--use-gl=angle", "--disable-gpu"],
});
try {
  // The planner starts her plan and writes a few things down, each with its usual sharing.
  const june = await phone(browser, await sessionCookie(port, mom, "June Ellis Parker"));
  await june.goto(`${base}/plans/new`);
  await june.getByLabel("Your full name").fill("June Ellis Parker");
  await june.getByRole("button", { name: "Start my plan" }).click();
  await june.getByRole("heading", { name: "Welcome, June." }).waitFor();
  const plan = june.url().match(/\/plan\/[^/]+/)![0];
  for (const [kind, label, value] of [
    ["contact", "Name", "Ruth Simmons"],
    ["doctor", "Name", "Dr. Alan Brooks"],
    ["bank_account", "Bank or credit union", "First Federal"],
    ["funeral", "Where", "St. Mark's, a small service"],
  ] as const) {
    await june.goto(`${base}${plan}/add/${kind}`);
    await june.getByLabel(label, { exact: true }).first().fill(value);
    await june.getByRole("button", { name: /^Save/ }).click();
    await june.waitForURL(/\/e\/i_/);
  }
  for (const [name, address, relationship, role] of [
    ["Sarah Parker", daughter, "my daughter", "Helper."],
    ["Tom Parker", son, "my son", "Trusted contact."],
  ] as const) {
    await june.goto(`${base}${plan}/circle/invite`);
    await june.getByLabel("Their name").fill(name);
    await june.getByLabel("Their email address").fill(address);
    await june.getByLabel("Who they are to you").fill(relationship);
    await june.getByLabel(new RegExp(`^${role}`)).check();
    await june.getByRole("button", { name: "Send the invitation" }).click();
    await june.waitForURL(/\/circle(\?|$)/);
  }
  await shot(june, "june-circle-invited");

  const sarah = await signUpFromInvitation(browser, daughter, "sarah");
  const sarahPages: [string, string][] = [
    ["sarah-contents", plan],
    ["sarah-chapter-people", `${plan}/s/people`],
    ["sarah-chapter-money", `${plan}/s/money`],
    ["sarah-circle", `${plan}/circle`],
  ];
  for (const [name, path] of sarahPages) {
    await sarah.goto(`${base}${path}`);
    await shot(sarah, name);
  }

  const tom = await signUpFromInvitation(browser, son, "tom");
  const tomPages: [string, string][] = [
    ["tom-contents", plan],
    ["tom-chapter-farewell", `${plan}/s/farewell`],
    ["tom-release", `${plan}/release`],
  ];
  for (const [name, path] of tomPages) {
    await tom.goto(`${base}${path}`);
    await shot(tom, name);
  }

  // What June hears about it.
  const joined = await mailTo(mom, 0, /is now helping|joined/i).catch(() => null);
  if (joined) await shotMail(browser, joined.html, "june-email-joined");
  await june.goto(`${base}${plan}`);
  await shot(june, "june-contents-after");
  console.log("circle visit shot");
} catch (e) {
  console.error("circle visit failed:", e instanceof Error ? e.message : e);
  process.exitCode = 1;
} finally {
  await browser.close();
}
