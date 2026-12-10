/**
 * Drives passkeys in Chromium against the running app, with Chrome's virtual authenticator (CDP
 * WebAuthn; a stand-in for a phone's face or fingerprint): a new person signed in with a code
 * presses "Set up this device" in Settings and reads "Done."; the passkey is stored; then, with
 * the sign-in cookie cleared, the passkey on /signin signs them back in (through the email box's passkey offer, or the button). Screenshots into .local/shots/passkey-*.png. Local only.
 *   heavy pnpm exec tsx --env-file=../../.env scripts/passkey-check.ts [port]
 */
import { mkdir } from "node:fs/promises";
import { chromium } from "playwright";
import { root, sessionCookie } from "./local-env";

const port = Number(process.argv[2] ?? process.env.PORT ?? 3570);
const base = `http://localhost:${port}`;
const out = `${root}/.local/shots`;
await mkdir(out, { recursive: true });

const WHO = `passkey.${Date.now().toString(36)}@example.com`;
const cookie = await sessionCookie(port, WHO, "Ruth Mendes");
const { closeDb, pg } = await import("../src/server/db");
const { userByEmail } = await import("../src/server/auth/users");
const user = (await userByEmail(WHO))!;
// Local only: repeated runs from one machine would trip the sign-in limits, which work as meant.
await pg()`delete from afterword.rate_limits`;

const browser = await chromium.launch({
  args: ["--use-angle=swiftshader", "--use-gl=angle", "--disable-gpu"],
});
const problems: string[] = [];
try {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 900 } });
  await ctx.addCookies([
    { ...cookie, domain: "localhost", path: "/", secure: true, httpOnly: true, sameSite: "Lax" },
  ]);
  const page = await ctx.newPage();
  page.on("pageerror", (e) => problems.push(`page: ${e.message.slice(0, 300)}`));
  page.on("console", (m) => {
    if (m.type() === "error") problems.push(`console: ${m.text().slice(0, 300)}`);
  });
  page.on("response", async (r) => {
    if (r.status() >= 400) {
      problems.push(
        `${r.status()} ${r.request().method()} ${new URL(r.url()).pathname}: ${(await r.text().catch(() => "")).slice(0, 200)}`,
      );
    }
  });
  const cdp = await ctx.newCDPSession(page);
  await cdp.send("WebAuthn.enable");
  await cdp.send("WebAuthn.addVirtualAuthenticator", {
    options: {
      protocol: "ctap2",
      transport: "internal",
      hasResidentKey: true,
      hasUserVerification: true,
      isUserVerified: true,
      automaticPresenceSimulation: true,
    },
  });

  await page.goto(`${base}/settings#devices`);
  await page.getByRole("button", { name: "Set up this device" }).click();
  await page.getByText("Done. Next time, choose").waitFor({ timeout: 20_000 });
  await page.screenshot({ path: `${out}/passkey-added.png`, fullPage: true, caret: "initial" });
  const [stored] = await pg()<{ n: number; waiting: number }[]>`
    select count(*)::int as n, count(*) filter (where waits_until > now())::int as waiting
    from afterword.passkeys where user_id = ${user.id}`;
  if (stored?.n !== 1 || stored.waiting !== 0) {
    throw new Error(`expected one working passkey, found ${JSON.stringify(stored)}`);
  }
  console.log("ok: Settings set up this device, and its first passkey works at once");

  // Signed out: only the passkey to get back in. The virtual authenticator answers the page's
  // autofill offer at once (a person would pick it from the email box's suggestions), so the page
  // usually signs in by itself; if not within a few seconds, the button does it. Never both at
  // once: a person doesn't, and two ceremonies racing is not what this checks.
  await ctx.clearCookies();
  await page.goto(`${base}/signin`);
  const signedIn = (u: URL) => u.pathname !== "/signin";
  const auto = await page.waitForURL(signedIn, { timeout: 6_000 }).then(
    () => true,
    () => false,
  );
  if (!auto) {
    await page.getByRole("button", { name: "Use my face, fingerprint or screen lock" }).click();
    await page.waitForURL(signedIn, { timeout: 20_000 });
  }
  await page.goto(`${base}/settings`);
  await page.getByText(`Signed in as ${WHO}`).waitFor();
  await page.screenshot({ path: `${out}/passkey-signed-in.png`, fullPage: true, caret: "initial" });
  const [s] = await pg()<{ method: string }[]>`
    select method from afterword.sessions where user_id = ${user.id} order by created_at desc limit 1`;
  if (s?.method !== "passkey") throw new Error(`the newest session came by ${s?.method}`);
  console.log(
    `ok: with no cookie, the passkey alone signed them back in (${auto ? "from the autofill offer" : "with the button"})`,
  );
  if (problems.length) throw new Error(problems.join("\n"));
  console.log("passkey check passed");
} finally {
  await browser.close();
  await closeDb();
}
