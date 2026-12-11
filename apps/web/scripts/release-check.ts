/**
 * Drives passing a plan on for real, in Chromium against the running app, on the demo plan
 * (scripts/demo.ts): Tom, her only trusted contact, tells Afterword that Margaret has died and must
 * name the funeral home; Sarah, a helper, sees it but can't confirm; Margaret stops it from the
 * link in her email without signing in. Then Sarah reports that Margaret can't manage and Tom
 * confirms it: Margaret opening her plan doesn't stop that, she's asked. Once it opens, she makes it
 * private again with a press. Last, Sarah reports a death, and Margaret's visit stops it at once.
 * Screenshots each step into .local/shots.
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
const { runRelease } = await import("../src/server/plan/release");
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
  // Tom is Margaret's only trusted contact: nobody else could confirm, so a death needs more.
  await expectText(tom.page, "Nobody else in Margaret's circle can confirm this yet");
  await shot(tom.page, "report-form");
  await tom.page.getByRole("button", { name: "Tell Afterword" }).click();
  await expectText(tom.page, "Tick the box");
  await tom.page.getByLabel("Margaret has died").check();
  await tom.page.getByLabel("Anything the others should know").fill("Mom died at home last night.");
  await tom.page.getByLabel(/I understand/).check();
  await tom.page.getByRole("button", { name: "Tell Afterword" }).click();
  await expectText(tom.page, "add a link to the obituary, or the name of the funeral home");
  await tom.page.getByLabel("Margaret has died").check();
  await tom.page.getByLabel("Or the name of the funeral home").fill("Hillside Funeral Home");
  await tom.page.getByLabel(/I understand/).check();
  await tom.page.getByRole("button", { name: "Tell Afterword" }).click();
  await expectText(tom.page, "We've emailed Margaret");
  await expectText(tom.page, "we'll wait twice as long");
  await shot(tom.page, "report-told");
  step("Tom, the only trusted contact, told Afterword, and had to name the funeral home");

  const sarah = await as(SARAH);
  await sarah.page.goto(`${base}/plan/${planId}`);
  await expectText(sarah.page, "Tom Ellis told Afterword that Margaret has died");
  await shot(sarah.page, "contents-waiting");
  await sarah.page.getByRole("link", { name: "See it, or say it's a mistake" }).click();
  await expectText(sarah.page, "Hillside Funeral Home");
  // Nobody else could confirm it, so the doubled wait is already running.
  await expectText(sarah.page, "each person can open what Margaret chose for them");
  if (await sarah.page.getByRole("button", { name: "Yes, I confirm it" }).count()) {
    throw new Error("a helper was offered to confirm");
  }
  await shot(sarah.page, "report-helper");
  step("Sarah, a helper, sees it, the funeral home and the doubled wait, and can't confirm it");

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
  await sarah.page.getByLabel(/can no longer manage, because of illness/).check();
  await sarah.page.getByLabel(/I understand/).check();
  await sarah.page.getByRole("button", { name: "Tell Afterword" }).click();
  await expectText(sarah.page, "asking Margaret's trusted contacts to confirm it");
  await tom.page.goto(`${base}/plan/${planId}`);
  await tom.page.getByRole("link", { name: "Confirm it, or say it's a mistake" }).click();
  await shot(tom.page, "report-confirm");
  await tom.page.getByRole("button", { name: "Yes, I confirm it" }).click();
  await expectText(tom.page, "We'll email everyone on the day they can open what Margaret chose");
  await expectText(tom.page, "each person can open what Margaret chose for them");
  step("Sarah reported that Margaret can't manage, and Tom, a trusted contact, confirmed it");
  const margaret = await as(MOM);
  await margaret.page.goto(`${base}/plan/${planId}`);
  await expectText(margaret.page, "Are you managing your own affairs?");
  await expectText(margaret.page, "Sarah Ellis told Afterword");
  await margaret.page.getByRole("button", { name: "I'm managing: stop this" }).waitFor();
  await shot(margaret.page, "contents-asked");
  await tom.page.goto(`${base}/plan/${planId}`);
  await expectText(tom.page, "Sarah Ellis told Afterword that Margaret can no longer manage");
  step("Margaret opening her plan didn't stop it: she's asked, and it's still waiting for Tom");

  // The wait passes: what Margaret marked for it opens to her helpers and executor.
  await runRelease(new Date(Date.now() + 31 * 86_400_000), [planId]);
  await tom.page.goto(`${base}/plan/${planId}`);
  await expectText(tom.page, "If Margaret tells Afterword they're managing again");
  await margaret.page.goto(`${base}/plan/${planId}`);
  await expectText(margaret.page, "your helpers and your executor can see what you chose to open");
  await margaret.page.getByRole("link", { name: "See what they've looked at" }).waitFor();
  await shot(margaret.page, "contents-opened");
  const press = margaret.page.waitForURL(/managing=release/);
  await margaret.page.getByRole("button", { name: "I'm managing: make it private again" }).click();
  await press;
  await expectText(margaret.page, "It's private to you again, and we've told your circle.");
  await shot(margaret.page, "contents-managing");
  await tom.page.goto(`${base}/plan/${planId}`);
  if (await tom.page.getByText("If Margaret tells Afterword").count()) {
    throw new Error("Tom still sees it open");
  }
  step("once open, Margaret made it private again with one press, and Tom sees it closed");

  await sarah.page.goto(`${base}/plan/${planId}/report`);
  await sarah.page.getByLabel("Margaret has died").check();
  await sarah.page.getByLabel(/I understand/).check();
  await sarah.page.getByRole("button", { name: "Tell Afterword" }).click();
  await expectText(sarah.page, "asking Margaret's trusted contacts to confirm it");
  await margaret.page.goto(`${base}/plan/${planId}`);
  await expectText(margaret.page, "Because you're here, we've stopped it");
  await shot(margaret.page, "contents-stopped");
  step("a report of her death stopped the moment Margaret opened her plan");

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
