/**
 * Passkeys: WebAuthn through SimpleWebAuthn (adapted from Overhead's auth/passkeys.ts and its
 * ADR-0061, UPSTREAM.md). User verification required (a face, a fingerprint or the device's PIN)
 * and discoverable credentials, so signing in needs no address first. The relying party is
 * PUBLIC_ORIGIN's host (afterword.diy; localhost in development) and only that origin is accepted.
 *
 * A challenge lives five minutes and is used once: for signing in it is stored under the browser
 * that asked (its sign-in cookie), for adding a passkey under the session.
 *
 * The emailed code stays as the way back in. Once a person has a passkey, one added in a sign-in
 * with a code waits a day before it works, so someone reading their mail can't quietly add a
 * lasting way in; and removing a working passkey needs a recent sign-in with a passkey.
 */
import {
  type AuthenticationResponseJSON,
  type AuthenticatorTransport,
  generateAuthenticationOptions,
  generateRegistrationOptions,
  type PublicKeyCredentialCreationOptionsJSON,
  type PublicKeyCredentialRequestOptionsJSON,
  type RegistrationResponseJSON,
  verifyAuthenticationResponse,
  verifyRegistrationResponse,
} from "@simplewebauthn/server";
import { isoBase64URL } from "@simplewebauthn/server/helpers";
import { z } from "zod";
import { randomToken } from "../crypto";
import { pg } from "../db";
import { env } from "../env";
import { type Actor, logEvent } from "../events";
import { noticeMail, sendQuietly } from "../mail";
import { FRESH_MS } from "./sessions";
import { type User, userById } from "./users";

export interface Passkey {
  id: string;
  user_id: string;
  credential_id: string;
  public_key: string;
  counter: number;
  transports: string[];
  device_type: string;
  backed_up: boolean;
  aaguid: string | null;
  name: string;
  waits_until: Date | null;
  created_at: Date;
  last_used_at: Date | null;
}

export const PASSKEY_LIMIT = 10;
const CHALLENGE_MS = 5 * 60_000;
export const WAIT_MS = 24 * 3600_000;
const NAME_MAX = 60;

export function relyingParty(): { rpID: string; origin: string; rpName: string } {
  const origin = new URL(env().PUBLIC_ORIGIN).origin;
  return { rpID: new URL(origin).hostname, origin, rpName: "Afterword" };
}

/** The user handle a passkey carries: the person's id, never their address. */
const handleOf = (userId: string) => isoBase64URL.fromUTF8String(userId);

// ---------------------------------------------------------------------------------------------
// Challenges

export async function sweepChallenges(): Promise<number> {
  const rows = await pg()`delete from afterword.webauthn_challenges where expires_at <= now()`;
  return rows.count;
}

/** How many passkey ceremonies one browser may have going at once (tabs, prompts). */
const CHALLENGES_KEPT = 5;

async function putChallenge(
  key: string,
  purpose: "signin" | "register",
  challenge: string,
  userId: string | null,
): Promise<void> {
  const expiresAt = new Date(Date.now() + CHALLENGE_MS);
  await pg()`
    insert into afterword.webauthn_challenges (key, purpose, challenge, user_id, expires_at)
    values (${key}, ${purpose}, ${challenge}, ${userId}, ${expiresAt})`;
  // One per ceremony, so two tabs don't undo each other; but only the newest few per browser.
  await pg()`
    delete from afterword.webauthn_challenges
    where key = ${key} and purpose = ${purpose} and challenge not in (
      select challenge from afterword.webauthn_challenges
      where key = ${key} and purpose = ${purpose}
      order by expires_at desc limit ${CHALLENGES_KEPT})`;
}

/**
 * The live challenge this answer was made for, removed as it's read, so it can't be used again.
 * An answer made for another challenge (an older ceremony on the same page, or a forgery) is
 * refused without spending the live one: the person's real answer still works.
 */
