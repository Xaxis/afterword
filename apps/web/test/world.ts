/** People and plans for a test: each call makes new ones, so test files never share state. */
import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { inject } from "vitest";
import { ensureUser, type User } from "../src/server/auth/users";
import { randomId } from "../src/server/crypto";
import type { Actor } from "../src/server/events";
import { createPlan, type OpenPlan, openPlan } from "../src/server/plan/access";

export function siteActor(u: User): Actor {
  return { id: `user:${u.id}`, label: u.name ?? u.email, via: "site", userId: u.id };
}

export async function person(name = "Test"): Promise<User> {
  const email = `${name.toLowerCase()}.${randomId(8).toLowerCase()}@example.com`;
  const { user } = await ensureUser(email);
  return { ...user, name };
}

export async function planFor(u: User, name = "Margaret Ellis"): Promise<OpenPlan> {
  const id = await createPlan(siteActor(u), u, { name });
  return openPlan(siteActor(u), u.id, id);
}

export async function open(u: User, planId: string): Promise<OpenPlan> {
  return openPlan(siteActor(u), u.id, planId);
}

/** Mail written to the test's mail folder for one address, newest last. */
export async function mailTo(address: string): Promise<{ subject: string; text: string }[]> {
  const dir = inject("mailDir");
  let names: string[] = [];
  try {
    names = (await readdir(dir)).sort();
  } catch {
    return [];
  }
  const out: { subject: string; text: string }[] = [];
  for (const n of names) {
    if (!n.endsWith(".json")) continue;
    const m = JSON.parse(await readFile(join(dir, n), "utf8"));
    if (m.to === address) out.push({ subject: m.subject, text: m.text });
  }
  return out;
}

/** The invitation token in the latest invitation mail to an address. */
export async function inviteToken(address: string): Promise<string> {
  const mails = await mailTo(address);
  const last = mails.at(-1);
  const m = last?.text.match(/\/invite\/([A-Za-z0-9_-]{43})/);
  if (!m) throw new Error(`no invitation mail for ${address}`);
  return m[1]!;
}
