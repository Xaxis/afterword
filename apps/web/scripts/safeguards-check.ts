/**
 * Drives the safeguards in Chromium against the running app, on phone-sized pages: a throwaway plan
 * (June) with an established trusted contact (Tom) and a helper who joined today (Sarah). Sarah is
 * told money and property shows after her first week, and doesn't see the bank account shared with
 * everyone. Tom presses "I'm worried about June" and pauses changes; June is told someone is
 * looking out for her, and a shorter wait is refused while a longer one goes through. Tom ends the
 * pause. June opens "What others have done" and sees Sarah looked at the doctor, and nothing of who
 * asked for the pause. June removes Tom, there for months, the day Sarah joined: the isolation
 * check asks first, then the removal goes through. Local database only; erases its plan.
 *   heavy pnpm exec tsx --env-file=../../.env scripts/safeguards-check.ts [port]
 */
import { mkdir, readdir, readFile } from "node:fs/promises";
import { chromium, type Page } from "playwright";
import { root, sessionCookie } from "./local-env";

const port = Number(process.argv[2] ?? process.env.PORT ?? 3570);
const base = `http://localhost:${port}`;
const out = `${root}/.local/shots`;
const mailDir = `${root}/.local/mail-${port}`;
await mkdir(out, { recursive: true });
const stamp = Date.now();
const emails = {
  june: `june.${stamp}@example.com`,
  tom: `tom.${stamp}@example.com`,
  sarah: `sarah.${stamp}@example.com`,
};
const cookies = {
  june: await sessionCookie(port, emails.june, "June Okafor"),
  tom: await sessionCookie(port, emails.tom, "Tom Okafor"),
  sarah: await sessionCookie(port, emails.sarah, "Sarah Okafor"),
};
const { ensureUser } = await import("../src/server/auth/users");
const { createPlan, openPlan } = await import("../src/server/plan/access");
const { acceptInvitation, invite } = await import("../src/server/plan/circle");
const { addItem } = await import("../src/server/plan/items");
const { erasePlan } = await import("../src/server/plan/erase");
const { closeDb, pg } = await import("../src/server/db");

const users = {
  june: (await ensureUser(emails.june)).user,
  tom: { ...(await ensureUser(emails.tom)).user, name: "Tom Okafor" },
  sarah: { ...(await ensureUser(emails.sarah)).user, name: "Sarah Okafor" },
};
const actor = {
  id: `user:${users.june.id}`,
  label: emails.june,
  via: "site" as const,
  userId: users.june.id,
};
const planId = await createPlan(actor, users.june, { name: "June Okafor" });
const opened = () => openPlan(actor, users.june.id, planId);
await addItem(await opened(), {
  kind: "bank_account",
  values: { bank: "Prairie State Bank" },
  sharing: { now: "circle", after: "circle", people: [], incapacity: false },
});

const doctor = (await addItem(await opened(), { kind: "doctor", values: { name: "Dr. Mensah" } }))
  .item;

async function tokenFor(to: string): Promise<string> {
  const files = (await readdir(mailDir)).filter((f) => f.endsWith(`-${to}.json`)).sort();
  for (const f of files.reverse()) {
    const m = JSON.parse(await readFile(`${mailDir}/${f}`, "utf8"));
    const t = String(m.text).match(/\/invite\/([A-Za-z0-9_-]{43})/)?.[1];
    if (t) return t;
  }
  throw new Error(`no invitation for ${to}`);
}
for (const [who, role] of [
  ["tom", "trusted"],
  ["sarah", "helper"],
] as const) {
  await invite(await opened(), true, { name: users[who].name, email: emails[who], role });
  await acceptInvitation(await tokenFor(emails[who]), users[who]);
}
// Tom has been June's trusted contact for months; Sarah joined today.
await pg()`update afterword.members set accepted_at = now() - interval '90 days',
             created_at = now() - interval '90 days'
           where plan_id = ${planId} and user_id = ${users.tom.id}`;

