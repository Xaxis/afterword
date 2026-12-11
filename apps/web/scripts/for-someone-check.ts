/**
 * Drives a plan started for someone else, in Chromium against the running app on a phone: a son
 * signs up and starts a plan for his mother, answers its first question, invites his sister to
 * help, then invites his mother to take it over; she signs up from the email and takes it over,
 * and it's hers. Every screen is shot in order into .local/shots/for-someone/NN-name.png.
 * Usage: heavy pnpm exec tsx --env-file=../../.env scripts/for-someone-check.ts [port]
 */
import { mkdir, readdir, readFile, rm } from "node:fs/promises";
import { chromium, type Page } from "playwright";
import { root } from "./local-env";

const port = Number(process.argv[2] ?? process.env.PORT ?? 3570);
const base = `http://localhost:${port}`;
const mailDir = `${root}/.local/mail-${port}`;
const out = `${root}/.local/shots/for-someone`;
const stamp = Date.now();
const TOM = `tom.${stamp}@example.com`;
const JUNE = `june.${stamp}@example.com`;
const SARAH = `sarah.${stamp}@example.com`;
await rm(out, { recursive: true, force: true });
await mkdir(out, { recursive: true });

async function mailTo(address: string, subject: RegExp, since = 0) {
  for (let i = 0; i < 80; i++) {
    const files = (await readdir(mailDir).catch(() => []))
      .filter((f) => f.endsWith(`-${address}.json`) && Number(f.split("-")[0]) >= since)
      .sort()
      .reverse();
    for (const f of files) {
      const m = JSON.parse(await readFile(`${mailDir}/${f}`, "utf8"));
      if (subject.test(m.subject)) return { subject: String(m.subject), text: String(m.text) };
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
  await page.screenshot({
    path: `${out}/${String(n).padStart(2, "0")}-${name}.png`,
    fullPage: true,
    caret: "initial",
  });
}

const problems: string[] = [];
function step(s: string) {
  console.log(`ok: ${s}`);
}

async function signUp(page: Page, address: string) {
  const since = Date.now();
  await page.getByRole("button", { name: "Email me a code" }).click();
  await page.getByText("Check your email").first().waitFor();
  const code = (await mailTo(address, /code/, since)).subject.match(/^(\d{6})\b/)![1]!;
  await page.getByLabel("The code from the email").fill(code);
  await page.getByRole("button", { name: "Sign in" }).click();
}

const browser = await chromium.launch({
  args: ["--use-angle=swiftshader", "--use-gl=angle", "--disable-gpu"],
});
const phone = async () => {
  const page = await (
    await browser.newContext({ viewport: { width: 390, height: 844 } })
  ).newPage();
  page.on("pageerror", (e) => problems.push(`page: ${e.message.slice(0, 200)}`));
  return page;
};
try {
  // Tom signs up, and starts a plan for his mother.
  const tom = await phone();
  await tom.goto(`${base}/signin?start=1`);
  await tom.getByLabel("Your email address").fill(TOM);
  await signUp(tom, TOM);
  await tom.waitForURL(/\/plans\/new/);
  await shot(tom, "new-plan");
  await tom.getByRole("link", { name: "Start a plan for someone else" }).click();
  await tom.waitForURL(/for=someone/);
  await tom.getByLabel("Their full name").fill("June Ellis Parker");
  // A slip of the keyboard, corrected before she's invited.
  await tom.getByLabel("Their email address").fill(JUNE.replace("@", "x@"));
  await tom.getByLabel("Who they are to you").fill("my mother");
  await tom.getByLabel("Your name").fill("Tom Parker");
  await shot(tom, "for-someone-form");
  await tom.getByRole("button", { name: "Start their plan" }).click();
  await tom.getByRole("heading", { name: "You've started June's plan." }).waitFor();
  await shot(tom, "welcome");
  step("Tom started a plan for June, in June's name");

  // The first question, asked as it would be asked of June, her name already in.
  await tom.getByRole("link", { name: "Start with the first question" }).click();
  await tom.getByText("A question for June").waitFor();
  await shot(tom, "q1");
  await tom.getByRole("link", { name: "Yes, let's write it down" }).click();
  if ((await tom.getByLabel("Full legal name").inputValue()) !== "June Ellis Parker") {
    throw new Error("June's name wasn't filled in");
  }
  await tom.getByLabel("Date of birth").fill("March 3, 1947");
  await tom.getByRole("button", { name: /^Save/ }).click();
  await tom.getByText("Saved.").first().waitFor();
  step("Tom answered the first question for June, her name already in");

  // His sister, to help: she's emailed at once.
  const plan = tom.url().match(/\/plan\/[^/?]+/)![0];
  await tom.goto(`${base}${plan}`);
  await shot(tom, "contents");
  await tom.getByRole("link", { name: "Invite someone to help" }).first().click();
  await tom.waitForURL(/circle\/invite/);
  await tom.getByLabel("Their name").fill("Sarah Parker");
  await tom.getByLabel("Their email address").fill(SARAH);
  await tom.getByLabel(/^Helper\./).check();
  await shot(tom, "invite");
  await tom.getByRole("button", { name: "Send the invitation" }).click();
  await tom.waitForURL(/\/circle(\?|$)/);
  await mailTo(SARAH, /join/);
  await shot(tom, "circle");
  step("Tom invited his sister to help, and she was emailed at once");

  // June is invited to take it over.
  await tom.goto(`${base}${plan}`);
  await tom.getByText("Use a different address for June").click();
  await tom.getByText("It needs to be June's own.").waitFor();
  await tom.getByLabel("June's email address").fill(JUNE);
  await shot(tom, "readdress");
  await tom.getByRole("button", { name: "Use this address" }).click();
  await tom.getByText(/Changed\. We'll email/).waitFor();
  if (!(await tom.getByText(JUNE).count()))
    throw new Error("the card doesn't show June's new address");
  step("Tom corrected June's address before inviting her, and the card says why it must be hers");
  const offered = Date.now();
  await tom.getByRole("button", { name: "Invite June to take it over" }).click();
  await tom.getByText(/We emailed June at/).waitFor();
  await shot(tom, "offered");
  const offer = await mailTo(JUNE, /started a plan for you/, offered);
  const link = offer.text
    .match(/https?:\/\/\S+\/invite\/\S+/)![0]
    .replace(/^https?:\/\/[^/]+/, base);
  step("June was invited to take it over");

  // June takes it over.
  const june = await phone();
  await june.goto(link);
  await june.getByRole("heading", { name: "Tom Parker has started a plan for you" }).waitFor();
  await shot(june, "june-invitation");
  await june.getByRole("link", { name: /^Continue with/ }).click();
  await june.waitForURL(/\/signin/);
  await signUp(june, JUNE);
  await june.waitForURL(/\/invite\//);
  await june.getByRole("button", { name: "Take over my plan" }).click();
  await june.waitForURL(/yours=1/);
  await june.getByText("This is your plan now.").waitFor();
  // What only she can decide, so it can reach the family: nobody can confirm a death yet.
  await june.getByRole("heading", { name: "Before your plan can reach your family" }).waitFor();
  await june.getByText("Ask two people to be trusted contacts.").waitFor();
  await june.getByText("Your plan", { exact: true }).first().waitFor();
  await shot(june, "june-yours");
  await mailTo(TOM, /has taken over/);
  step("June took it over: it's her plan, and Tom was told");

  await tom.goto(`${base}${plan}`);
  await tom.getByText("June's plan, shared with you").waitFor();
  await shot(tom, "tom-after");
  step("Tom is a helper on June's plan now");
  if (problems.length) throw new Error(problems.join("\n"));
  console.log("for-someone check passed");
} catch (e) {
  console.error("for-someone check failed:", e instanceof Error ? e.message : e);
  process.exitCode = 1;
} finally {
  await browser.close();
}
