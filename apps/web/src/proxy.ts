/**
 * The gate. Every request passes here first (from Overhead's src/proxy.ts, UPSTREAM.md).
 *
 * - Without a live session, private pages redirect to /signin and everything else gets a 401.
 *   The public pages, sign-in, the connector (MCP and OAuth's public endpoints), the health probe
 *   and the crons authenticate themselves or need nothing, and pass through.
 * - A server action (a POST with a Next-Action header) must come from Afterword's own origin, on
 *   top of Next's own check.
 * - /signin gives the browser its asker cookie (auth/browser.ts) before anything else asks for one.
 * - Every page gets a strict content security policy with a fresh nonce: only scripts Next itself
 *   renders run, so text someone typed (or a model read from a photo) can never execute.
 */
import { type NextRequest, NextResponse } from "next/server";
import { ASKER_COOKIE, askerCookie, readCookie } from "./server/auth/browser";
import { COOKIE, findSession } from "./server/auth/sessions";
import { randomToken, sha256 } from "./server/crypto";

const PUBLIC: RegExp[] = [
  /^\/$/,
  /^\/(signin|recover|privacy|security|terms|how-it-works|for-families|assistants)$/,
  /^\/invite\/[A-Za-z0-9_-]{20,80}$/,
  /^\/here\/[A-Za-z0-9_-]{20,80}$/,
  /^\/fine\/[A-Za-z0-9_-]{20,80}$/,
  // A letter emailed to someone outside the circle: its link is the proof (server/plan/letters.ts).
  /^\/letter\/[A-Za-z0-9_-]{43}(\/file\/f_[0-9A-Za-z]{14})?$/,
  /^\/api\/auth\/(code|verify|signout)$/,
  /^\/api\/auth\/recover\/(start|finish)$/,
  /^\/api\/auth\/passkey\/(options|verify)$/,
  /^\/api\/cron\/[a-z-]+$/,
  /^\/api\/health$/,
  // Resend's webhook: no session, its own Svix signature instead (server/inbound/svix.ts).
  /^\/api\/inbound\/resend$/,
  /^\/mcp$/,
  /^\/\.well-known\/oauth-(protected-resource|authorization-server)(\/mcp)?$/,
  /^\/oauth\/(register|token)$/,
  /^\/(manifest\.webmanifest|robots\.txt|sitemap\.xml)$/,
];

// Where a form may send the browser after a post: the connector's consent form, after Allow or
// Deny, goes back to the assistant.
const FORM_TARGETS = [
  "https://claude.ai",
  "https://claude.com",
  "https://chatgpt.com",
  "http://localhost:*",
  "http://127.0.0.1:*",
];

const recent = new Map<string, number>();
const RECENT_MS = 30_000;

async function live(token: string | undefined): Promise<boolean> {
  if (!token) return false;
  const key = sha256(token);
  const until = recent.get(key);
  if (until && until > Date.now()) return true;
  const found = await findSession(token);
  if (!found) {
    recent.delete(key);
    return false;
  }
  if (recent.size > 500) recent.clear();
  recent.set(key, Date.now() + RECENT_MS);
  return true;
}

export function contentSecurityPolicy(nonce: string, dev: boolean): string {
  return [
    "default-src 'self'",
    // Overlook's visit counter (components/VisitCount.tsx), on the public pages.
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic' https://overlook.technology${dev ? " 'unsafe-eval'" : ""}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' blob: data:",
    "font-src 'self'",
    `connect-src 'self' https://overlook.technology${dev ? " ws: wss:" : ""}`,
    "media-src 'self' blob:",
    "worker-src 'self' blob:",
    "frame-src 'self' blob:",
    "object-src 'none'",
    "base-uri 'none'",
    `form-action 'self' ${FORM_TARGETS.join(" ")}`,
    "frame-ancestors 'none'",
    ...(dev ? [] : ["upgrade-insecure-requests"]),
  ].join("; ");
}

function sameOrigin(req: NextRequest): boolean {
  const origin = req.headers.get("origin");
  const ours = new Set([req.nextUrl.origin, process.env.PUBLIC_ORIGIN]);
  return !!origin && ours.has(origin) && req.headers.get("sec-fetch-site") !== "cross-site";
}

export async function proxy(req: NextRequest) {
  const { pathname, search } = req.nextUrl;

  if (req.method === "POST" && req.headers.has("next-action") && !sameOrigin(req)) {
    return NextResponse.json(
      { error: "cross_site", message: "This has to come from Afterword itself." },
      { status: 403 },
    );
  }

  const isPublic = PUBLIC.some((re) => re.test(pathname));
  if (!isPublic && !(await live(req.cookies.get(COOKIE)?.value))) {
    const isPage =
      req.method === "GET" && !pathname.startsWith("/api/") && !req.headers.has("next-action");
    if (isPage) {
      const url = req.nextUrl.clone();
      url.pathname = "/signin";
      url.search = `?next=${encodeURIComponent(pathname + search)}`;
      return NextResponse.redirect(url);
    }
    return NextResponse.json(
      { error: "signed_out", message: "Sign in again to go on." },
      { status: 401, headers: { "cache-control": "no-store" } },
    );
  }

  const nonce = Buffer.from(crypto.getRandomValues(new Uint8Array(16))).toString("base64");
  const csp = contentSecurityPolicy(nonce, process.env.NODE_ENV === "development");
  const headers = new Headers(req.headers);
  headers.set("x-nonce", nonce);
  headers.set("content-security-policy", csp);
  const res = NextResponse.next({ request: { headers } });
  res.headers.set("content-security-policy", csp);
  // The sign-in page hands the browser its asker cookie before it asks for anything, so every
  // request after it (a code, a passkey offer, the button) carries the same one. Minted by each
  // request instead, two at once (a second tab, the page's own two passkey offers) got two, and
  // the browser kept only one: the other's challenge then failed.
  if (
    req.method === "GET" &&
    (pathname === "/signin" || pathname === "/recover") &&
    !/^[A-Za-z0-9_-]{43}$/.test(readCookie(req, ASKER_COOKIE) ?? "")
  ) {
    res.headers.append("set-cookie", askerCookie(randomToken(32)));
  }
  return res;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|icon.svg|fonts/).*)"],
};
