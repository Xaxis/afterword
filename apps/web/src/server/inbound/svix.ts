/**
 * From Overhead (UPSTREAM.md). Resend signs each webhook through Svix: HMAC-SHA256 over
 * `${svix-id}.${svix-timestamp}.${raw body}` keyed with the base64 secret after `whsec_`, sent as
 * a space-separated list of `v1,<base64>`. Checked on the raw text, in constant time, within five
 * minutes either way.
 */
import { createHmac, timingSafeEqual } from "node:crypto";

export const TOLERANCE_SECONDS = 5 * 60;

export type SvixHeaders = {
  id: string | null;
  timestamp: string | null;
  signature: string | null;
};

const digest = (secret: string, id: string, timestamp: string, body: string) =>
  createHmac("sha256", Buffer.from(secret.replace(/^whsec_/, ""), "base64"))
    .update(`${id}.${timestamp}.${body}`)
    .digest();

/** Whether this body is the one Resend signed, recently. */
export function signedBySvix(body: string, h: SvixHeaders, secret: string, now: Date): boolean {
  if (!h.id || !h.timestamp || !h.signature) return false;
  if (!/^\d{1,12}$/.test(h.timestamp)) return false;
  if (Math.abs(now.getTime() / 1000 - Number(h.timestamp)) > TOLERANCE_SECONDS) return false;
  const want = digest(secret, h.id, h.timestamp, body);
  for (const part of h.signature.split(" ")) {
    const [version, sig] = part.split(",");
    if (version !== "v1" || !sig) continue;
    const given = Buffer.from(sig, "base64");
    if (given.length === want.length && timingSafeEqual(given, want)) return true;
  }
  return false;
}

/** The headers Resend would send with this body: for tests and the local email check. */
export function svixHeaders(body: string, secret: string, id: string, at: Date) {
  const timestamp = String(Math.floor(at.getTime() / 1000));
  return {
    "svix-id": id,
    "svix-timestamp": timestamp,
    "svix-signature": `v1,${digest(secret, id, timestamp, body).toString("base64")}`,
  };
}
