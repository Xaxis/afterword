/**
 * pnpm dev: a local Postgres (embedded, kept in .local/pg-<port>), migrated as production is (the
 * app connects as afterword_app), and the app on :3570 pointed at it. Mail goes to
 * .local/mail-<port> instead of Resend; files to .local/storage-<port>. Production keys never touch
 * a local database (scripts/local-env.ts). From Overhead's scripts/dev.ts (UPSTREAM.md).
 *
 * --prod builds and serves a production build (real CSP, no dev overlay). On this shared box the
 * build is the heavy part: `--prod --build-only` builds and exits (run it under `heavy`), and
 * `--prod --built` serves that build.
 */
import { spawn, spawnSync } from "node:child_process";
import { existsSync, rmSync } from "node:fs";
import { resolve } from "node:path";
import { migrateDatabase } from "../src/server/db/migrate";
import { startPostgres } from "../test/postgres";
import { APP_PASSWORD, localEnv, localPorts } from "./local-env";

const port = Number(process.env.PORT ?? 3570);
const prod = process.argv.includes("--prod");
const buildOnly = prod && process.argv.includes("--build-only");
const built = prod && process.argv.includes("--built");
const { pgPort, pgDir } = localPorts(port);
const pg = await startPostgres({ dir: pgDir, port: pgPort, persistent: true });
await migrateDatabase(pg.url, { appPassword: APP_PASSWORD });

const distDir = `.next-${prod ? "prod" : "dev"}-${port}`;
const dist = resolve(import.meta.dirname, "..", distDir);
const env: NodeJS.ProcessEnv = { ...process.env, ...localEnv(port), NEXT_DIST_DIR: distDir };
for (const k of [
  "SUPABASE_URL",
  "SUPABASE_SECRET_KEY",
  "OVERLOOK_INGEST_URL",
  "OVERLOOK_KEY",
  "VERCEL",
])
  delete env[k];
if (built) {
  if (!existsSync(resolve(dist, "BUILD_ID"))) {
    console.error(`${distDir} has no build: run with --prod --build-only first.`);
    await pg.stop();
    process.exit(1);
  }
} else {
  rmSync(dist, { recursive: true, force: true });
}
if (prod && !built) {
  const build = spawnSync("pnpm", ["exec", "next", "build"], { stdio: "inherit", env });
  if (build.status !== 0 || buildOnly) {
    await pg.stop();
    process.exit(build.status ?? 1);
  }
}
console.log(
  `${prod ? "prod" : "dev"}: database on ${pgPort}; mail in .local/mail-${port}; app on http://localhost:${port}`,
);
const next = spawn("pnpm", ["exec", "next", prod ? "start" : "dev", "--port", String(port)], {
  stdio: "inherit",
  env,
});
const stop = async () => {
  next.kill("SIGTERM");
  await pg.stop();
  process.exit(0);
};
process.on("SIGINT", stop);
process.on("SIGTERM", stop);
next.on("exit", async (code) => {
  await pg.stop();
  process.exit(code ?? 0);
});
