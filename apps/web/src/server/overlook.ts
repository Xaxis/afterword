/**
 * Failures reported to Overlook (overlook.technology), the owner's monitor for every project.
 * Each failure kind is sent at most once a minute per instance, carrying where it happened and
 * the error's message, never whose request it was or anything from a plan. Off until both
 * OVERLOOK_INGEST_URL and OVERLOOK_KEY are set.
 */
import { createHmac } from "node:crypto";

const lastSent = new Map<string, number>();

export async function reportFailure(where: string, e: unknown): Promise<void> {
  const url = process.env.OVERLOOK_INGEST_URL;
  const key = process.env.OVERLOOK_KEY;
  if (!url || !key) return;
  const now = Date.now();
  if (now - (lastSent.get(where) ?? 0) < 60_000) return;
  lastSent.set(where, now);
  const body = JSON.stringify({
    kind: "error",
    where,
    message: (e instanceof Error ? e.message : String(e)).slice(0, 500),
    at: new Date(now).toISOString(),
  });
  const signature = createHmac("sha256", key).update(body).digest("hex");
  await fetch(url, {
    method: "POST",
    headers: { "content-type": "application/json", "x-overlook-signature": signature },
    body,
    signal: AbortSignal.timeout(3000),
  }).catch(() => {});
}
