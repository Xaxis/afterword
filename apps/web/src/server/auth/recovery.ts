/**
 * Getting back in after losing an email address (research 03, section 4.2: "Lost email is the
 * common case"). The person prints a recovery sheet with one single-use code and keeps it with
 * their will. With it, at /recover, they give a new address; a sign-in code goes there to prove it
 * is theirs; then the account moves to it, the sheet's code is spent, every other device is signed
 * out, and the old address and the trusted contacts of their plans are told (NIST: "account
 * recovery SHALL cause a notification").
 *
 * The code is 20 characters from 32 that can't be confused (100 bits), kept only as an HMAC.
 * Guessing is pointless, and still limited.
 */
import { randomInt } from "node:crypto";
import { hmac, openPlanKey, sha256, unseal } from "../crypto";
import { pg } from "../db";
import { env } from "../env";
import { type Actor, logEvent, systemActor } from "../events";
import { json, readBody, refuse, slowDown } from "../http";
import { codeMail, letter, noticeMail, sendMail, sendQuietly } from "../mail";
import { firstName, planNameAad } from "../plan/access";
import { askerCookie, askerOf, askerToken, CLEAR_ASKER, deviceCookie } from "./browser";
import { checkCode, dropCode, issueCode, newCode } from "./codes";
import { take } from "./limits";
import { browserName, clientIp, ipPrefix, maskEmail, parseCode, parseEmail } from "./people";
import { cookieFor, createSession } from "./sessions";
import { userByEmail, userById } from "./users";

const ALPHABET = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
const LENGTH = 20;
const H = 3600;
const RECOVERY = systemActor("recovery");

const macOf = (code: string) => hmac(env().CODE_SECRET, `recovery:${code}`);

/** "K7QX2 M9PRT ..." typed any way: spaces, dashes and lower case don't matter. */
export function cleanRecoveryCode(input: unknown): string | undefined {
  if (typeof input !== "string") return undefined;
  const c = input.toUpperCase().replace(/[^0-9A-Z]/g, "");
  return c.length === LENGTH && [...c].every((ch) => ALPHABET.includes(ch)) ? c : undefined;
}

/** Shown in groups of five, the way the sheet prints it. */
export function groupRecoveryCode(code: string): string {
  return code.match(/.{1,5}/g)!.join(" ");
}

/** A new recovery code for this person, replacing any earlier one. Shown once, never stored. */
export async function makeRecoveryCode(userId: string): Promise<string> {
  const code = Array.from({ length: LENGTH }, () => ALPHABET[randomInt(ALPHABET.length)]).join("");
  await pg()`
    insert into afterword.recovery_codes (user_id, mac) values (${userId}, ${macOf(code)})
    on conflict (user_id) do update set mac = excluded.mac, created_at = now()`;
  await logEvent(
    { id: `user:${userId}`, label: "you", via: "site", userId },
    { action: "auth.recovery_made" },
  );
  return code;
}

/** When this person last made a recovery sheet, if ever. */
export async function recoveryMadeAt(userId: string): Promise<Date | null> {
  const [r] = await pg()<{ created_at: Date }[]>`
    select created_at from afterword.recovery_codes where user_id = ${userId}`;
  return r?.created_at ?? null;
}

/** Step 1: the sheet's code and a new address. A sign-in code goes to the new address. */
export async function startRecovery(req: Request): Promise<Response> {
  const input = await readBody(req);
  if (input instanceof Response) return input;
  const ip = ipPrefix(clientIp(req.headers));
  const taken = await take([
    { name: "recover-ip-h", who: ip, limit: 10, windowSec: H },
    { name: "recover-all-h", who: "all", limit: 300, windowSec: H },
  ]);
  if (!taken.ok) return slowDown(taken.retryAfterSec);
  const code = cleanRecoveryCode(input.code);
  const email = parseEmail(input.email);
  if (!code) {
    return refuse(
      400,
      "bad_recovery",
      "That isn't a recovery code. It's 20 letters and numbers, printed on your recovery sheet.",
    );
  }
  if (!email) return refuse(400, "bad_email", "That doesn't look like an email address.");
  const [row] = await pg()<{ user_id: string }[]>`
    select user_id from afterword.recovery_codes where mac = ${macOf(code)}`;
  if (!row) {
    await logEvent(RECOVERY, { action: "auth.recovery_wrong", detail: { ip } });
    return refuse(
      400,
      "wrong_recovery",
      "That code isn't right, or it was already used. Check it against your recovery sheet.",
    );
  }
  const other = await userByEmail(email);
  if (other && other.id !== row.user_id) {
    return refuse(
      409,
      "taken",
      "That address already has its own Afterword account. Use a different one.",
    );
  }
  const token = askerToken(req);
  const asker = sha256(token);
  const signin = newCode();
  await issueCode(email, asker, signin);
  await pg()`
    insert into afterword.recoveries (asker, user_id, new_email, expires_at)
    values (${asker}, ${row.user_id}, ${email}, now() + interval '30 minutes')
    on conflict (asker) do update
      set user_id = excluded.user_id, new_email = excluded.new_email, expires_at = excluded.expires_at`;
  await sendMail(codeMail(email, signin, `recover:${asker.slice(0, 16)}:${Date.now()}`));
  return json(200, { sent: true, email: maskEmail(email) }, { "set-cookie": askerCookie(token) });
}

