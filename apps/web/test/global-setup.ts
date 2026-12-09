/**
 * Starts one throwaway Postgres for the whole test run and migrates it as production is migrated:
 * the schema owner applies migrations, then the app's own role gets only what the app needs. Tests
 * connect as that role, so what they prove holds for the running app (UPSTREAM.md: Overhead's
 * test/global-setup.ts).
 */
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { TestProject } from "vitest/node";
import { migrateDatabase } from "../src/server/db/migrate";

// embedded-postgres installs async-exit-hook on import. Its beforeExit handler calls
// process.exit(0), which turns every failing run into exit 0. Teardown below stops Postgres, so
// drop every listener the hook added.
const EVENTS = [
  "exit",
  "beforeExit",
  "SIGHUP",
  "SIGINT",
  "SIGTERM",
  "SIGBREAK",
  "message",
] as const;
const before = new Map(EVENTS.map((e) => [e, new Set(process.listeners(e))]));
const { freePort, startPostgres } = await import("./postgres");
for (const e of EVENTS) {
  for (const l of process.listeners(e)) {
    if (!before.get(e)!.has(l)) process.off(e, l as (...args: unknown[]) => void);
  }
}

export const APP_PASSWORD = "testAppRolePassword0123456789";

export default async function setup(project: TestProject) {
  const port = await freePort();
  const pg = await startPostgres({
    dir: join(tmpdir(), `afterword-test-pg-${port}`),
    port,
    persistent: false,
  });
  await migrateDatabase(pg.url, { appPassword: APP_PASSWORD });
  // Mail and stored files in folders of this run's own, so runs side by side don't read each
  // other's codes.
  const scratch = await mkdtemp(join(tmpdir(), "afterword-test-"));
  project.provide("mailDir", join(scratch, "mail"));
  project.provide("storageDir", join(scratch, "storage"));
  project.provide("adminUrl", pg.url);
  project.provide(
    "databaseUrl",
    pg.url.replace("postgres:postgres@", `afterword_app:${APP_PASSWORD}@`),
  );
  return async () => {
    await pg.stop();
    await rm(scratch, { recursive: true, force: true });
  };
}

declare module "vitest" {
  export interface ProvidedContext {
    databaseUrl: string;
    adminUrl: string;
    mailDir: string;
    storageDir: string;
  }
}
