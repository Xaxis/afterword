/**
 * After a death, screen by screen, as the family sees it on a phone: June's plan has a circle of
 * a few months (a daughter helping, a son who is executor, a friend), entries shared each their
 * own way and two letters, one to a sister outside the circle. Her son tells Afterword she has
 * died; June is emailed; her friend confirms; the wait passes; then each opens what June chose
 * for them, and the sister opens her letter from the email. Every email and screen is shot, in
 * order, into .local/shots/after/NN-name.png. Run against pnpm dev on its port.
 * Usage: heavy pnpm exec tsx --env-file=../../.env scripts/after-visit.ts [port]
 */
import { mkdir, readdir, readFile, rm } from "node:fs/promises";
import { type Browser, chromium, type Page } from "playwright";
import { root, sessionCookie } from "./local-env";

const port = Number(process.argv[2] ?? process.env.PORT ?? 3570);
const base = `http://localhost:${port}`;
const mailDir = `${root}/.local/mail-${port}`;
const out = `${root}/.local/shots/after`;
const stamp = Date.now();
const at = (who: string) => `${who}.${stamp}@example.com`;
const JUNE = at("june");
const SARAH = at("sarah");
const TOM = at("tom");
const RUTH = at("ruth");
const CAROL = at("carol");
await rm(out, { recursive: true, force: true });
await mkdir(out, { recursive: true });

const cookies = new Map<string, { name: string; value: string }>();
for (const [who, name] of [
  [JUNE, "June Ellis Parker"],
  [SARAH, "Sarah Parker"],
  [TOM, "Tom Parker"],
  [RUTH, "Ruth Simmons"],
] as const) {
  cookies.set(who, await sessionCookie(port, who, name));
}

const { closeDb, pg } = await import("../src/server/db");
const { userByEmail } = await import("../src/server/auth/users");
const { createPlan, openPlan } = await import("../src/server/plan/access");
const { addItem } = await import("../src/server/plan/items");
const { acceptInvitation, invite, listMembers } = await import("../src/server/plan/circle");
const { addOutside } = await import("../src/server/plan/letters");
const { runRelease } = await import("../src/server/plan/release");