async function takeChallenge(
  key: string,
  purpose: "signin" | "register",
  answered: string | null,
): Promise<{ challenge: string; userId: string | null } | undefined> {
  if (!answered) return undefined;
  const [row] = await pg()<{ challenge: string; user_id: string | null; expires_at: Date }[]>`
    delete from afterword.webauthn_challenges
    where key = ${key} and purpose = ${purpose} and challenge = ${answered}
    returning challenge, user_id, expires_at`;
  if (!row || row.expires_at.getTime() <= Date.now()) return undefined;
  return { challenge: row.challenge, userId: row.user_id };
}

/** The challenge an answer was made for, from its clientDataJSON; null if it can't be read. */
function answeredChallenge(clientDataJSON: string): string | null {
  try {
    const c = JSON.parse(Buffer.from(clientDataJSON, "base64url").toString("utf8")) as {
      challenge?: unknown;
    };
    return typeof c.challenge === "string" ? c.challenge : null;
  } catch {
    return null;
  }
}

// ---------------------------------------------------------------------------------------------
// The answers, parsed at the edge

const B64URL = z
  .string()
  .min(1)
  .max(16_384)
  .regex(/^[A-Za-z0-9_-]+$/, "base64url");
const CredentialId = B64URL.max(1_400);
const Transports = z.array(z.string().max(20)).max(8).optional();
const Extensions = z.record(z.string(), z.unknown()).default({});

const Registration = z.object({
  id: CredentialId,
  rawId: CredentialId,
  type: z.literal("public-key"),
  response: z.object({
    clientDataJSON: B64URL,
    attestationObject: B64URL,
    transports: Transports,
    authenticatorData: B64URL.optional(),
    publicKey: B64URL.optional(),
    publicKeyAlgorithm: z.number().int().optional(),
  }),
  authenticatorAttachment: z.enum(["platform", "cross-platform"]).optional(),
  clientExtensionResults: Extensions,
});

const Authentication = z.object({
  id: CredentialId,
  rawId: CredentialId,
  type: z.literal("public-key"),
  response: z.object({
    clientDataJSON: B64URL,
    authenticatorData: B64URL,
    signature: B64URL,
    userHandle: B64URL.max(256).optional(),
  }),
  authenticatorAttachment: z.enum(["platform", "cross-platform"]).optional(),
  clientExtensionResults: Extensions,
});

/** A name the person gave, or the browser's: one plain line. */
export function passkeyName(raw: unknown, fallback: string): string {
  const s = typeof raw === "string" ? raw : "";
  const clean = s
    .replace(/[\p{Cc}\p{Cf}]/gu, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, NAME_MAX);
  return clean || fallback.slice(0, NAME_MAX);
}

// ---------------------------------------------------------------------------------------------
// Reads

export async function listPasskeys(userId: string): Promise<Passkey[]> {
  return pg()<Passkey[]>`
    select * from afterword.passkeys where user_id = ${userId} order by created_at`;
}

export const works = (p: Pick<Passkey, "waits_until">, now = new Date()): boolean =>
  !p.waits_until || p.waits_until <= now;

/** When a new passkey from this session would start working: now, unless it waits a day. */
export function waitFor(
  mine: Pick<Passkey, "waits_until">[],
  session: { method: string | null },
  now = new Date(),
): Date | null {
  if (session.method === "passkey") return null;
  return mine.some((p) => works(p, now)) ? new Date(now.getTime() + WAIT_MS) : null;
}

// ---------------------------------------------------------------------------------------------
// Adding one

export async function registrationOptions(
  sessionId: string,
  user: User,
  existing: Passkey[],
): Promise<PublicKeyCredentialCreationOptionsJSON> {
  const rp = relyingParty();
  const options = await generateRegistrationOptions({
    rpName: rp.rpName,
    rpID: rp.rpID,
    userName: user.email,
    userDisplayName: user.name?.trim() || user.email,
    userID: isoBase64URL.toBuffer(handleOf(user.id)),
    attestationType: "none",
    excludeCredentials: existing.map((p) => ({
      id: p.credential_id,
      transports: p.transports as AuthenticatorTransport[],
    })),
    authenticatorSelection: { residentKey: "required", userVerification: "required" },
  });
  await putChallenge(`session:${sessionId}`, "register", options.challenge, user.id);
  return options;
}

