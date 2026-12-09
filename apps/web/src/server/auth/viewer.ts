/**
 * Who is looking. Every page and server action goes through `requireViewer`, every API route
 * through `apiViewer`; the proxy (src/proxy.ts) already turned away pages without a session
 * cookie, so these are the second lock on the same door.
 */
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import type { Actor } from "../events";
import { readCookie } from "./browser";
import { COOKIE, findSession, isFresh, type Session } from "./sessions";
import { type User, userById } from "./users";

export interface Viewer {
  user: User;
  session: Session;
  actor: Actor;
  /** Signed in within the last 15 minutes: the guarded actions may go ahead. */
  fresh: boolean;
}

async function fromToken(token: string | undefined): Promise<Viewer | undefined> {
  const found = await findSession(token);
  if (!found) return undefined;
  const user = await userById(found.session.user_id);
  if (!user) return undefined;
  return {
    user,
    session: found.session,
    actor: {
      id: `user:${user.id}`,
      label: user.name?.trim() || user.email,
      via: "site",
      userId: user.id,
    },
    fresh: isFresh(found.session),
  };
}

export const getViewer = cache(async (): Promise<Viewer | undefined> => {
  const jar = await cookies();
  return fromToken(jar.get(COOKIE)?.value);
});

export async function requireViewer(next?: string): Promise<Viewer> {
  const v = await getViewer();
  if (!v) redirect(next ? `/signin?next=${encodeURIComponent(next)}` : "/signin");
  return v;
}

export function readSessionCookie(req: Request): string | undefined {
  return readCookie(req, COOKIE);
}

/** For route handlers: the viewer, or a 401 response to return as-is. */
export async function apiViewer(req: Request): Promise<Viewer | Response> {
  const v = await fromToken(readSessionCookie(req));
  if (v) return v;
  return new Response(
    JSON.stringify({ error: "signed_out", message: "Please sign in again to go on." }),
    { status: 401, headers: { "content-type": "application/json", "cache-control": "no-store" } },
  );
}
