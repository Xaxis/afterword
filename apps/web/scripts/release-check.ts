/**
 * Drives passing a plan on for real, in Chromium against the running app, on the demo plan
 * (scripts/demo.ts): Tom tells Afterword that Margaret has died, Sarah sees it and confirms it,
 * Margaret stops it from the link in her email without signing in, and when Sarah reports
 * again, Margaret opening her plan stops that too. Screenshots each step into .local/shots.
 * Clears the demo plan's reports first, so it can run again. Local only.
 *   heavy pnpm exec tsx scripts/release-check.ts [port]
 */
import { mkdir, readdir, readFile } from "node:fs/promises";
import { type BrowserContext, chromium, type Page } from "playwright";
import { root, sessionCookie } from "./local-env";

const port = Number(process.argv[2] ?? process.env.PORT ?? 3570);
const base = `http://localhost:${port}`;
const mailDir = `${root}/.local/mail-${port}`;
const out = `${root}/.local/shots`;
await mkdir(out, { recursive: true });

const MOM = "margaret@example.com";
const TOM = "tom@example.com";
const SARAH = "sarah@example.com";
const cookies = new Map<string, { name: string; value: string }>();
for (const who of [MOM, TOM, SARAH]) cookies.set(who, await sessionCookie(port, who));

const { pg, closeDb } = await import("../src/server/db");
const { userByEmail } = await import("../src/server/auth/users");
const { listPlans } = await import("../src/server/plan/access");
const mom = await userByEmail(MOM);
const planId = (await listPlans(mom!.id)).find((x) => x.role === "planner")!.id;
await pg()`delete from afterword.reports where plan_id = ${planId}`;
// The demo circle is an established one (scripts/demo.ts): long enough in it to confirm.
await pg()`update afterword.members set accepted_at = least(accepted_at, now() - interval '60 days')
           where plan_id = ${planId} and role <> 'planner'`;
await pg()`update afterword.plans set release_state = 'none', released_at = null where id = ${planId}`;

const browser = await chromium.launch({
  args: ["--use-angle=swiftshader", "--use-gl=angle", "--disable-gpu"],
});

async function as(who: string | null, width = 390): Promise<{ ctx: BrowserContext; page: Page }> {
  const ctx = await browser.newContext({ viewport: { width, height: 844 }, deviceScaleFactor: 1 });
  if (who) {
    await ctx.addCookies([
      {
        ...cookies.get(who)!,
        domain: "localhost",
        path: "/",
        secure: true,
        httpOnly: true,
        sameSite: "Lax",
      },
    ]);
  }
  return { ctx, page: await ctx.newPage() };
}

async function shot(page: Page, name: string) {
  await page.screenshot({ path: `${out}/release-${name}.png`, fullPage: true, caret: "initial" });
}

async function expectText(page: Page, text: string) {
  await page.getByText(text, { exact: false }).first().waitFor({ timeout: 15_000 });
}

async function hereLink(after: number): Promise<string> {
  for (let i = 0; i < 40; i++) {
    const files = (await readdir(mailDir).catch(() => []))
      .filter((f) => f.endsWith(`-${MOM}.json`))
      .sort();
    for (const f of files.reverse()) {
      if (Number(f.split("-")[0]) < after) break;
      const m = JSON.parse(await readFile(`${mailDir}/${f}`, "utf8"));
      const link = String(m.text).match(/\/here\/[A-Za-z0-9_-]{43}/)?.[0];
      if (link) return link;
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error("no 'I'm here' mail reached Margaret");
}

const step = (name: string) => console.log(`ok: ${name}`);
try {
  const started = Date.now();
  const tom = await as(TOM);
  await tom.page.goto(`${base}/plan/${planId}`);
  await tom.page.getByRole("link", { name: /Tell Afterword that Margaret has died/ }).click();
  await expectText(tom.page, "Let Afterword know about Margaret");
  await shot(tom.page, "report-form");
  await tom.page.getByRole("button", { name: "Tell Afterword" }).click();
  await expectText(tom.page, "Tick the box");
  await tom.page.getByLabel("Margaret has died").check();
  await tom.page.getByLabel("Anything the others should know").fill("Mom died at home last night.");
  await tom.page.getByLabel(/I understand/).check();
  await tom.page.getByRole("button", { name: "Tell Afterword" }).click();
  await expectText(tom.page, "We've emailed Margaret");
  await shot(tom.page, "report-told");
  step("Tom told Afterword (the box must be ticked first)");

  const sarah = await as(SARAH);
  await sarah.page.goto(`${base}/plan/${planId}`);
  await expectText(sarah.page, "Tom Ellis told Afterword that Margaret has died");
  await shot(sarah.page, "contents-waiting");
  await sarah.page.getByRole("link", { name: "Confirm it, or say it's a mistake" }).click();
  await expectText(sarah.page, "Mom died at home last night.");
  await shot(sarah.page, "report-confirm");
  await sarah.page.getByRole("button", { name: "Yes, I confirm it" }).click();
  await expectText(sarah.page, "We'll email everyone when the plan is passed on");
  await expectText(sarah.page, "The plan will be passed on");
  step("Sarah saw it on the contents page and confirmed it");

  const link = await hereLink(started);
  const stranger = await as(null);
  await stranger.page.goto(base + link);
  await expectText(stranger.page, "Are you all right?");
  await shot(stranger.page, "here");
  await stranger.page.getByRole("button", { name: "I'm here: stop this" }).click();
  await expectText(stranger.page, "It's stopped.");
  await shot(stranger.page, "here-done");
  await stranger.page.goto(base + link);
  await stranger.page.getByRole("button", { name: "I'm here: stop this" }).click();
  await expectText(stranger.page, "This link has nothing waiting to stop");
  step("Margaret stopped it from the emailed link, without signing in, and only once");

  await tom.page.goto(`${base}/plan/${planId}`);
  if (await tom.page.getByText("told Afterword that Margaret").count()) {
    throw new Error("Tom still sees a waiting report");
  }
  step("the report is gone for Tom");

  await sarah.page.goto(`${base}/plan/${planId}/report`);
  await sarah.page.getByLabel(/can no longer manage their own affairs/).check();
  await sarah.page.getByLabel(/I understand/).check();
  await sarah.page.getByRole("button", { name: "Tell Afterword" }).click();
  await expectText(sarah.page, "We've emailed Margaret");
  const margaret = await as(MOM);
  await margaret.page.goto(`${base}/plan/${planId}`);
  await expectText(margaret.page, "Because you're here, we've stopped it");
  await shot(margaret.page, "contents-stopped");
  step("Margaret opening her plan stopped Sarah's report");

  const wide = await as(MOM, 1280);
  await wide.page.goto(`${base}/plan/${planId}/release`);
  await expectText(wide.page, "What each person would receive");
  await expectText(wide.page, "Letter: Jamie, my grandson");
  await shot(wide.page, "settings-desktop");
  await margaret.page.goto(`${base}/plan/${planId}/release`);
  await shot(margaret.page, "settings");
  step("Margaret's release page shows what each person would receive");
  console.log("release check passed");
} finally {
  await browser.close();
  await closeDb();
}
