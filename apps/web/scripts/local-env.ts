/**
 * The settings a local run uses in place of production's: its own database (embedded Postgres,
 * one per dev port), mail and files in .local, and keys derived on this machine, so production
 * keys never touch a local database. Shared by pnpm dev, the demo seed and the page shots.
 */
import { createHash } from "node:crypto";
import { resolve } from "node:path";

export const root = resolve(import.meta.dirname, "../../..");
export const APP_PASSWORD = "localDevAppRolePassword0123456789";

export function localPorts(port: number) {
  const pgPort = Number(process.env.PG_PORT ?? 55570 + (port - 3570));
  const pgDir = `${root}/.local/pg-${pgPort}`;
  return { pgPort, pgDir };
}

const local = (name: string) =>
  createHash("sha256").update(`afterword-local-${name}`).digest().toString("base64");

/** Settings that reach production services: a local run never has them. */
export const PRODUCTION_ONLY = [
  "SUPABASE_URL",
  "SUPABASE_SECRET_KEY",
  "OVERLOOK_INGEST_URL",
  "OVERLOOK_KEY",
  "OVERLOOK_BEAT_RELEASE",
  "OVERLOOK_BEAT_MAINTAIN",
] as const;

export function localEnv(port: number): Record<string, string> {
  const { pgPort } = localPorts(port);
  return {
    DATABASE_URL: `postgres://afterword_app:${APP_PASSWORD}@127.0.0.1:${pgPort}/postgres`,
    PUBLIC_ORIGIN: `http://localhost:${port}`,
    MAIL_DIR: `${root}/.local/mail-${port}`,
    STORAGE_DIR: `${root}/.local/storage-${port}`,
    AFTERWORD_MASTER_KEY: local("master"),
    CODE_SECRET: local("code"),
    CRON_SECRET: "local-cron-secret-0123456789",
    // Never the real key: a local run that somehow skips MAIL_DIR fails instead of mailing anyone.
    RESEND_API_KEY: "re_local_never_sends",
    SUPABASE_SECRET_KEY: "",
    SUPABASE_URL: "",
    OVERLOOK_INGEST_URL: "",
    OVERLOOK_KEY: "",
    OVERLOOK_BEAT_RELEASE: "",
    OVERLOOK_BEAT_MAINTAIN: "",
  };
}

/** Points this process at the local database, and refuses to go on if that isn't where it points. */
export function pointAtLocalDb(port: number) {
  Object.assign(process.env, localEnv(port));
  for (const k of PRODUCTION_ONLY) delete process.env[k];
  if (!/@127\.0\.0\.1:\d+\//.test(process.env.DATABASE_URL ?? "")) {
    throw new Error("this works only against the local database");
  }
}

/** A signed-in session for someone on the local database, as a Cookie value. Local only. */
export async function sessionCookie(
  port: number,
  email: string,
  name?: string,
): Promise<{ name: string; value: string }> {
  pointAtLocalDb(port);
  const { ensureUser, setName } = await import("../src/server/auth/users");
  const { COOKIE, createSession } = await import("../src/server/auth/sessions");
  const { user } = await ensureUser(email);
  if (name && !user.name) await setName(user.id, name);
  const { token } = await createSession(user, {
    userAgent: "local shots",
    ipPrefix: "local",
    method: "code",
  });
  return { name: COOKIE, value: token };
}