export type Added =
  | { kind: "ok"; passkey: Passkey }
  | { kind: "no_challenge" | "bad_answer" | "failed" | "taken" | "too_many"; message: string };

export async function addPasskey(
  sessionId: string,
  user: User,
  raw: unknown,
  name: string,
  waitsUntil: Date | null,
): Promise<Added> {
  const parsed = Registration.safeParse(raw);
  if (!parsed.success) {
    return {
      kind: "bad_answer",
      message: "Your device's answer wasn't a passkey. Try again.",
    };
  }
  const challenge = await takeChallenge(
    `session:${sessionId}`,
    "register",
    answeredChallenge(parsed.data.response.clientDataJSON),
  );
  if (!challenge || challenge.userId !== user.id) {
    return { kind: "no_challenge", message: "That took a little too long. Try again." };
  }
  const rp = relyingParty();
  let info: Awaited<ReturnType<typeof verifyRegistrationResponse>>["registrationInfo"];
  try {
    const v = await verifyRegistrationResponse({
      response: parsed.data as RegistrationResponseJSON,
      expectedChallenge: challenge.challenge,
      expectedOrigin: rp.origin,
      expectedRPID: rp.rpID,
      requireUserVerification: true,
    });
    if (!v.verified) throw new Error("not verified");
    info = v.registrationInfo;
  } catch {
    return { kind: "failed", message: "That passkey couldn't be checked. Try again." };
  }
  if ((await listPasskeys(user.id)).length >= PASSKEY_LIMIT) {
    return { kind: "too_many", message: `You have ${PASSKEY_LIMIT} passkeys. Remove one first.` };
  }
  const [passkey] = await pg()<Passkey[]>`
    insert into afterword.passkeys
      (id, user_id, credential_id, public_key, counter, transports, device_type, backed_up, aaguid, name, waits_until)
    values (${`pk_${randomToken(9)}`}, ${user.id}, ${info.credential.id},
            ${isoBase64URL.fromBuffer(info.credential.publicKey)}, ${info.credential.counter},
            ${pg().json(info.credential.transports ?? [])}, ${info.credentialDeviceType},
            ${info.credentialBackedUp}, ${info.aaguid}, ${name}, ${waitsUntil})
    on conflict (credential_id) do nothing
    returning *`;
  if (!passkey) return { kind: "taken", message: "That passkey is already added." };
  return { kind: "ok", passkey };
}

// ---------------------------------------------------------------------------------------------
// Signing in with one

export async function signinOptions(asker: string): Promise<PublicKeyCredentialRequestOptionsJSON> {
  const rp = relyingParty();
  const options = await generateAuthenticationOptions({
    rpID: rp.rpID,
    userVerification: "required",
  });
  await putChallenge(asker, "signin", options.challenge, null);
  return options;
}

export type SignedIn =
  | { kind: "ok"; user: User; passkey: Passkey }
  | {
      kind: "no_challenge" | "bad_answer" | "unknown" | "failed" | "waiting";
      message: string;
      passkeyId?: string;
    };

