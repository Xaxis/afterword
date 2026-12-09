/**
 * Afterword's side of Overlook (overlook.technology), the owner's monitor for every project, by its
 * wire protocol (overlook's docs/using-the-client.md, section 7):
 *
 * - Failures go as events of type "error", signed with OVERLOOK_KEY ("ov_<keyId>.<secret>"). Each
 *   carries where it happened and the error's message, never whose request it was or anything from
 *   a plan, and each kind is sent at most once a minute per instance.
 * - Each cron run pings its heartbeat (OVERLOOK_BEAT_RELEASE, OVERLOOK_BEAT_MAINTAIN), so a cron
 *   that stops running alerts.
 *
 * Everything is off until its setting is there, and nothing here can fail a request: a send that
 * fails is dropped.
 */
import { createHmac, randomUUID } from "node:crypto";

const lastSent = new Map<string, number>();

/** Overlook's request headers for a body, signed with the key; null without a usable key. */
export function signed(
  body: string,
  key = process.env.OVERLOOK_KEY ?? "",
): Record<string, string> | null {
  const m = /^ov_([^.]+)\.(.+)$/.exec(key);
  if (!m) return null;
  const ts = String(Date.now());
  return {
    "content-type": "application/json",
    "x-overlook-key": m[1]!,
    "x-overlook-timestamp": ts,
    "x-overlook-signature": `v1=${createHmac("sha256", m[2]!).update(`${ts}.${body}`).digest("hex")}`,
  };
}

export async function reportFailure(where: string, e: unknown): Promise<void> {
  const url = process.env.OVERLOOK_INGEST_URL || "https://overlook.technology/api/ingest";
  const now = Date.now();
  if (now - (lastSent.get(where) ?? 0) < 60_000) return;
  const message = (e instanceof Error ? e.message : String(e)).replace(/\s+/g, " ").slice(0, 300);
  const body = JSON.stringify({
    events: [
      {
        id: randomUUID(),
        type: "error",
        at: new Date(now).toISOString(),
        summary: `${where}: ${message}`.slice(0, 200),
        props: { where },
      },
    ],
  });
  const headers = signed(body);
  if (!headers) return;
  lastSent.set(where, now);
  await fetch(url, { method: "POST", headers, body, signal: AbortSignal.timeout(3000) }).catch(
    () => {},
  );
}

export type Beat = "OVERLOOK_BEAT_RELEASE" | "OVERLOOK_BEAT_MAINTAIN";

/** A cron says it ran, or that it failed (with a short message, never content). */
export async function beat(which: Beat, failed?: string): Promise<void> {
  const url = process.env[which];
  if (!url?.startsWith("https://overlook.technology/api/beat/")) return;
  await fetch(failed ? `${url}/fail` : url, {
    method: "POST",
    body: failed ? failed.slice(0, 200) : undefined,
    signal: AbortSignal.timeout(3000),
  }).catch(() => {});
}
