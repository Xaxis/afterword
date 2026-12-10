/**
 * Screenshots of pages at phone and desktop widths, signed in as the demo people, into
 * .local/shots. Run against pnpm dev on its port after scripts/demo.ts. Usage:
 *   heavy pnpm exec tsx scripts/shots.ts [port] [filter]   (DARK=1 for dark pages)
 * Chromium on SwiftShader (never the GPU), as this box asks.
 */
import { mkdir } from "node:fs/promises";
import { chromium } from "playwright";
import { root, sessionCookie } from "./local-env";

const port = Number(process.argv[2] ?? process.env.PORT ?? 3570);
const filter = process.argv[3];
const base = `http://localhost:${port}`;
const out = `${root}/.local/shots`;
await mkdir(out, { recursive: true });

const { listPlans } = await (async () => {
  await sessionCookie(port, "margaret@example.com");
  return import("../src/server/plan/access");
})();
const { userByEmail } = await import("../src/server/auth/users");
const mom = await userByEmail("margaret@example.com");
const planId = (await listPlans(mom!.id))[0]!.id;
const { listItems } = await import("../src/server/plan/items");
const { openPlan } = await import("../src/server/plan/access");
const p = await openPlan(
  { id: `user:${mom!.id}`, label: "shots", via: "site", userId: mom!.id },
  mom!.id,
  planId,
);
const items = await listItems(p);
const bank = items.find((i) => i.kind.key === "bank_account")!;
const letter = items.find((i) => i.kind.key === "letter")!;

const pages: { name: string; path: string; as?: string }[] = [
  { name: "home", path: "/", as: "" },
  { name: "signin", path: "/signin", as: "" },
  { name: "how", path: "/how-it-works", as: "" },
  { name: "plans", path: "/plans" },
  { name: "contents", path: `/plan/${planId}` },
  { name: "chapter-money", path: `/plan/${planId}/s/money` },
  { name: "chapter-people", path: `/plan/${planId}/s/people` },
  { name: "next", path: `/plan/${planId}/next` },
  { name: "count", path: `/plan/${planId}/count` },
  { name: "add-bank", path: `/plan/${planId}/add/bank_account` },
  { name: "entry-bank", path: `/plan/${planId}/e/${bank.id}` },
  { name: "entry-letter", path: `/plan/${planId}/e/${letter.id}` },
  { name: "share", path: `/plan/${planId}/e/${bank.id}/share` },
  { name: "circle", path: `/plan/${planId}/circle` },
  { name: "invite", path: `/plan/${planId}/circle/invite` },
  { name: "welcome", path: `/plan/${planId}/welcome` },
  { name: "settings", path: "/settings" },
  { name: "print", path: `/plan/${planId}/print` },
  { name: "release", path: `/plan/${planId}/release` },
  { name: "notes", path: `/plan/${planId}/notes` },
  { name: "edit-bank", path: `/plan/${planId}/e/${bank.id}/edit` },
  { name: "delete", path: `/plan/${planId}/delete` },
  { name: "removed", path: `/plan/${planId}/removed` },
  { name: "notes-email", path: `/plan/${planId}/notes/email` },
  { name: "help", path: "/help" },
  { name: "privacy", path: "/privacy", as: "" },
  { name: "report", path: `/plan/${planId}/report`, as: "tom@example.com" },
  { name: "contents-helper", path: `/plan/${planId}`, as: "sarah@example.com" },
  { name: "contents-trusted", path: `/plan/${planId}`, as: "tom@example.com" },
];

const browser = await chromium.launch({
  args: ["--use-angle=swiftshader", "--use-gl=angle", "--disable-gpu"],
});
const cookies = new Map<string, { name: string; value: string }>();
for (const pg of pages.filter((x) => !filter || x.name.includes(filter))) {
  const who = pg.as ?? "margaret@example.com";
  if (who && !cookies.has(who)) cookies.set(who, await sessionCookie(port, who));
  for (const [label, width, height] of [
    ["phone", 390, 844],
    ["desktop", 1280, 900],
  ] as const) {
    // DARK=1 shoots the dark pages, as a device set to dark would see them.
    const dark = process.env.DARK === "1";
    const ctx = await browser.newContext({
      viewport: { width, height },
      deviceScaleFactor: 1,
      colorScheme: dark ? "dark" : "light",
    });
    if (who)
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
    const page = await ctx.newPage();
    const res = await page.goto(base + pg.path, { waitUntil: "networkidle" });
    await page.screenshot({
      path: `${out}/${pg.name}-${label}${process.env.DARK === "1" ? "-dark" : ""}.png`,
      fullPage: true,
      caret: "initial",
    });
    console.log(`${pg.name}-${label}: ${res?.status()} ${page.url().replace(base, "")}`);
    await ctx.close();
  }
}
await browser.close();
const { closeDb } = await import("../src/server/db");
await closeDb();
