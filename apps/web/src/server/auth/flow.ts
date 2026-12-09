/**
 * Signing in with an emailed code, as two plain Request to Response handlers (adapted from
 * Overhead's auth/flow.ts, UPSTREAM.md). Anyone may make an account this way.
 *
 * Nobody else can lock a person out. Limits count whoever is asking, never just the address: an
 * address from one network (or, for a browser the person has signed in on, from that browser),
 * and each network. A code belongs to the browser that asked (browser.ts), so nobody elsewhere can
 * replace it or spend its tries. The ceilings that guard the address itself count only browsers
 * the person hasn't signed in on, and a wrong guess counts only when there was a code to guess.
 */
import { randomToken, sha256 } from "../crypto";
import { pg } from "../db";
import { type Actor, logEvent, systemActor } from "../events";
import { json, readBody, refuse, slowDown } from "../http";
import { codeMail, MailError, noticeMail, sendMail, sendQuietly } from "../mail";
import {
  askerCookie,
  askerOf,
  askerToken,
  CLEAR_ASKER,
  deviceCookie,
  knownDevice,
} from "./browser";
import { checkCode, dropCode, issueCode, newCode } from "./codes";
import { type Rule, take } from "./limits";
import { browserName, clientIp, ipPrefix, maskEmail, parseCode, parseEmail } from "./people";
import { cookieFor, createSession } from "./sessions";
import { ensureUser, userByEmail } from "./users";

const H = 3600;
const SIGNIN = systemActor("signin");

const strangerCodes = (email: string): Rule[] => [
  { name: "code-email-h", who: email, limit: 6, windowSec: H },
  { name: "code-email-d", who: email, limit: 12, windowSec: 24 * H },
];
// A stranger (not on a device that signed in to this address before) gets 10 guesses a day at
// one address, two codes' worth: with six digits, about a 1 in 100,000 chance a day of guessing a
// live code, and every code they ask for is mailed to the address's owner.
const strangerGuesses = (email: string): Rule[] => [
  { name: "guess-email-h", who: email, limit: 10, windowSec: H },
  { name: "guess-email-d", who: email, limit: 10, windowSec: 24 * H },
];

export async function requestCode(req: Request): Promise<Response> {
  const input = await readBody(req);
  if (input instanceof Response) return input;
  const email = parseEmail(input.email);
  if (!email) {
    return refuse(400, "bad_email", "That doesn't look like an email address. Please check it.");
  }
  const ip = ipPrefix(clientIp(req.headers));
  const device = knownDevice(req, email, new Date());
  const who = `${email} ${device ? `device:${device}` : ip}`;
  const rules: Rule[] = [
    { name: "code-gap", who, limit: 1, windowSec: 20 },
    { name: "code-asker-h", who, limit: 6, windowSec: H },
    { name: "code-asker-d", who, limit: 12, windowSec: 24 * H },
  ];
  if (!device) {
    rules.push({ name: "code-ip-h", who: ip, limit: 30, windowSec: H }, ...strangerCodes(email), {
      name: "code-all-h",
      who: "all",
      limit: 1000,
      windowSec: H,
    });
  }
  const taken = await take(rules);
  if (!taken.ok) return slowDown(taken.retryAfterSec);

  const token = askerToken(req);
  const code = newCode();
  const asker = sha256(token);
  await issueCode(email, asker, code);
  try {
    await sendMail(codeMail(email, code, `code:${randomToken(12)}`));
  } catch (e) {
    await dropCode(email, asker);
    console.error("code mail failed", e instanceof MailError ? e.message : e);
    return refuse(
      502,
      "mail_failed",
      "We couldn't send the email just now. Please try again in a minute.",
    );
  }
  await logEvent(SIGNIN, { action: "auth.code_sent", detail: { email: maskEmail(email), ip } });
  return json(200, { sent: true }, { "set-cookie": askerCookie(token) });
}

export async function verifyCode(req: Request): Promise<Response> {
  const input = await readBody(req);
  if (input instanceof Response) return input;
  const email = parseEmail(input.email);
  if (!email) return refuse(400, "bad_email", "That doesn't look like an email address.");
  const code = parseCode(input.code);
  if (!code)
    return refuse(400, "bad_code", "The code is six numbers. Please check it and try again.");
  const ip = ipPrefix(clientIp(req.headers));
  const now = new Date();
  const device = knownDevice(req, email, now);
  if (!device) {
    // Every guess is counted before it's checked, in one atomic step each, so guesses sent at once
    // can't slip past the limit together.
    const taken = await take([
      { name: "guess-ip-h", who: ip, limit: 60, windowSec: H },
      ...strangerGuesses(email),
    ]);
    if (!taken.ok) return slowDown(taken.retryAfterSec);
  }

  const asker = askerOf(req);
  const checked = asker ? await checkCode(email, asker, code) : ({ kind: "none" } as const);
  if (checked.kind === "none") {
    return refuse(
      410,
      "no_code",
      "That code has run out or was already used. Codes last 30 minutes. Please ask for a new one.",
    );
  }
  if (checked.kind === "wrong") {
    await logEvent(SIGNIN, {
      action: "auth.wrong_code",
      detail: { email: maskEmail(email), ip, left: checked.triesLeft },
    });
    if (checked.triesLeft === 0) {
      return refuse(410, "used_up", "That code has had too many tries. Please ask for a new one.");
    }
    return refuse(
      400,
      "wrong_code",
      `That code isn't right. Please check the newest email from Afterword. ${checked.triesLeft === 1 ? "1 try" : `${checked.triesLeft} tries`} left.`,
      { tries_left: checked.triesLeft },
    );
  }

  const { user, created } = await ensureUser(email);
  const userAgent = browserName(req.headers.get("user-agent"));
  const { token, session } = await createSession(user, {
    userAgent,
    ipPrefix: ip,
    method: "code",
  });
  const actor: Actor = { id: `user:${user.id}`, label: email, via: "site", userId: user.id };
  const [pk] = await pg()<{ n: number }[]>`
    select count(*)::int as n from afterword.passkeys where user_id = ${user.id}`;
  const recovery = (pk?.n ?? 0) > 0;
  await logEvent(actor, {
    action: created ? "auth.account_made" : "auth.signed_in",
    detail: { ip, session: session.id, browser: userAgent, method: "code", recovery },
  });
  if (recovery) {
    // With a passkey, the emailed code is the way back in when it's lost, so every use of it is
    // worth a note: a code someone else got hold of would show up here.
    await sendQuietly(
      noticeMail(
        email,
        "You signed in with an emailed code",
        [
          `Someone signed in to your Afterword account with an emailed code instead of your passkey, using ${userAgent}.`,
          "If that was you, there's nothing to do. If it wasn't, open Afterword, choose Settings, and sign out everywhere else. Then change your email password.",
        ],
        `recovery:${session.id}`,
      ),
    );
  }
  return json(200, { ok: true, new: created }, [
    ["set-cookie", cookieFor(token, session)],
    ["set-cookie", deviceCookie(email, now)],
    ["set-cookie", CLEAR_ASKER],
  ]);
}

/** Whether an address has an account (for invitations: never answered to strangers). */
export async function hasAccount(email: string): Promise<boolean> {
  return !!(await userByEmail(email));
}
