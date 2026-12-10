/**
 * A first visit, screen by screen, as a new person on a phone sees it: the front page, signing
 * up, starting a plan, the first questions, the contents, a chapter, the circle and settings.
 * Each screen is shot whole into .local/shots/first/NN-name.png, in order, to read as she would.
 * Run against pnpm dev on its port. Usage: heavy pnpm exec tsx scripts/first-visit.ts [port]
 * (WIDTH=1280 for a computer). Chromium on SwiftShader (never the GPU), as this box asks.
 */
import { mkdir, readdir, readFile, rm } from "node:fs/promises";
import { chromium, type Page } from "playwright";
import { root } from "./local-env";

const port = Number(process.argv[2] ?? process.env.PORT ?? 3570);
const width = Number(process.env.WIDTH ?? 390);
const base = `http://localhost:${port}`;
const mailDir = `${root}/.local/mail-${port}`;
const out = `${root}/.local/shots/first${width === 390 ? "" : `-${width}`}`;
const email = `first.${Date.now()}@example.com`;
await rm(out, { recursive: true, force: true });
await mkdir(out, { recursive: true });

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

let n = 0;
async function shot(page: Page, name: string) {
  await page.waitForLoadState("networkidle");
  // The dev server's own badge sits over the page; she never sees it.
  await page.addStyleTag({ content: "nextjs-portal{display:none!important}" });
  n++;
  const file = `${out}/${String(n).padStart(2, "0")}-${name}.png`;
  await page.screenshot({ path: file, fullPage: true, caret: "initial" });
  console.log(`${file}  ${page.url().replace(base, "")}`);
}

const browser = await chromium.launch({
  args: ["--use-angle=swiftshader", "--use-gl=angle", "--disable-gpu"],
});
const page = await (
  await browser.newContext({ viewport: { width, height: width === 390 ? 844 : 900 } })
).newPage();
try {
  await page.goto(`${base}/`);
  await shot(page, "front");
  await page.getByRole("link", { name: "Start your plan" }).first().click();
  await page.waitForURL(/\/signin/);
  await shot(page, "signin");
  await page.getByLabel("Your email address").fill(email);
  await page.getByRole("button", { name: "Email me a code" }).click();
  await page.getByText("Check your email").first().waitFor();
  await shot(page, "code");
  await page.getByLabel("The code from the email").fill(await codeFor(email));
  await page.getByRole("button", { name: "Sign in" }).click();
  await page.waitForURL(/\/plans\/new/);
  await shot(page, "new-plan");
  await page.getByLabel("Your full name").fill("Dorothy May Fields");
  await page.getByRole("button", { name: "Start my plan" }).click();
  await page.getByRole("heading", { name: "Welcome, Dorothy." }).waitFor();
  await shot(page, "welcome");
  await page.getByRole("link", { name: "Start with the first question" }).click();
  await page.waitForURL(/\/next/);
  await shot(page, "q1");
  await page.getByRole("link", { name: "Yes, let's write it down" }).click();
  await page.waitForURL(/\/add\//);
  await shot(page, "q1-form");
  await page.getByLabel("Full legal name").fill("Dorothy May Fields");
  await page.getByLabel("Date of birth").fill("June 2, 1946");
  await page.getByRole("button", { name: /^Save/ }).click();
  await page.getByText("Saved.").first().waitFor();
  await shot(page, "q2-after-save");
  // Each answer moves to another address; wait for it, not for the network to go quiet.
  const press = async (role: "button" | "link", name: string) => {
    const before = page.url();
    await page.getByRole(role, { name }).click();
    await page.waitForURL((u) => u.href !== before, { timeout: 30_000 });
  };
  await press("button", "I'm not sure");
  await shot(page, "q3-after-not-sure");
  // Cards and certificates, then people to tell: later. Then someone who depends on her: no.
  await press("link", "Come back to this later");
  await press("link", "Come back to this later");
  await shot(page, "q5-dependent");
  await press("button", "This doesn't apply to me");
  await shot(page, "q6-after-skip");
  await press("link", "Stop for today");
  await shot(page, "contents-after-stop");
  const plan = page.url().match(/\/plan\/[^/?]+/)![0];
  const pages: [string, string][] = [
    ["contents", plan],
    ["chapter-money", `${plan}/s/money`],
    ["count", `${plan}/count`],
    ["circle", `${plan}/circle`],
    ["invite", `${plan}/circle/invite`],
    ["release", `${plan}/release`],
    ["notes", `${plan}/notes`],
    ["settings", "/settings"],
    ["help", "/help"],
  ];
  for (const [name, path] of pages) {
    await page.goto(`${base}${path}`);
    await shot(page, name);
  }
  console.log("first visit shot");
} catch (e) {
  await shot(page, "failure");
  console.error(`first visit failed at ${page.url()}:`, e instanceof Error ? e.message : e);
  process.exitCode = 1;
} finally {
  await browser.close();
}
