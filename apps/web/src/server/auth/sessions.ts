/**
 * Browser sessions (adapted from Overhead's auth/sessions.ts, UPSTREAM.md). The cookie carries 32
 * random bytes; the database keeps only their SHA-256, so reading the sessions table never yields
 * a working cookie.
 *
 * Long, on purpose: 30 days idle and 90 at most. The people here sign in rarely, often on one
 * device of their own, and being asked again and again is how they lose their way in. What
 * matters is guarded separately: the release settings, the circle, connecting an assistant, an
 * own AI key, notes by email, taking a plan back, deleting it, and passkeys all need a sign-in from
 * the last 15 minutes (`fresh`). An entry's sharing doesn't: it can only name people already in
 * the circle, whom only a fresh sign-in can add.
 */
import { randomToken, sha256 } from "../crypto";
import { pg } from "../db";

export const COOKIE = "__Host-aw_session";
export const IDLE_SEC = 30 * 24 * 3600;
export const MAX_SEC = 90 * 24 * 3600;
/** How recent a sign-in must be for the guarded actions. */
export const FRESH_MS = 15 * 60_000;
/** A session in use is marked seen (and its idle time renewed) at most this often. */
const TOUCH_EVERY_MS = 5 * 60 * 1000;

const TOKEN = /^[A-Za-z0-9_-]{43}$/;

export interface Session {
  id: string;
  user_id: string;
  email: string;
  created_at: Date;
  seen_at: Date;
  idle_until: Date;
  ends_at: Date;
  user_agent: string | null;
  ip_prefix: string | null;
  method: "code" | "passkey" | null;
  passkey_id: string | null;
}

export async function createSession(
  user: { id: string; email: string },
  meta: {
    userAgent: string | null;
    ipPrefix: string;
    method: "code" | "passkey";
    passkeyId?: string;
  },
): Promise<{ token: string; session: Session }> {
  const token = randomToken(32);
  const now = Date.now();
  const [session] = await pg()<Session[]>`
    insert into afterword.sessions
      (id, token_hash, user_id, email, idle_until, ends_at, user_agent, ip_prefix, method, passkey_id)
    values (${`s_${randomToken(9)}`}, ${sha256(token)}, ${user.id}, ${user.email},
            ${new Date(now + IDLE_SEC * 1000)}, ${new Date(now + MAX_SEC * 1000)},
            ${meta.userAgent}, ${meta.ipPrefix}, ${meta.method}, ${meta.passkeyId ?? null})
    returning *`;
  await pg()`update afterword.users set seen_at = now() where id = ${user.id}`;
  return { token, session: session! };
}

/** The live session behind a cookie token, renewed if it has been a while. */
export async function findSession(
  token: string | undefined,
): Promise<{ session: Session; touched: boolean } | undefined> {
  if (!token || !TOKEN.test(token)) return undefined;
  const now = new Date();
  const [s] = await pg()<Session[]>`
    select * from afterword.sessions
    where token_hash = ${sha256(token)} and idle_until > ${now} and ends_at > ${now}`;
  if (!s) return undefined;
  if (now.getTime() - s.seen_at.getTime() < TOUCH_EVERY_MS) return { session: s, touched: false };
  const idleUntil = new Date(Math.min(now.getTime() + IDLE_SEC * 1000, s.ends_at.getTime()));
  await pg()`update afterword.sessions set seen_at = ${now}, idle_until = ${idleUntil} where id = ${s.id}`;
  await pg()`update afterword.users set seen_at = ${now} where id = ${s.user_id}`;
  return { session: { ...s, seen_at: now, idle_until: idleUntil }, touched: true };
}

/** Whether a session's sign-in is recent enough for the guarded actions. */
export function isFresh(s: Pick<Session, "created_at">, now = Date.now()): boolean {
  return now - s.created_at.getTime() <= FRESH_MS;
}

export async function endSessionByToken(token: string | undefined): Promise<void> {
  if (!token || !TOKEN.test(token)) return;
  await pg()`delete from afterword.sessions where token_hash = ${sha256(token)}`;
}

export async function endSession(id: string): Promise<void> {
  await pg()`delete from afterword.sessions where id = ${id}`;
}

/** Signs a person out everywhere but the session asking. */
export async function endSessionsExcept(userId: string, keepId: string): Promise<number> {
  const rows =
    await pg()`delete from afterword.sessions where user_id = ${userId} and id <> ${keepId}`;
  return rows.count;
}

export async function listSessions(userId: string): Promise<Session[]> {
  return pg()<Session[]>`
    select * from afterword.sessions
    where user_id = ${userId} and idle_until > now() and ends_at > now()
    order by seen_at desc`;
}

export async function sweepSessions(): Promise<number> {
  const rows =
    await pg()`delete from afterword.sessions where idle_until < now() or ends_at < now()`;
  return rows.count;
}

export function cookieFor(token: string, session: Session): string {
  const maxAge = Math.max(
    0,
    Math.floor(
      (Math.min(session.idle_until.getTime(), session.ends_at.getTime()) - Date.now()) / 1000,
    ),
  );
  return `${COOKIE}=${token}; Path=/; Max-Age=${maxAge}; HttpOnly; Secure; SameSite=Lax`;
}

export const CLEAR_COOKIE = `${COOKIE}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax`;