const browser = await chromium.launch({
  args: ["--use-angle=swiftshader", "--use-gl=angle", "--disable-gpu"],
});
const problems: string[] = [];
async function as(who: keyof typeof cookies): Promise<Page> {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 900 } });
  await ctx.addCookies([
    {
      ...cookies[who],
      domain: "localhost",
      path: "/",
      secure: true,
      httpOnly: true,
      sameSite: "Lax",
    },
  ]);
  const page = await ctx.newPage();
  page.on("pageerror", (e) => problems.push(`${who} page: ${e.message.slice(0, 600)}`));
  page.on("console", (m) => {
    if (m.type() === "error") problems.push(`${who} console: ${m.text().slice(0, 600)}`);
  });
  return page;
}
try {
  const sarah = await as("sarah");
  await sarah.goto(`${base}/plan/${planId}`);
  await sarah
    .getByText("For your first week as a helper, Money and property stays hidden.")
    .waitFor();
  await sarah.goto(`${base}/plan/${planId}/s/money`);
  await sarah.getByText("what June has shared here stays hidden").waitFor();
  if (await sarah.getByText("Prairie State Bank").count()) throw new Error("Sarah sees the bank");
  await sarah.screenshot({
    path: `${out}/safeguards-helper-phone.png`,
    fullPage: true,
    caret: "initial",
  });
  console.log("ok: a helper's first week keeps money and property from her, and says until when");
  await sarah.goto(`${base}/plan/${planId}/e/${doctor.id}`);
  await sarah.getByRole("heading", { name: "Dr. Mensah" }).waitFor();

  const tom = await as("tom");
  await tom.goto(`${base}/plan/${planId}`);
  await tom.getByRole("link", { name: /I'm worried about June/ }).click();
  await tom.getByRole("heading", { name: "Worried about June?" }).waitFor();
  await tom.screenshot({
    path: `${out}/safeguards-worried-phone.png`,
    fullPage: true,
    caret: "initial",
  });
  await tom.getByLabel("I understand, and I'm worried about June").check();
  await tom.getByRole("button", { name: "Pause changes for 14 days" }).click();
  await tom.getByRole("heading", { name: /^Changes are paused until / }).waitFor();
  console.log("ok: Tom paused changes from his own page");

  const june = await as("june");
  await june.goto(`${base}/plan/${planId}`);
  await june.getByText("Someone in your circle is looking out for you.").waitFor();
  await june.goto(`${base}/plan/${planId}/release`);
  await june.getByLabel(/^3 days/).check();
  await june.getByRole("button", { name: "Save the wait" }).click();
  await june
    .getByText(/changes that would give anyone more of your plan are paused/)
    .first()
    .waitFor();
  await june.getByLabel(/^14 days/).check();
  await june.getByRole("button", { name: "Save the wait" }).click();
  await june.getByText("Saved.", { exact: true }).waitFor();
  const [plan] = await pg()<{ wait_days: number }[]>`
    select wait_days from afterword.plans where id = ${planId}`;
  if (plan!.wait_days !== 14) throw new Error(`the wait is ${plan!.wait_days}`);
  console.log("ok: June is told, a shorter wait is refused, a longer one goes through");

  await tom.getByRole("button", { name: "End the pause" }).click();
  await tom.getByText("The pause has ended, and June has been told.").waitFor();
  console.log("ok: Tom ended the pause");

  await june.goto(`${base}/plan/${planId}`);
  await june.getByRole("link", { name: "What others have done" }).click();
  await june.getByRole("heading", { name: "What others have done" }).waitFor();
  await june.getByText("looked at Doctor: Dr. Mensah").waitFor();
  await june.getByText("joined your circle").first().waitFor();
  if (await june.getByText(/paus|worried/i).count()) throw new Error("the page says who paused");
  await june.screenshot({
    path: `${out}/safeguards-activity-phone.png`,
    fullPage: true,
    caret: "initial",
  });
  console.log("ok: June sees what others did, and not who asked for the pause");

  // Removing Tom, there for months, the day Sarah joined: one calm question first.
  await june.goto(`${base}/plan/${planId}/circle`);
  await june
    .getByRole("listitem")
    .filter({ hasText: "Tom Okafor" })
    .getByRole("button", { name: "Remove from the circle" })
    .click();
  await june.getByRole("heading", { name: "Before you remove Tom Okafor" }).waitFor();
  await june.getByText("Is anyone asking you to make this change?").waitFor();
  await june.screenshot({
    path: `${out}/safeguards-isolation-phone.png`,
    fullPage: true,
    caret: "initial",
  });
  const [still] = await pg()<{ removed_at: Date | null }[]>`
    select removed_at from afterword.members where plan_id = ${planId} and user_id = ${users.tom.id}`;
  if (still!.removed_at) throw new Error("Tom was removed before June answered");
  await june.getByRole("button", { name: "Yes, remove Tom Okafor" }).click();
  await june.waitForURL(`**/plan/${planId}/circle?removed=1`);
  const [gone] = await pg()<{ removed_at: Date | null }[]>`
    select removed_at from afterword.members where plan_id = ${planId} and user_id = ${users.tom.id}`;
  if (!gone!.removed_at) throw new Error("Tom wasn't removed");
  console.log("ok: removing someone long in the circle asks first, then goes through");

  if (problems.length) throw new Error(`the pages logged problems:\n${problems.join("\n")}`);
  console.log("safeguards check passed");
} finally {
  await browser.close();
  await erasePlan(await opened(), true).catch(() => {});
  await closeDb();
}
