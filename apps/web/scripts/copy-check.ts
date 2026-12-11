/**
 * Proves the connector address can be copied: on /assistants (signed out) and in Settings (signed
 * in), at phone width, pressing Copy puts exactly the address Afterword advertises for its
 * connector (/.well-known/oauth-protected-resource) on the clipboard. Screenshots into .local/shots.
 *   heavy pnpm exec tsx scripts/copy-check.ts [port]
 */
import { mkdir } from "node:fs/promises";
import { chromium, type Page } from "playwright";
import { root, sessionCookie } from "./local-env";

const port = Number(process.argv[2] ?? process.env.PORT ?? 3570);
const base = `http://localhost:${port}`;
const out = `${root}/.local/shots`;
await mkdir(out, { recursive: true });

const advertised = (await (await fetch(`${base}/.well-known/oauth-protected-resource/mcp`)).json())
  .resource as string;
if (!/^https?:\/\/[^\s]+\/mcp$/.test(advertised)) throw new Error(`odd resource: ${advertised}`);

const cookie = await sessionCookie(port, "margaret@example.com");
const browser = await chromium.launch({
  args: ["--use-angle=swiftshader", "--use-gl=angle", "--disable-gpu"],
});

async function copied(page: Page, name: string) {
  await page.evaluate(() => navigator.clipboard.writeText("nothing yet"));
  const field = page.getByLabel("Afterword's connector address");
  if ((await field.inputValue()) !== advertised) {
    throw new Error(`${name}: the field shows ${await field.inputValue()}`);
  }
  await page.getByRole("button", { name: "Copy" }).click();
  await page.getByText("Copied. Now paste it").waitFor({ timeout: 10_000 });
  const got = await page.evaluate(() => navigator.clipboard.readText());
  if (got !== advertised) throw new Error(`${name}: copied "${got}", not "${advertised}"`);
  await page.screenshot({ path: `${out}/copy-${name}.png`, fullPage: true });
  console.log(`ok: ${name} copies ${got}`);
}

try {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  await ctx.grantPermissions(["clipboard-read", "clipboard-write"], { origin: base });
  const page = await ctx.newPage();
  await page.goto(`${base}/assistants`);
  await copied(page, "assistants");

  await ctx.addCookies([
    { ...cookie, domain: "localhost", path: "/", secure: true, httpOnly: true, sameSite: "Lax" },
  ]);
  await page.goto(`${base}/settings#assistant`);
  await copied(page, "settings");
  console.log("copy check passed");
} finally {
  await browser.close();
}
