/** Route handlers' shared edges: JSON answers, failures that never leak internals, cron auth. */
import { safeEqual } from "./crypto";
import { env } from "./env";
import { reportFailure } from "./overlook";

export const NO_STORE = { "cache-control": "no-store", pragma: "no-cache" };

/**
 * A Content-Disposition header that keeps a file's own name in every browser: an ASCII stand-in,
 * then the real name in RFC 5987 form, where an apostrophe ("Margaret's plan") must be encoded
 * too, or browsers drop the name and save "download".
 */
export function disposition(kind: "attachment" | "inline", name: string): string {
  const ascii = name.replace(/[^\x20-\x7e]/g, "_").replace(/["\\]/g, "_");
  const utf8 = encodeURIComponent(name).replace(
    /['()*]/g,
    (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`,
  );
  return `${kind}; filename="${ascii}"; filename*=UTF-8''${utf8}`;
}

export function json(status: number, body: unknown, headers?: HeadersInit): Response {
  const h = new Headers(headers);
  h.set("content-type", "application/json");
  h.set("cache-control", "no-store");
  return new Response(JSON.stringify(body), { status, headers: h });
}

export function refuse(
  status: number,
  code: string,
  message: string,
  extra?: Record<string, unknown>,
): Response {
  return json(status, { error: code, message, ...extra });
}

/** A refusal written for the person: thrown anywhere in an operation, shown as its message. */
export class AppError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
  ) {
    super(message);
  }
}

export function failure(e: unknown, where: string): Response {
  if (e instanceof AppError) return refuse(e.status, e.code, e.message);
  console.error(`${where} failed`, e instanceof Error ? e.message : e);
  void reportFailure(where, e);
  return refuse(500, "failed", "Something went wrong on our side. Try again.");
}

/** Same-origin requests only: blocks cross-site posts outright. */
export function fromUs(req: Request): boolean {
  const origin = req.headers.get("origin");
  const ours = new Set([env().PUBLIC_ORIGIN, new URL(req.url).origin]);
  return !!origin && ours.has(origin) && req.headers.get("sec-fetch-site") !== "cross-site";
}

/** Same-origin JSON POSTs only: blocks cross-site form posts and other origins outright. */
export async function readBody(
  req: Request,
  max = 4096,
): Promise<Record<string, unknown> | Response> {
  if (!fromUs(req)) {
    return refuse(403, "cross_site", "This request has to come from Afterword itself.");
  }
  if (!req.headers.get("content-type")?.includes("application/json")) {
    return refuse(415, "bad_request", "Send JSON.");
  }
  const text = await req.text();
  if (text.length > max) return refuse(413, "bad_request", "Too large.");
  try {
    const v = JSON.parse(text);
    return v && typeof v === "object" ? (v as Record<string, unknown>) : {};
  } catch {
    return refuse(400, "bad_request", "That isn't JSON.");
  }
}

export function slowDown(retryAfterSec: number): Response {
  const minutes = Math.ceil(retryAfterSec / 60);
  return refuse(
    429,
    "slow_down",
    retryAfterSec < 90
      ? `Wait ${retryAfterSec} seconds and try again.`
      : `That's a lot of tries. Wait about ${minutes} minutes and try again.`,
    { retry_after: retryAfterSec },
  );
}

/** Vercel cron sends `Authorization: Bearer CRON_SECRET`. */
export function cronAllowed(req: Request): boolean {
  return safeEqual(req.headers.get("authorization") ?? "", `Bearer ${env().CRON_SECRET}`);
}
