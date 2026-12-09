#!/usr/bin/env node
/**
 * Sets up notes by email once Afterword has a Resend team of its own. Any full-access key on a team
 * reads every email the team receives, so notes never come in on the team the other projects share.
 *
 * The owner, in Resend: make a team just for Afterword, make a full-access API key in it, and put it
 * in .env as RESEND_INBOUND_KEY. Then:
 *
 *   node tools/inbound-setup.mjs
 *
 * It refuses a key whose team has any other domain, adds in.afterword.diy with receiving on (and
 * sending off), adds the email.received webhook for https://afterword.diy/api/inbound/resend, writes
 * the webhook's signing secret into .env as RESEND_WEBHOOK_SECRET (never printed), and prints the one
 * MX record to add at Namecheap. Safe to run again. After it: node tools/env.mjs && tools/deploy.sh
 */
import { chmodSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const DOMAIN = "in.afterword.diy";
const ENDPOINT = "https://afterword.diy/api/inbound/resend";
const root = fileURLToPath(new URL("..", import.meta.url));
const envPath = `${root}.env`;
const text = readFileSync(envPath, "utf8");
const env = Object.fromEntries(
  text
    .split("\n")
    .filter((l) => /^[A-Z_]+=/.test(l))
    .map((l) => {
      const i = l.indexOf("=");
      return [l.slice(0, i), l.slice(i + 1).replace(/^"(.*)"$/, "$1")];
    }),
);
const key = env.RESEND_INBOUND_KEY;
if (!key) throw new Error("put the new team's full-access key in .env as RESEND_INBOUND_KEY first");
if (key === env.RESEND_FULL_KEY || key === env.RESEND_API_KEY) {
  throw new Error("RESEND_INBOUND_KEY must be a key from a Resend team of Afterword's own");
}

async function resend(method, path, body) {
  const res = await fetch(`https://api.resend.com${path}`, {
    method,
    headers: {
      authorization: `Bearer ${key}`,
      "content-type": "application/json",
      "user-agent": "afterword-setup",
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const out = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`Resend ${method} ${path}: ${res.status} ${out.message ?? ""}`);
  return out;
}

const domains = (await resend("GET", "/domains")).data ?? [];
const others = domains.filter((d) => d.name !== DOMAIN).map((d) => d.name);
if (others.length) {
  throw new Error(`this key's team also has ${others.join(", ")}: notes need a team of their own`);
}
let domain = domains.find((d) => d.name === DOMAIN);
if (!domain) {
  domain = await resend("POST", "/domains", {
    name: DOMAIN,
    region: "us-east-1",
    capabilities: { sending: "disabled", receiving: "enabled" },
  });
  console.log(`added ${DOMAIN}`);
}
const full = await resend("GET", `/domains/${domain.id}`);
console.log(`${DOMAIN}: ${full.status}; receiving ${full.capabilities?.receiving ?? "?"}`);
for (const r of full.records ?? []) {
  if (r.type === "MX" || r.record === "Receiving") {
    console.log(
      `  add at Namecheap: ${r.type} host=${r.name} value=${r.value} priority=${r.priority ?? ""}`,
    );
  }
}

const hooks = (await resend("GET", "/webhooks")).data ?? [];
if (hooks.some((h) => h.endpoint === ENDPOINT)) {
  if (!env.RESEND_WEBHOOK_SECRET) {
    throw new Error(
      "the webhook exists but .env has no RESEND_WEBHOOK_SECRET: delete it in Resend and run again",
    );
  }
  console.log("webhook already there");
} else {
  const made = await resend("POST", "/webhooks", {
    endpoint: ENDPOINT,
    events: ["email.received"],
  });
  const line = `RESEND_WEBHOOK_SECRET=${made.signing_secret}`;
  const next = /^RESEND_WEBHOOK_SECRET=.*$/m.test(text)
    ? text.replace(/^RESEND_WEBHOOK_SECRET=.*$/m, line)
    : `${text.replace(/\n?$/, "\n")}${line}\n`;
  if (readFileSync(envPath, "utf8") !== text)
    throw new Error(".env changed while this ran: run it again");
  writeFileSync(envPath, next);
  chmodSync(envPath, 0o600);
  console.log("webhook added; its signing secret is in .env as RESEND_WEBHOOK_SECRET");
}
console.log("next: node tools/env.mjs && tools/deploy.sh");
