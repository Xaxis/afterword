/**
 * Drives a letter for someone outside the circle, in Chromium against the running app: a new
 * planner writes a letter, adds Jamie's email address on its "Who sees this" page, and sees it on
 * the entry and in the release preview. The plan is then marked passed on four days ago (local
 * only), the release cron sends the letter, and Jamie, signed out, opens the link from the email
 * at phone and desktop widths and sees the letter and nothing else; a wrong link says so. Erases its
 * own plan at the end. Screenshots into .local/shots/letters-*.png.
 *   heavy pnpm exec tsx --env-file=../../.env scripts/letters-check.ts [port]
 */
import { mkdir, readdir, readFile } from "node:fs/promises";
import { chromium, type Page } from "playwright";
import { localEnv, root, sessionCookie } from "./local-env";

const port = Number(process.argv[2] ?? process.env.PORT ?? 3570);
const base = `http://localhost:${port}`;
const mailDir = `${root}/.local/mail-${port}`;
const out = `${root}/.local/shots`;
await mkdir(out, { recursive: true });

const stamp = Date.now().toString(36);
const MOM = `letters.${stamp}@example.com`;
const JAMIE = `jamie.${stamp}@example.com`;
const cookie = await sessionCookie(port, MOM, "Ruth Abernathy");

const { pg, closeDb } = await import("../src/server/db");
const { userByEmail } = await import("../src/server/auth/users");
const { createPlan, openPlan } = await import("../src/server/plan/access");
const { addItem } = await import("../src/server/plan/items");
const { acceptInvitation, invite } = await import("../src/server/plan/circle");
const { ensureUser } = await import("../src/server/auth/users");
const mom = (await userByEmail(MOM))!;
const actor = { id: `user:${mom.id}`, label: "check", via: "site" as const, userId: mom.id };
const planId = await createPlan(actor, mom, { name: "Ruth Abernathy" });
// A circle of one, so the plan can be passed on at all.
const SON = `son.${stamp}@example.com`;
const { user: son } = await ensureUser(SON);
await invite(await openPlan(actor, mom.id, planId), true, {
  name: "Daniel",
  email: SON,
  role: "trusted",
  executor: true,
});
const inviteMail = (await readdir(mailDir))
  .filter((n) => n.endsWith(`-${SON}.json`))
  .sort()
  .at(-1)!;
const inviteToken = String(
  JSON.parse(await readFile(`${mailDir}/${inviteMail}`, "utf8")).text,
).match(/\/invite\/([A-Za-z0-9_-]{43})/)![1]!;
await acceptInvitation(inviteToken, son);
const { item } = await addItem(await openPlan(actor, mom.id, planId), {
  kind: "letter",
  values: {
    to: "Jamie",
    body: "Dear Jamie,\n\nYou were four when you asked why the sky goes orange at night.\n\nLove, Gran",
  },
});

const browser = await chromium.launch({
  args: ["--use-angle=swiftshader", "--use-gl=angle", "--disable-gpu"],
});
const problems: string[] = [];

async function newPage(width: number, signedIn: boolean): Promise<Page> {
  const ctx = await browser.newContext({ viewport: { width, height: 900 }, deviceScaleFactor: 1 });
  if (signedIn) {
    await ctx.addCookies([
      { ...cookie, domain: "localhost", path: "/", secure: true, httpOnly: true, sameSite: "Lax" },
    ]);
  }
  const page = await ctx.newPage();
  page.on("console", (m) => {
    if (m.type() === "error") problems.push(`console: ${m.text().slice(0, 300)}`);
  });
  page.on("pageerror", (e) => problems.push(`page: ${e.message.slice(0, 300)}`));
  return page;
}

const text = (page: Page, t: string) => page.getByText(t, { exact: false }).first().waitFor();
const shot = (page: Page, name: string) =>
  page.screenshot({ path: `${out}/letters-${name}.png`, fullPage: true, caret: "initial" });

try {
  // The planner adds Jamie's address on the letter's "Who sees this" page.
  const p = await newPage(1280, true);
  await p.goto(`${base}/plan/${planId}/e/${item.id}/share`);
  await text(p, "Someone outside your circle");
  await p.getByLabel("Their email address").fill(JAMIE);
  await p.getByRole("button", { name: "Send it to them after I die" }).click();
  await text(p, "Added. It goes to them after you die.");
  await text(p, JAMIE);
  await shot(p, "share");
  console.log("ok: the planner added an address on the letter");
  await p.goto(`${base}/plan/${planId}/e/${item.id}`);
  await text(p, `We also email it to ${JAMIE}`);
  await p.goto(`${base}/plan/${planId}/release`);
  await text(p, "Emailed to people outside your circle");
  await text(p, `To ${JAMIE}`);
  await shot(p, "release");
  console.log("ok: the entry and the release preview say where it goes");

  // Passed on four days ago (local only), then the release cron runs.
  await pg()`update afterword.plans set release_state = 'death', released_at = now() - interval '4 days'
             where id = ${planId}`;
  const cron = await fetch(`${base}/api/cron/release`, {
    headers: { authorization: `Bearer ${localEnv(port).CRON_SECRET}` },
  });
  const counts = (await cron.json()) as { letters?: number };
  if (!cron.ok || !counts.letters)
    throw new Error(`cron sent no letter: ${JSON.stringify(counts)}`);
  let link = "";
  for (let i = 0; i < 40 && !link; i++) {
    for (const f of (await readdir(mailDir)).filter((n) => n.endsWith(`-${JAMIE}.json`))) {
      const m = JSON.parse(await readFile(`${mailDir}/${f}`, "utf8"));
      link = String(m.text).match(/\/letter\/[A-Za-z0-9_-]{43}/)?.[0] ?? link;
    }
    if (!link) await new Promise((r) => setTimeout(r, 250));
  }
  if (!link) throw new Error("no letter mail reached Jamie");
  console.log("ok: the release job emailed Jamie a link");

  // Jamie, signed out, opens it.
  for (const [label, width] of [
    ["phone", 390],
    ["desktop", 1280],
  ] as const) {
    const j = await newPage(width, false);
    const res = await j.goto(base + link);
    if (res?.status() !== 200) throw new Error(`letter page answered ${res?.status()}`);
    await text(j, "A letter from Ruth Abernathy");
    await text(j, "You were four when you asked why the sky goes orange");
    if (await j.getByRole("link", { name: /sign in/i }).count()) {
      throw new Error("the letter page offers a way into the plan");
    }
    await shot(j, `open-${label}`);
  }
  console.log("ok: Jamie, signed out, reads the letter at phone and desktop widths");
  const wrong = await newPage(390, false);
  await wrong.goto(`${base}/letter/${"x".repeat(43)}`);
  await text(wrong, "This link doesn't open a letter");
  console.log("ok: a wrong link says so");
  if (problems.length) throw new Error(problems.join("\n"));
  console.log("letters check passed");
} finally {
  await pg()`select afterword.erase_plan(${planId})`;
  await browser.close();
  await closeDb();
}
