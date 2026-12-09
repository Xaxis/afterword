#!/usr/bin/env node
/**
 * Copies Afterword's settings from .env to the Vercel project "afterword" (production), so they
 * live in one place. Values are read from the file and sent in request bodies: never printed, never
 * on a command line. Prints only names. From Overhead's tools/env.mjs (UPSTREAM.md).
 *
 *   node tools/env.mjs           set them all
 *   node tools/env.mjs --check   only list what production has (names), fail if any is missing
 */
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const env = Object.fromEntries(
  readFileSync(`${root}.env`, "utf8")
    .split("\n")
    .filter((l) => /^[A-Z_]+=/.test(l))
    .map((l) => {
      const i = l.indexOf("=");
      return [l.slice(0, i), l.slice(i + 1).replace(/^"(.*)"$/, "$1")];
    }),
);

// What the running app reads (apps/web/src/server/env.ts). Optional ones go only when set:
// production can't send mail until RESEND_API_KEY (a sending key for afterword.diy only) exists.
const OPTIONAL = [
  "RESEND_API_KEY",
  "OVERLOOK_INGEST_URL",
  "OVERLOOK_KEY",
  "OVERLOOK_BEAT_RELEASE",
  "OVERLOOK_BEAT_MAINTAIN",
  "STATS_TOKEN",
];
// Notes by email: the inbound key and the webhook's secret, both or neither.
const inbound = ["RESEND_INBOUND_KEY", "RESEND_WEBHOOK_SECRET"].filter((k) => env[k]);
if (inbound.length === 1)
  throw new Error(`.env has ${inbound[0]} but not the other inbound setting`);
// Any full-access key on a team reads every email that team receives: notes come in only on a
// Resend team of Afterword's own, never the team the other projects share.
if (env.RESEND_INBOUND_KEY && env.RESEND_INBOUND_KEY === env.RESEND_FULL_KEY) {
  throw new Error("RESEND_INBOUND_KEY is the shared team's key: notes need a team of their own");
}
const SECRETS = [
  "CODE_SECRET",
  "AFTERWORD_MASTER_KEY",
  "CRON_SECRET",
  "DATABASE_URL",
  "SUPABASE_SECRET_KEY",
  "ANTHROPIC_API_KEY",
  ...OPTIONAL.filter((k) => env[k]),
  ...inbound,
];
const PLAIN = {
  PUBLIC_ORIGIN: "https://afterword.diy",
  MAIL_FROM: env.MAIL_FROM,
  SUPABASE_URL: env.SUPABASE_URL,
};
// Scripts' keys: never in production.
const NEVER = [
  "DATABASE_URL_ADMIN",
  "DATABASE_URL_SESSION",
  "SUPABASE_TOKEN",
  "SUPABASE_DB_PASSWORD",
  "AFTERWORD_APP_DB_PASSWORD",
  "RESEND_FULL_KEY",
  "VERCEL_TOKEN",
  "VERCEL_BYPASS",
];
if (env.RESEND_API_KEY && env.RESEND_API_KEY === env.RESEND_FULL_KEY) {
  throw new Error("RESEND_API_KEY is the full-access key: production gets a sending key only");
}

const { VERCEL_TOKEN: token, VERCEL_TEAM_ID: team, VERCEL_PROJECT_ID: project } = env;
const api = async (method, path, body) => {
  const res = await fetch(
    `https://api.vercel.com${path}${path.includes("?") ? "&" : "?"}teamId=${team}`,
    {
      method,
      headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
      ...(body ? { body: JSON.stringify(body) } : {}),
    },
  );
  const data = await res.json();
  if (!res.ok)
    throw new Error(`${method} ${path.split("?")[0]}: ${res.status} ${data.error?.code ?? ""}`);
  return data;
};

const wanted = [...SECRETS, ...Object.keys(PLAIN)];
if (!process.argv.includes("--check")) {
  for (const key of SECRETS) {
    if (!env[key]) throw new Error(`.env has no ${key}`);
    await api("POST", `/v10/projects/${project}/env?upsert=true`, {
      key,
      value: env[key],
      type: "sensitive",
      target: ["production"],
    });
  }
  for (const [key, value] of Object.entries(PLAIN)) {
    if (!value) throw new Error(`no value for ${key}`);
    await api("POST", `/v10/projects/${project}/env?upsert=true`, {
      key,
      value,
      type: "encrypted",
      target: ["production"],
    });
  }
  console.log(`env: set ${wanted.join(", ")}`);
}
const { envs } = await api("GET", `/v9/projects/${project}/env`);
const have = new Set(envs.filter((e) => e.target?.includes("production")).map((e) => e.key));
const leaked = NEVER.filter((k) => have.has(k));
const missing = wanted.filter((k) => !have.has(k));
console.log(`env: production has ${[...have].sort().join(", ")}`);
if (leaked.length) {
  console.error(`env: production must not have ${leaked.join(", ")}`);
  process.exit(1);
}
if (missing.length) {
  console.error(`env: missing ${missing.join(", ")}`);
  process.exit(1);
}