export async function verifySignin(asker: string, raw: unknown): Promise<SignedIn> {
  const parsed = Authentication.safeParse(raw);
  if (!parsed.success) {
    return {
      kind: "bad_answer",
      message: "Your device's answer wasn't a passkey. Try again.",
    };
  }
  const answer = parsed.data;
  const challenge = await takeChallenge(
    asker,
    "signin",
    answeredChallenge(answer.response.clientDataJSON),
  );
  if (!challenge) {
    return { kind: "no_challenge", message: "That took a little too long. Try again." };
  }
  const [passkey] = await pg()<Passkey[]>`
    select * from afterword.passkeys where credential_id = ${answer.id}`;
  const refused = {
    kind: "unknown",
    message:
      "Afterword doesn't recognise that passkey. It may have been removed. Sign in with an emailed code instead.",
  } as const;
  if (!passkey) return refused;
  const rp = relyingParty();
  let next: { newCounter: number; credentialBackedUp: boolean };
  try {
    const v = await verifyAuthenticationResponse({
      response: answer as AuthenticationResponseJSON,
      expectedChallenge: challenge.challenge,
      expectedOrigin: rp.origin,
      expectedRPID: rp.rpID,
      credential: {
        id: passkey.credential_id,
        publicKey: isoBase64URL.toBuffer(passkey.public_key),
        counter: passkey.counter,
        transports: passkey.transports as AuthenticatorTransport[],
      },
      requireUserVerification: true,
    });
    if (!v.verified) throw new Error("not verified");
    next = v.authenticationInfo;
  } catch {
    return refused;
  }
  if (answer.response.userHandle && answer.response.userHandle !== handleOf(passkey.user_id)) {
    return { kind: "failed", message: "That passkey couldn't be checked.", passkeyId: passkey.id };
  }
  const now = new Date();
  if (!works(passkey, now)) {
    return {
      kind: "waiting",
      message: `This passkey was added with an emailed code, so it starts working on ${passkey.waits_until!.toUTCString()}. Until then, sign in with an emailed code.`,
      passkeyId: passkey.id,
    };
  }
  const user = await userById(passkey.user_id);
  if (!user) return refused;
  // Counted forward only: two answers racing from a cloned key can't both pass. A synced passkey
  // keeps its counter at 0, and there's nothing to compare.
  const [used] = await pg()<Passkey[]>`
    update afterword.passkeys
    set counter = ${next.newCounter}, backed_up = ${next.credentialBackedUp}, last_used_at = ${now}
    where id = ${passkey.id}
      and ${next.newCounter === 0 ? pg()`counter = 0` : pg()`counter < ${next.newCounter}`}
    returning *`;
  if (!used) {
    return { kind: "failed", message: "That passkey couldn't be checked.", passkeyId: passkey.id };
  }
  return { kind: "ok", user, passkey: used };
}

// ---------------------------------------------------------------------------------------------
// Renaming and removing (each person their own)

export async function renamePasskey(
  actor: Actor,
  userId: string,
  id: string,
  name: string,
): Promise<boolean> {
  const rows = await pg()`
    update afterword.passkeys set name = ${name} where id = ${id} and user_id = ${userId}`;
  if (!rows.count) return false;
  await logEvent(actor, { action: "auth.passkey_renamed", detail: { passkey: id } });
  return true;
}

export type Removed =
  | { kind: "ok"; sessionsEnded: number }
  | { kind: "not_found" | "not_fresh" | "needs_passkey"; message: string };

export async function removePasskey(
  actor: Actor,
  user: { id: string; email: string },
  session: { id: string; created_at: Date; method: string | null },
  id: string,
  now = new Date(),
): Promise<Removed> {
  const [found] = await pg()<Passkey[]>`
    select * from afterword.passkeys where id = ${id} and user_id = ${user.id}`;
  if (!found) return { kind: "not_found", message: "That passkey is already gone." };
  if (now.getTime() - session.created_at.getTime() > FRESH_MS) {
    return {
      kind: "not_fresh",
      message: "To remove a passkey, sign in again first. It keeps your account safe.",
    };
  }
  if (works(found, now) && session.method !== "passkey") {
    return {
      kind: "needs_passkey",
      message: "To remove a passkey that works, sign in with a passkey first.",
    };
  }
  const [row] = await pg()<{ name: string }[]>`
    delete from afterword.passkeys where id = ${id} and user_id = ${user.id} returning name`;
  if (!row) return { kind: "not_found", message: "That passkey is already gone." };
  const ended = await pg()`
    delete from afterword.sessions where passkey_id = ${id} and id <> ${session.id}`;
  await logEvent(actor, {
    action: "auth.passkey_removed",
    detail: { passkey: id, sessionsEnded: ended.count },
  });
  await sendQuietly(
    noticeMail(
      user.email,
      "A passkey was removed",
      [
        `The passkey "${row.name}" can no longer sign in to your Afterword account.`,
        "If you didn't remove it, sign in, open Settings, and sign out everywhere else.",
      ],
      `passkey-removed:${id}`,
    ),
  );
  return { kind: "ok", sessionsEnded: ended.count };
}
