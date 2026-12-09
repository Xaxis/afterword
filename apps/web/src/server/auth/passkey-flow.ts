/**
 * Passkeys over HTTP (adapted from Overhead's auth/passkey-flow.ts, UPSTREAM.md): two steps to
 * sign in, two to add one, each a same-origin JSON POST. Signing in needs no address: the browser
 * offers the passkeys it holds for this site, and the one chosen names its person. Adding one
 * needs a sign-in from the last 15 minutes, because a passkey is a new way in, and the person is
 * emailed about each one added.
 */
import { sha256 } from "../crypto";
import { type Actor, logEvent, systemActor } from "../events";
import { json, readBody, refuse, slowDown } from "../http";
import { noticeMail, sendQuietly } from "../mail";
import {
  askerCookie,
  askerOf,
  askerToken,
  CLEAR_ASKER,
  DEVICE_COOKIE,
  deviceCookie,
  readCookie,
} from "./browser";
import { take } from "./limits";
import {
  addPasskey,
  listPasskeys,
  PASSKEY_LIMIT,
  passkeyName,
  registrationOptions,
  signinOptions,
  verifySignin,
  waitFor,
} from "./passkeys";
import { browserName, clientIp, ipPrefix } from "./people";
import { COOKIE, cookieFor, createSession, findSession, isFresh } from "./sessions";
import { userById } from "./users";

const H = 3600;
const ANSWER_MAX = 32_768;
const AUDITED_REFUSALS = 300;

/** A browser someone has signed in on is counted on its own; anything else per network. */
function counted(req: Request, ip: string): string {
  const device = readCookie(req, DEVICE_COOKIE);
  return device ? `device:${sha256(device).slice(0, 16)}` : ip;
}

const actorOf = (u: { id: string; email: string; name: string | null }): Actor => ({
  id: `user:${u.id}`,
  label: u.name?.trim() || u.email,
  via: "site",
  userId: u.id,
});

export async function passkeyOptions(req: Request): Promise<Response> {
  const input = await readBody(req);
  if (input instanceof Response) return input;
  const ip = ipPrefix(clientIp(req.headers));
  const taken = await take([
    { name: "passkey-ask-h", who: counted(req, ip), limit: 120, windowSec: H },
  ]);
  if (!taken.ok) return slowDown(taken.retryAfterSec);
  const token = askerToken(req);
  const options = await signinOptions(sha256(token));
  return json(200, { options }, { "set-cookie": askerCookie(token) });
}

export async function passkeyVerify(req: Request): Promise<Response> {
  const input = await readBody(req, ANSWER_MAX);
  if (input instanceof Response) return input;
  const ip = ipPrefix(clientIp(req.headers));
  const taken = await take([
    { name: "passkey-try-h", who: counted(req, ip), limit: 60, windowSec: H },
  ]);
  if (!taken.ok) return slowDown(taken.retryAfterSec);
  const asker = askerOf(req);
  if (!asker) return refuse(410, "no_challenge", "That took a little too long. Please try again.");
  const r = await verifySignin(asker, input.response);
  if (r.kind !== "ok") {
    if (r.passkeyId) {
      const room = await take([
        { name: "passkey-refused-all-h", who: "all", limit: AUDITED_REFUSALS, windowSec: H },
      ]);
      if (room.ok) {
        await logEvent(systemActor("signin"), {
          action: "auth.passkey_refused",
          detail: { ip, why: r.kind, passkey: r.passkeyId },
        });
      }
    }
    return refuse(r.kind === "no_challenge" ? 410 : 400, r.kind, r.message);
  }
  const userAgent = browserName(req.headers.get("user-agent"));
  const { token, session } = await createSession(r.user, {
    userAgent,
    ipPrefix: ip,
    method: "passkey",
    passkeyId: r.passkey.id,
  });
  await logEvent(actorOf(r.user), {
    action: "auth.signed_in",
    detail: {
      ip,
      session: session.id,
      browser: userAgent,
      method: "passkey",
      passkey: r.passkey.id,
    },
  });
  return json(200, { ok: true }, [
    ["set-cookie", cookieFor(token, session)],
    ["set-cookie", deviceCookie(r.user.email, new Date())],
    ["set-cookie", CLEAR_ASKER],
  ]);
}

async function recentSession(req: Request) {
  const found = await findSession(readCookie(req, COOKIE));
  if (!found) return refuse(401, "signed_out", "Please sign in first.");
  const user = await userById(found.session.user_id);
  if (!user) return refuse(401, "signed_out", "Please sign in first.");
  if (!isFresh(found.session)) {
    return refuse(
      403,
      "not_fresh",
      "To add a passkey, please sign in again first. It keeps your account safe.",
      { again: true },
    );
  }
  return { session: found.session, user };
}

export async function passkeyNewOptions(req: Request): Promise<Response> {
  const input = await readBody(req);
  if (input instanceof Response) return input;
  const s = await recentSession(req);
  if (s instanceof Response) return s;
  const mine = await listPasskeys(s.user.id);
  if (mine.length >= PASSKEY_LIMIT) {
    return refuse(409, "too_many", `You have ${PASSKEY_LIMIT} passkeys. Remove one first.`);
  }
  const options = await registrationOptions(s.session.id, s.user, mine);
  return json(200, { options });
}

export async function passkeyAdd(req: Request): Promise<Response> {
  const input = await readBody(req, ANSWER_MAX);
  if (input instanceof Response) return input;
  const s = await recentSession(req);
  if (s instanceof Response) return s;
  const browser = browserName(req.headers.get("user-agent"));
  const name = passkeyName(input.name, browser);
  const waits = waitFor(await listPasskeys(s.user.id), s.session);
  const r = await addPasskey(s.session.id, s.user, input.response, name, waits);
  if (r.kind !== "ok") return refuse(r.kind === "no_challenge" ? 410 : 400, r.kind, r.message);
  const ip = ipPrefix(clientIp(req.headers));
  await logEvent(actorOf(s.user), {
    action: "auth.passkey_added",
    detail: {
      passkey: r.passkey.id,
      synced: r.passkey.device_type === "multiDevice",
      browser,
      ip,
      method: s.session.method,
      waitsUntil: waits?.toISOString() ?? null,
    },
  });
  await sendQuietly(
    noticeMail(
      s.user.email,
      "A passkey was added to your account",
      waits
        ? [
            `A passkey called "${r.passkey.name}" was added using ${browser}, in a sign-in with an emailed code. To keep your account safe it starts working on ${waits.toUTCString()}.`,
            "If you didn't add it, open Afterword, choose Settings, and remove it.",
          ]
        : [
            `A passkey called "${r.passkey.name}" can now sign in to your Afterword account. It was added using ${browser}.`,
            "If you didn't add it, open Afterword, choose Settings, and remove it.",
          ],
      `passkey-added:${r.passkey.id}`,
    ),
  );
  return json(200, {
    ok: true,
    id: r.passkey.id,
    name: r.passkey.name,
    waitsUntil: waits?.toISOString() ?? null,
  });
}