/** The newest mail to an address since a time, matching a subject. */
async function mailTo(address: string, subject: RegExp, since = 0) {
  for (let i = 0; i < 80; i++) {
    const files = (await readdir(mailDir).catch(() => []))
      .filter((f) => f.endsWith(`-${address}.json`) && Number(f.split("-")[0]) >= since)
      .sort()
      .reverse();
    for (const f of files) {
      const m = JSON.parse(await readFile(`${mailDir}/${f}`, "utf8"));
      if (subject.test(m.subject)) {
        return {
          subject: String(m.subject),
          text: String(m.text),
          html: f.replace(/json$/, "html"),
        };
      }
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error(`no mail to ${address} matching ${subject}`);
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

async function shotMail(browser: Browser, html: string, name: string) {
  const page = await (
    await browser.newContext({ viewport: { width: 390, height: 844 } })
  ).newPage();
  await page.goto(`file://${mailDir}/${html}`);
  await shot(page, name);
  await page.context().close();
}

async function phone(browser: Browser, who?: string) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const cookie = who ? cookies.get(who) : undefined;
  if (cookie) {
    await ctx.addCookies([
      { ...cookie, domain: "localhost", path: "/", secure: true, httpOnly: true, sameSite: "Lax" },
    ]);
  }
  return ctx.newPage();
}

// June's plan, and a circle that has been there a few months.
const june = (await userByEmail(JUNE))!;
const actor = { id: `user:${june.id}`, label: "June", via: "site" as const, userId: june.id };
const planId = await createPlan(actor, june, { name: "June Ellis Parker" });
const plan = `/plan/${planId}`;
const p = async () => openPlan(actor, june.id, planId);
for (const [email, name, role, executor] of [
  [SARAH, "Sarah Parker", "helper", false],
  [TOM, "Tom Parker", "trusted", true],
  [RUTH, "Ruth Simmons", "trusted", false],
] as const) {
  await invite(await p(), true, { name, email, role, executor });
  const token = (await mailTo(email, /join/)).text.match(/\/invite\/([A-Za-z0-9_-]{43})/)![1]!;
  await acceptInvitation(token, (await userByEmail(email))!);
}
await pg()`update afterword.members set accepted_at = now() - interval '120 days'
           where plan_id = ${planId} and role <> 'planner'`;
const members = await listMembers(await p());
const sarahId = members.find((m) => m.name === "Sarah Parker")!.id;
const circle = { now: "me", after: "circle", people: [], incapacity: false };
for (const [kind, values, sharing] of [
  ["contact", { name: "Ruth Simmons", phone: "555-0142" }, circle],
  ["funeral", { body: "Burial", place: "St. Mark's", music: "Abide with Me" }, circle],
  ["bank_account", { bank: "First Federal", last4: "4417" }, undefined],
  [
    "letter",
    { to: "Sarah", body: "My darling Sarah, thank you for every Sunday. Keep the garden going." },
    { now: "me", after: "people", people: [sarahId], incapacity: false },
  ],
  [
    "letter",
    { to: "Carol", body: "Dear Carol, the blue quilt is yours, as we always said." },
    undefined,
  ],
] as const) {
  const { item } = await addItem(await p(), { kind, values, ...(sharing ? { sharing } : {}) });
  if (kind === "letter" && values.to === "Carol") await addOutside(await p(), item.id, CAROL);
}

const browser = await chromium.launch({
  args: ["--use-angle=swiftshader", "--use-gl=angle", "--disable-gpu"],
});
try {
  // Her son tells Afterword.
  const tom = await phone(browser, TOM);
  await tom.goto(`${base}${plan}`);
  await shot(tom, "tom-contents-before");
  await tom.getByRole("link", { name: /Tell Afterword that June has died/ }).click();
  await tom.waitForURL(/\/report/);
  await shot(tom, "tom-report-form");
  await tom.getByLabel("June has died").check();
  // Asked for only when nobody else could confirm it.
  const home = tom.getByLabel(/funeral home/i);
  if (await home.count()) await home.fill("Hartley & Sons");
  await tom.getByLabel(/I understand, and what I'm telling Afterword is true/).check();
  const reported = Date.now();
  await tom.getByRole("button", { name: "Tell Afterword" }).click();
  await tom.waitForURL(/told=1|problem=/);
  await shot(tom, "tom-report-sent");

  // What June hears, and what the others hear.
  await shotMail(browser, (await mailTo(JUNE, /./, reported)).html, "june-email-report");
  for (const [who, name] of [
    [RUTH, "ruth"],
    [SARAH, "sarah"],
  ] as const) {
    const m = await mailTo(who, /./, reported).catch(() => null);
    if (m) await shotMail(browser, m.html, `${name}-email-report`);
  }

  // Her friend confirms it.
  const ruth = await phone(browser, RUTH);
  await ruth.goto(`${base}${plan}`);
  await shot(ruth, "ruth-contents");
  await ruth.getByRole("link", { name: /Confirm it, or say it's a mistake/ }).click();
  await ruth.waitForURL(/\/report/);
  await shot(ruth, "ruth-confirm");
  const confirmed = Date.now();
  await ruth.getByRole("button", { name: "Yes, I confirm it" }).click();
  await ruth.waitForURL(/confirmed=1|problem=/);
  await shot(ruth, "ruth-confirmed");
  await shotMail(browser, (await mailTo(JUNE, /./, confirmed)).html, "june-email-confirmed");

  // The wait passes.
  const later = new Date(Date.now() + 40 * 86_400_000);
  const released = Date.now();
  await runRelease(later);
  for (const [who, name] of [
    [SARAH, "sarah"],
    [TOM, "tom"],
    [RUTH, "ruth"],
  ] as const) {
    const m = await mailTo(who, /./, released).catch(() => null);
    if (m) await shotMail(browser, m.html, `${name}-email-released`);
  }

  // Each opens what June chose for them.
  const sarah = await phone(browser, SARAH);
  await sarah.goto(`${base}${plan}`);
  await shot(sarah, "sarah-contents-after");
  await sarah.goto(`${base}${plan}/s/keepsakes`);
  await shot(sarah, "sarah-keepsakes");
  const letter = sarah.getByRole("link", { name: /Letter|Sarah/ }).first();
  if (await letter.count()) {
    await letter.click();
    await sarah.waitForURL(/\/e\//);
    await shot(sarah, "sarah-letter");
  }
  await tom.goto(`${base}${plan}`);
  await shot(tom, "tom-contents-after");
  // What to do now: built from the plan, shared out among the family.
  await tom.getByRole("link", { name: "See what to do now" }).click();
  await tom.waitForURL(/\/after/);
  await tom.getByRole("heading", { name: "What to do now" }).waitFor();
  await shot(tom, "tom-what-now");
  const ssa = tom.locator("#t-ssa");
  await ssa.getByRole("button", { name: "I'll do this" }).click();
  await ssa.getByText("You said you'd do this.").waitFor();
  await ssa.getByRole("button", { name: "It's done" }).click();
  await ssa.getByText(/Done by you/).waitFor();
  await sarah.goto(`${base}${plan}/after`);
  await sarah
    .locator("#t-ssa")
    .getByText(/Done by Tom Parker/)
    .waitFor();
  await shot(sarah, "sarah-what-now");
  await tom.goto(`${base}${plan}/s/money`);
  await shot(tom, "tom-money");
  await tom.goto(`${base}${plan}/count`);
  await shot(tom, "tom-count");

  // Her sister, outside the circle, from the email: letters outside go three days after.
  await runRelease(new Date(later.getTime() + 4 * 86_400_000));
  const carolMail = await mailTo(CAROL, /./, released).catch(() => null);
  if (carolMail) await shotMail(browser, carolMail.html, "carol-email");
  const link = carolMail?.text.match(/https?:\/\/\S+\/letter\/\S+/)?.[0];
  if (link) {
    const carol = await phone(browser);
    await carol.goto(link.replace(/^https?:\/\/[^/]+/, base));
    await shot(carol, "carol-letter");
  }

  // June, if she were alive after all, signing in.
  const juneP = await phone(browser, JUNE);
  await juneP.goto(`${base}${plan}`);
  await shot(juneP, "june-contents-after");
  console.log("after visit shot");
} catch (e) {
  console.error("after visit failed:", e instanceof Error ? e.message : e);
  process.exitCode = 1;
} finally {
  await browser.close();
  await closeDb();
}
