/**
 * Drives getting a plan out, in Chromium against the running app: Margaret presses "Download
 * everything" on her contents page, the browser saves one ZIP, a separate tool (Python's zipfile)
 * reads it whole, and its plan.html opens from the disk with no internet, showing her plan.
 * Screenshots the saved page into .local/shots. Local only.
 *   heavy pnpm exec tsx scripts/export-check.ts [port]
 */
import { execFileSync } from "node:child_process";
import { mkdir, mkdtemp } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { chromium } from "playwright";
import { root, sessionCookie } from "./local-env";

const port = Number(process.argv[2] ?? process.env.PORT ?? 3570);
const base = `http://localhost:${port}`;
const out = `${root}/.local/shots`;
await mkdir(out, { recursive: true });
const cookie = await sessionCookie(port, "margaret@example.com");
const { closeDb } = await import("../src/server/db");
await closeDb();

const browser = await chromium.launch({
  args: ["--use-angle=swiftshader", "--use-gl=angle", "--disable-gpu"],
});
try {
  const ctx = await browser.newContext({
    viewport: { width: 1280, height: 900 },
    acceptDownloads: true,
  });
  await ctx.addCookies([
    { ...cookie, domain: "localhost", path: "/", secure: true, httpOnly: true, sameSite: "Lax" },
  ]);
  const page = await ctx.newPage();
  await page.goto(`${base}/plans`);
  await page.waitForURL(/\/plan\/[^/]+$/);
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("link", { name: /^Download everything/ }).click(),
  ]);
  const dir = await mkdtemp(join(tmpdir(), "aw-export-check-"));
  const zip = join(dir, download.suggestedFilename());
  await download.saveAs(zip);
  if (!/^Margaret's plan, \d{4}-\d{2}-\d{2}\.zip$/.test(download.suggestedFilename())) {
    throw new Error(`the file was called ${download.suggestedFilename()}`);
  }
  const listed = JSON.parse(
    execFileSync("python3", [
      "-I",
      "-c",
      "import zipfile,json,sys;z=zipfile.ZipFile(sys.argv[1]);assert z.testzip() is None;z.extractall(sys.argv[2]);print(json.dumps(z.namelist()))",
      zip,
      dir,
    ]).toString(),
  ) as string[];
  const html = listed.find((n) => n.endsWith("/plan.html"));
  if (!html || !listed.some((n) => n.endsWith("/README.txt"))) {
    throw new Error(`the archive is missing its page or readme: ${listed.join(", ")}`);
  }
  console.log(`ok: one ZIP, read whole by another tool: ${listed.length} files`);

  // Offline: the page opens from the disk, and nothing it needs comes from anywhere else.
  await ctx.setOffline(true);
  const saved = await ctx.newPage();
  await saved.goto(`file://${join(dir, html)}`);
  await saved.getByRole("heading", { level: 1, name: "Margaret Ann Ellis" }).waitFor();
  await saved.getByRole("heading", { name: "Money and property" }).waitFor();
  await saved.setViewportSize({ width: 390, height: 900 });
  await saved.screenshot({
    path: `${out}/export-page-phone.png`,
    fullPage: true,
    caret: "initial",
  });
  console.log("ok: plan.html opens offline from the disk and shows her plan");
  console.log("export check passed");
} finally {
  await browser.close();
}