/** Step 2: the code from the new address. The account moves there, and everyone who should know does. */
export async function finishRecovery(req: Request): Promise<Response> {
  const input = await readBody(req);
  if (input instanceof Response) return input;
  const ip = ipPrefix(clientIp(req.headers));
  const taken = await take([{ name: "recover-guess-ip-h", who: ip, limit: 30, windowSec: H }]);
  if (!taken.ok) return slowDown(taken.retryAfterSec);
  const code = parseCode(input.code);
  if (!code) return refuse(400, "bad_code", "The code is six numbers. Check it and try again.");
  const asker = askerOf(req);
  const [r] = asker
    ? await pg()<{ user_id: string; new_email: string }[]>`
        select user_id, new_email from afterword.recoveries
        where asker = ${asker} and expires_at > now()`
    : [];
  if (!r || !asker) {
    return refuse(410, "no_recovery", "This has run out. Start again with your recovery code.");
  }
  const checked = await checkCode(r.new_email, asker, code);
  if (checked.kind !== "ok") {
    return refuse(
      400,
      "wrong_code",
      checked.kind === "wrong" && checked.triesLeft > 0
        ? "That code isn't right. Check the newest email from Afterword."
        : "That code has run out. Start again with your recovery code.",
    );
  }
  const user = await userById(r.user_id);
  if (!user) return refuse(410, "no_recovery", "This has run out. Start again.");
  const old = user.email;
  const moved = await pg().begin(async (tx) => {
    // The sheet's code is spent in the same step: two tabs can't both use it.
    const spent = await tx`delete from afterword.recovery_codes where user_id = ${user.id}`;
    if (!spent.count) return false;
    await tx`update afterword.users set email = ${r.new_email} where id = ${user.id}`;
    await tx`update afterword.members set email = ${r.new_email} where user_id = ${user.id}`;
    await tx`delete from afterword.sessions where user_id = ${user.id}`;
    await tx`delete from afterword.recoveries where asker = ${asker}`;
    return true;
  });
  await dropCode(r.new_email, asker);
  if (!moved) {
    return refuse(
      410,
      "used",
      "That recovery code was already used. Make a new sheet after you sign in.",
    );
  }
  const userAgent = browserName(req.headers.get("user-agent"));
  const { token, session } = await createSession(
    { ...user, email: r.new_email },
    { userAgent, ipPrefix: ip, method: "code" },
  );
  const actor: Actor = { id: `user:${user.id}`, label: r.new_email, via: "site", userId: user.id };
  await logEvent(actor, {
    action: "auth.recovered",
    detail: { ip, session: session.id, from: maskEmail(old), to: maskEmail(r.new_email) },
  });
  await sendQuietly(
    noticeMail(
      old,
      "Your Afterword account moved to a new email address",
      [
        `Your recovery sheet was used to move your Afterword account to ${maskEmail(r.new_email)}, using ${userAgent}. Every other device was signed out.`,
        "If that was you, there's nothing to do. If it wasn't, tell someone you trust in your circle straight away.",
      ],
      `recovered:${session.id}`,
    ),
  );
  // Whoever has a plan's sheet has the plan: the trusted contacts of every plan they made hear of it.
  const trusted = await pg()<
    { id: string; email: string; plan_id: string; data_key: string; name_sealed: string }[]
  >`
    select m.id, m.email, m.plan_id, p.data_key, p.name_sealed from afterword.members m
    join afterword.plans p on p.id = m.plan_id
    where p.planner_user_id = ${user.id} and m.role = 'trusted' and m.removed_at is null
      and m.accepted_at is not null`;
  for (const t of trusted) {
    // The name they know: the one on the plan.
    const name = firstName(
      unseal(openPlanKey(t.plan_id, t.data_key), t.name_sealed, planNameAad(t.plan_id)),
    );
    await sendQuietly(
      letter({
        to: t.email,
        subject: `${name} used their recovery sheet`,
        heading: `${name} used their recovery sheet`,
        body: [
          `${name} lost the email address they used for Afterword, and used their printed recovery sheet to move their account to a new one.`,
          `If you weren't expecting that, check with ${name}. Nothing in their plan was shared with anyone because of it.`,
        ],
        action: { label: "Open Afterword", url: `${env().PUBLIC_ORIGIN}/plan/${t.plan_id}` },
        key: `recovered:${session.id}:${t.id}`,
      }),
    );
  }
  return json(200, { ok: true }, [
    ["set-cookie", cookieFor(token, session)],
    ["set-cookie", deviceCookie(r.new_email, new Date())],
    ["set-cookie", CLEAR_ASKER],
  ]);
}
