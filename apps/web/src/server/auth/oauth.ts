/**
 * Afterword as its own OAuth 2.1 authorization server for one resource, the connector at /mcp
 * (adapted from Overhead's auth/oauth.ts and its ADR-0004, UPSTREAM.md; docs/product/mcp.md).
 *
 * An assistant (Claude, ChatGPT) sends the person here to sign in and say yes, then swaps the code
 * (PKCE S256) for an access token that works on /mcp for an hour, and a refresh token that changes
 * on every use. A grant belongs to a person, not a plan: the assistant reaches the plans that
 * person can open, as that person, under the same rules as the site.
 *
 * Clients identify themselves by a pinned client ID metadata document (Claude, ChatGPT; kept in
 * code, never fetched) or by dynamic registration restricted to the same callbacks and loopback.
 * Every redirect back carries `iss` (RFC 9207). A refresh token used twice ends the whole grant.
 *
 * Scopes: `read` and `write`. Write adds and changes entries; it never reaches the circle, the
 * release settings, sharing, or deleting: those are the site's alone, whatever a grant says.
 */
import { createHash } from "node:crypto";
import { z } from "zod";
import { randomId, safeEqual, sha256 } from "../crypto";
import { pg } from "../db";
import { env } from "../env";
import { type Actor, logEvent, systemActor } from "../events";
import { noticeMail, sendQuietly } from "../mail";
import { take } from "./limits";
import { type User, userById } from "./users";

export type Scope = "read" | "write";

const CODE_MS = 10 * 60_000;
const ACCESS_MS = 60 * 60_000;
const REFRESH_MS = 60 * 86_400_000;
/** A connection lasts at most this long; then the person says yes again. */
const GRANT_MS = 180 * 86_400_000;
const TOUCH_MS = 60_000;

const CODE = /^aw_code_[0-9A-Za-z]{32}$/;
export const ACCESS = /^aw_oauth_[0-9A-Za-z]{40}$/;
const REFRESH = /^aw_refresh_[0-9A-Za-z]{40}$/;
const PKCE = /^[A-Za-z0-9._~-]{43,128}$/;

export const SCOPES: Scope[] = ["read", "write"];

export function issuer(): string {
  return env().PUBLIC_ORIGIN;
}

export function mcpResource(): string {
  return `${issuer()}/mcp`;
}

export function resourceMetadataUrl(): string {
  return `${issuer()}/.well-known/oauth-protected-resource/mcp`;
}

/** RFC 9728: where a client learns who issues tokens for /mcp. */
export function protectedResourceMetadata() {
  return {
    resource: mcpResource(),
    authorization_servers: [issuer()],
    bearer_methods_supported: ["header"],
    scopes_supported: SCOPES,
    resource_name: "Afterword",
    resource_documentation: `${issuer()}/assistants`,
  };
}

/** RFC 8414. Public clients only (no secrets), PKCE S256 only, codes and refresh tokens only. */
export function authorizationServerMetadata() {
  return {
    issuer: issuer(),
    authorization_endpoint: `${issuer()}/oauth/authorize`,
    token_endpoint: `${issuer()}/oauth/token`,
    registration_endpoint: `${issuer()}/oauth/register`,
    response_types_supported: ["code"],
    grant_types_supported: ["authorization_code", "refresh_token"],
    code_challenge_methods_supported: ["S256"],
    token_endpoint_auth_methods_supported: ["none"],
    scopes_supported: SCOPES,
    client_id_metadata_document_supported: true,
    authorization_response_iss_parameter_supported: true,
  };
}

export class OAuthError extends Error {
  constructor(
    readonly status: number,
    readonly error: string,
    description: string,
  ) {
    super(description);
  }

  body() {
    return { error: this.error, error_description: this.message };
  }
}

const grantError = (why: string) => new OAuthError(400, "invalid_grant", why);

// ---------------------------------------------------------------------------------------------
// Where codes may go.

export const CALLBACKS = new Set([
  "https://claude.ai/api/mcp/auth_callback",
  "https://claude.com/api/mcp/auth_callback",
  "https://chatgpt.com/connector_platform_oauth_redirect",
]);

/** Client ID metadata documents accepted, pinned here and never fetched. */
export const PINNED_CLIENTS: Record<string, { name: string; redirectUris: string[] }> = {
  "https://claude.ai/oauth/mcp-oauth-client-metadata": {
    name: "Claude",
    redirectUris: [
      "https://claude.ai/api/mcp/auth_callback",
      "https://claude.com/api/mcp/auth_callback",
    ],
  },
  "https://claude.ai/oauth/claude-code-client-metadata": {
    name: "Claude Code",
    redirectUris: ["http://localhost/callback", "http://127.0.0.1/callback"],
  },
  "https://chatgpt.com/oauth/client.json": {
    name: "ChatGPT",
    redirectUris: ["https://chatgpt.com/connector_platform_oauth_redirect"],
  },
};

export async function clientById(
  id: string,
): Promise<{ id: string; name: string; redirectUris: string[]; pinned: boolean } | null> {
  const pinned = PINNED_CLIENTS[id];
  if (pinned) return { id, name: pinned.name, redirectUris: pinned.redirectUris, pinned: true };
  if (!/^oc_[0-9A-Za-z]{24}$/.test(id)) return null;
  const [c] = await pg()<{ id: string; name: string; redirect_uris: string[] }[]>`
    select id, name, redirect_uris from afterword.oauth_clients where id = ${id}`;
  return c ? { id: c.id, name: c.name, redirectUris: c.redirect_uris, pinned: false } : null;
}

/** Who an answer really reaches, named from its return address, never from the client's say-so. */
export function destinationName(redirectUri: string): string {
  const host = new URL(redirectUri).hostname;
  if (host === "claude.ai" || host === "claude.com") return "Claude";
  if (host === "chatgpt.com") return "ChatGPT";
  return "a program on this computer";
}

const LOOPBACK = new Set(["localhost", "127.0.0.1", "[::1]"]);

export function isLoopback(uri: string): boolean {
  let u: URL;
  try {
    u = new URL(uri);
  } catch {
    return false;
  }
  return (
    u.protocol === "http:" && LOOPBACK.has(u.hostname) && !u.username && !u.password && !u.hash
  );
}

export function redirectAllowed(uri: string): boolean {
  return CALLBACKS.has(uri) || isLoopback(uri);
}

/** Exact, or on loopback the same but for the port (RFC 8252 section 7.3). */
export function sameRedirect(registered: string, presented: string): boolean {
  if (registered === presented) return true;
  if (!isLoopback(registered) || !isLoopback(presented)) return false;
  const a = new URL(registered);
  const b = new URL(presented);
  return a.hostname === b.hostname && a.pathname === b.pathname && a.search === b.search;
}

function withParams(uri: string, params: Record<string, string | null | undefined>): string {
  const u = new URL(uri);
  for (const [k, v] of Object.entries(params)) if (v) u.searchParams.set(k, v);
  u.searchParams.set("iss", issuer());
  return u.toString();
}

// ---------------------------------------------------------------------------------------------
// Registration (RFC 7591).

const Registration = z.object({
  redirect_uris: z.array(z.string().max(2000)).min(1).max(10),
  client_name: z.string().max(500).optional(),
  grant_types: z.array(z.string()).optional(),
  response_types: z.array(z.string()).optional(),
  token_endpoint_auth_method: z.string().optional(),
  scope: z.string().max(200).optional(),
});

export function cleanName(name: string | undefined): string {
  const s = (name ?? "")
    .replace(/[\p{Cc}\p{Cf}]/gu, "")
    .replace(/\s+/g, " ")
    .trim();
  return s.slice(0, 60) || "An assistant";
}

const OAUTH = systemActor("oauth");

export async function registerClient(raw: unknown, ip: string) {
  const limited = await take([
    { name: "oauth-register-ip", who: ip, limit: 30, windowSec: 3600 },
    { name: "oauth-register-all", who: "all", limit: 300, windowSec: 3600 },
  ]);
  if (!limited.ok) {
    throw new OAuthError(429, "temporarily_unavailable", "Too many registrations. Try later.");
  }
  const r = Registration.safeParse(raw);
  if (!r.success) {
    const i = r.error.issues[0];
    throw new OAuthError(400, "invalid_client_metadata", `${i?.path.join(".")}: ${i?.message}`);
  }
  const bad = r.data.redirect_uris.find((u) => !redirectAllowed(u));
  if (bad) {
    throw new OAuthError(
      400,
      "invalid_redirect_uri",
      `Afterword sends codes only to Claude, ChatGPT or a loopback address on this computer, not ${bad}.`,
    );
  }
  if (r.data.grant_types?.some((g) => g !== "authorization_code" && g !== "refresh_token")) {
    throw new OAuthError(
      400,
      "invalid_client_metadata",
      "grant_types: authorization_code, refresh_token.",
    );
  }
  if (r.data.response_types?.some((t) => t !== "code")) {
    throw new OAuthError(400, "invalid_client_metadata", "response_types: code.");
  }
  const id = `oc_${randomId(24)}`;
  const name = cleanName(r.data.client_name);
  await pg()`insert into afterword.oauth_clients (id, name, redirect_uris)
             values (${id}, ${name}, ${r.data.redirect_uris})`;
  await logEvent(OAUTH, {
    action: "oauth.client_registered",
    target: id,
    detail: { name, redirectUris: r.data.redirect_uris, ip },
  });
  return {
    client_id: id,
    client_id_issued_at: Math.floor(Date.now() / 1000),
    client_name: name,
    redirect_uris: r.data.redirect_uris,
    grant_types: ["authorization_code", "refresh_token"],
    response_types: ["code"],
    token_endpoint_auth_method: "none",
  };
}

// ---------------------------------------------------------------------------------------------
// The authorization request.

export interface AuthorizeRequest {
  client: { id: string; name: string; pinned: boolean };
  redirectUri: string;
  state: string | null;
  codeChallenge: string;
  requested: Scope[];
}

export type Authorize =
  | { kind: "fatal"; message: string }
  | { kind: "redirect"; url: string }
  | { kind: "ok"; request: AuthorizeRequest };

export function parseScopes(s: string | undefined | null): Scope[] {
  const asked = (s ?? "").split(/\s+/).filter((x): x is Scope => SCOPES.includes(x as Scope));
  return asked.length ? [...new Set(asked)] : ["read", "write"];
}

export async function parseAuthorize(p: Record<string, string | undefined>): Promise<Authorize> {
  if (Object.values(p).some((v) => (v?.length ?? 0) > 2000)) {
    return { kind: "fatal", message: "This link is too long to be real." };
  }
  const client = p.client_id ? await clientById(p.client_id) : null;
  if (!client) {
    return {
      kind: "fatal",
      message:
        "This link names an assistant Afterword doesn't know. Start connecting again from Claude or ChatGPT.",
    };
  }
  const presented = p.redirect_uri;
  const redirectUri = presented
    ? client.redirectUris.some((r) => sameRedirect(r, presented)) && redirectAllowed(presented)
      ? presented
      : null
    : client.redirectUris.length === 1
      ? client.redirectUris[0]!
      : null;
  if (!redirectUri) {
    return {
      kind: "fatal",
      message: "This link's return address isn't one the assistant registered.",
    };
  }
  const back = (error: string, description: string): Authorize => ({
    kind: "redirect",
    url: withParams(redirectUri, { error, error_description: description, state: p.state }),
  });
  if (p.response_type !== "code")
    return back("unsupported_response_type", "Only response_type=code.");
  if (p.code_challenge_method !== "S256" || !PKCE.test(p.code_challenge ?? "")) {
    return back(
      "invalid_request",
      "PKCE is required: code_challenge with code_challenge_method=S256.",
    );
  }
  if (p.resource && p.resource !== mcpResource() && p.resource !== issuer()) {
    return back("invalid_target", `The only resource here is ${mcpResource()}.`);
  }
  return {
    kind: "ok",
    request: {
      client: { id: client.id, name: client.name, pinned: client.pinned },
      redirectUri,
      state: p.state || null,
      codeChallenge: p.code_challenge!,
      requested: parseScopes(p.scope),
    },
  };
}

function userActor(u: User): Actor {
  return { id: `user:${u.id}`, label: u.name?.trim() || u.email, via: "site", userId: u.id };
}

/** The person said yes, with these scopes: a grant with a one-use code, and where to send it. */
export async function approve(
  user: User,
  r: AuthorizeRequest,
  scopes: Scope[],
  now = new Date(),
): Promise<string> {
  // Never more than the assistant asked for, nor than the person allowed.
  const chosen: Scope[] = [
    ...new Set<Scope>(["read", ...scopes.filter((s) => r.requested.includes(s))]),
  ].filter((s) => SCOPES.includes(s));
  const code = `aw_code_${randomId(32)}`;
  const id = `og_${randomId(16)}`;
  const label =
    destinationName(r.redirectUri) === "a program on this computer"
      ? r.client.name
      : destinationName(r.redirectUri);
  await pg()`
    insert into afterword.oauth_grants
      (id, client_id, user_id, email, label, scopes, redirect_uri, code_hash, code_challenge,
       code_expires_at, ends_at)
    values (${id}, ${r.client.id}, ${user.id}, ${user.email}, ${label}, ${chosen}, ${r.redirectUri},
            ${sha256(code)}, ${r.codeChallenge}, ${new Date(now.getTime() + CODE_MS)},
            ${new Date(now.getTime() + GRANT_MS)})`;
  await logEvent(userActor(user), {
    action: "oauth.approved",
    target: id,
    detail: { client: r.client.id, label, scopes: chosen, to: new URL(r.redirectUri).host },
  });
  // Someone with a moment at an unlocked computer could connect an assistant; the mail says so.
  await sendQuietly(
    noticeMail(
      user.email,
      `${label} was connected to your plans`,
      [
        `${label} can now read your plans in Afterword${chosen.includes("write") ? ', and add and change things, which wait as "needs checking" until you look at them' : ""}.`,
        `If you didn't do this, open Afterword, choose Settings, and under "Claude and ChatGPT" choose Disconnect.`,
      ],
      `oauth-approved:${id}`,
    ),
  );
  return withParams(r.redirectUri, { code, state: r.state });
}

export function denied(r: AuthorizeRequest): string {
  return withParams(r.redirectUri, {
    error: "access_denied",
    error_description: "The person said no.",
    state: r.state,
  });
}

// ---------------------------------------------------------------------------------------------
// The token endpoint.

export interface Tokens {
  access_token: string;
  token_type: "Bearer";
  expires_in: number;
  refresh_token: string;
  scope: string;
}

function challengeOf(verifier: string): string {
  return createHash("sha256").update(verifier).digest("base64url");
}

/**
 * The client a JWT assertion names (RFC 7523), for a client that sends only that: ChatGPT's
 * metadata document prefers private_key_jwt, and its token request carries an assertion instead of
 * a client_id (seen on Overlook, 2026-12-09). Unverified, so it counts for no more than a
 * client_id would: the client is still public and held to PKCE.
 */
export function assertedClient(form: URLSearchParams): string | undefined {
  if (
    form.get("client_assertion_type") !== "urn:ietf:params:oauth:client-assertion-type:jwt-bearer"
  ) {
    return undefined;
  }
  try {
    const part = (form.get("client_assertion") ?? "").split(".")[1] ?? "";
    const claims = JSON.parse(Buffer.from(part, "base64url").toString("utf8")) as { sub?: unknown };
    return typeof claims.sub === "string" && claims.sub.length <= 512 ? claims.sub : undefined;
  } catch {
    return undefined;
  }
}

function clientIdOf(form: URLSearchParams, authorization: string | null): string {
  const fromBody = form.get("client_id");
  if (fromBody) return fromBody;
  if (authorization?.startsWith("Basic ")) {
    const decoded = Buffer.from(authorization.slice(6), "base64").toString("utf8");
    return decodeURIComponent(decoded.split(":")[0] ?? "");
  }
  return assertedClient(form) ?? "";
}

export async function token(
  form: URLSearchParams,
  authorization: string | null,
  now = new Date(),
): Promise<Tokens> {
  const clientId = clientIdOf(form, authorization);
  const client = clientId ? await clientById(clientId) : null;
  if (!client) throw new OAuthError(401, "invalid_client", "Unknown client_id. Register again.");
  const resource = form.get("resource");
  if (resource && resource !== mcpResource() && resource !== issuer()) {
    throw new OAuthError(400, "invalid_target", `The only resource here is ${mcpResource()}.`);
  }
  const type = form.get("grant_type");
  if (type === "authorization_code") return exchange(form, client.id, now);
  if (type === "refresh_token") return refresh(form, client.id, now);
  throw new OAuthError(
    400,
    "unsupported_grant_type",
    "grant_type: authorization_code or refresh_token.",
  );
}

interface Grant {
  id: string;
  client_id: string;
  user_id: string;
  email: string;
  label: string;
  scopes: Scope[];
  redirect_uri: string;
  code_hash: string | null;
  code_challenge: string | null;
  code_expires_at: Date | null;
  access_hash: string | null;
  access_expires_at: Date | null;
  refresh_hash: string | null;
  prev_refresh_hash: string | null;
  refresh_expires_at: Date | null;
  created_at: Date;
  last_used_at: Date | null;
  ends_at: Date;
  revoked_at: Date | null;
}

async function exchange(form: URLSearchParams, clientId: string, now: Date): Promise<Tokens> {
  const code = form.get("code") ?? "";
  const verifier = form.get("code_verifier") ?? "";
  const redirectUri = form.get("redirect_uri");
  if (!CODE.test(code)) throw grantError("That isn't an authorization code.");
  if (!PKCE.test(verifier)) throw grantError("A code_verifier (PKCE) is required.");
  const [g] = await pg()<
    Grant[]
  >`select * from afterword.oauth_grants where code_hash = ${sha256(code)}`;
  if (!g || g.revoked_at || !g.code_expires_at || g.code_expires_at <= now) {
    throw grantError("The code is unknown, used or expired.");
  }
  if (g.client_id !== clientId) throw grantError("The code was issued to another client.");
  if (redirectUri && !sameRedirect(g.redirect_uri, redirectUri)) {
    throw grantError("redirect_uri differs from the one the code was sent to.");
  }
  if (!safeEqual(challengeOf(verifier), g.code_challenge ?? "")) {
    throw grantError("The code_verifier doesn't match the code_challenge.");
  }
  const user = await userById(g.user_id);
  if (!user) throw grantError("That person's account is gone.");
  const tokens = await issue(g, "code", now);
  // The same assistant connected again replaces its earlier connection, once the new one works:
  // the assistant has thrown the old tokens away, so they'd only linger as live credentials, and
  // Settings would list "Claude" once for every try.
  await pg()`
    update afterword.oauth_grants set revoked_at = ${now}
    where user_id = ${g.user_id} and label = ${g.label} and id <> ${g.id} and revoked_at is null`;
  await logEvent(userActor(user), {
    action: "oauth.connected",
    target: g.id,
    detail: { client: g.client_id, label: g.label, scopes: g.scopes },
  });
  return tokens;
}

async function refresh(form: URLSearchParams, clientId: string, now: Date): Promise<Tokens> {
  const presented = form.get("refresh_token") ?? "";
  if (!REFRESH.test(presented)) throw grantError("That isn't a refresh token.");
  const hash = sha256(presented);
  const [g] = await pg()<
    Grant[]
  >`select * from afterword.oauth_grants where refresh_hash = ${hash}`;
  if (!g) {
    // A rotated refresh token used again: someone else has a copy. End the grant.
    const [reused] = await pg()<Grant[]>`
      update afterword.oauth_grants set revoked_at = ${now}
      where prev_refresh_hash = ${hash} and revoked_at is null returning *`;
    if (reused) {
      await logEvent(OAUTH, {
        action: "oauth.refresh_reused",
        target: reused.id,
        detail: { label: reused.label, revoked: true },
      });
      await sendQuietly(
        noticeMail(
          reused.email,
          "We disconnected an assistant",
          [
            `Afterword disconnected ${reused.label} from your account, because one of its keys was used twice. That can mean a copy of it exists somewhere else. Nothing in your plans changed.`,
            `If you still want to use ${reused.label} with Afterword, connect it again from ${reused.label}.`,
          ],
          `reuse:${reused.id}`,
        ),
      );
    }
    throw grantError("The refresh token is unknown, used, revoked or expired. Sign in again.");
  }
  if (g.revoked_at || !g.refresh_expires_at || g.refresh_expires_at <= now || g.ends_at <= now) {
    throw grantError("The refresh token is unknown, used, revoked or expired. Sign in again.");
  }
  if (g.client_id !== clientId) throw grantError("The refresh token was issued to another client.");
  if (!(await userById(g.user_id))) throw grantError("That person's account is gone.");
  return issue(g, "refresh", now);
}

/** New access and refresh tokens, replacing the code or refresh token presented, once. */
async function issue(g: Grant, via: "code" | "refresh", now: Date): Promise<Tokens> {
  const access = `aw_oauth_${randomId(40)}`;
  const refreshToken = `aw_refresh_${randomId(40)}`;
  const end = g.ends_at.getTime();
  const accessUntil = Math.min(now.getTime() + ACCESS_MS, end);
  const current =
    via === "code" ? pg()`code_hash = ${g.code_hash}` : pg()`refresh_hash = ${g.refresh_hash}`;
  const rows = await pg()`
    update afterword.oauth_grants set
      code_hash = null, code_challenge = null, code_expires_at = null,
      access_hash = ${sha256(access)}, access_expires_at = ${new Date(accessUntil)},
      refresh_hash = ${sha256(refreshToken)}, prev_refresh_hash = ${g.refresh_hash},
      refresh_expires_at = ${new Date(Math.min(now.getTime() + REFRESH_MS, end))},
      last_used_at = ${now}
    where id = ${g.id} and ${current} and revoked_at is null`;
  if (!rows.count) throw grantError("That was just used. Sign in again.");
  return {
    access_token: access,
    token_type: "Bearer",
    expires_in: Math.max(1, Math.floor((accessUntil - now.getTime()) / 1000)),
    refresh_token: refreshToken,
    scope: g.scopes.join(" "),
  };
}

// ---------------------------------------------------------------------------------------------
// Using and managing connections.

/** Who is calling /mcp: the connection and its person. */
export interface Machine {
  id: string;
  label: string;
  scopes: Scope[];
  user: User;
}

export async function oauthMachine(secret: string, now = new Date()): Promise<Machine | null> {
  if (!ACCESS.test(secret)) return null;
  const [g] = await pg()<Grant[]>`
    select * from afterword.oauth_grants where access_hash = ${sha256(secret)}`;
  if (!g || g.revoked_at || !g.access_expires_at || g.access_expires_at <= now) return null;
  const user = await userById(g.user_id);
  if (!user) return null;
  if (!g.last_used_at || now.getTime() - g.last_used_at.getTime() > TOUCH_MS) {
    await pg()`update afterword.oauth_grants set last_used_at = ${now} where id = ${g.id}`;
  }
  return { id: g.id, label: g.label, scopes: g.scopes, user };
}

export interface Connection {
  id: string;
  label: string;
  scopes: Scope[];
  created_at: Date;
  last_used_at: Date | null;
  ends_at: Date;
}

/** A person's connected assistants that still work. */
export async function listConnections(userId: string, now = new Date()): Promise<Connection[]> {
  return pg()<Connection[]>`
    select id, label, scopes, created_at, last_used_at, ends_at
    from afterword.oauth_grants
    where user_id = ${userId} and revoked_at is null and ends_at > ${now}
      and refresh_hash is not null and refresh_expires_at > ${now}
    order by created_at desc`;
}

export async function revokeGrant(actor: Actor, userId: string, id: string): Promise<boolean> {
  const rows = await pg()<{ label: string }[]>`
    update afterword.oauth_grants set revoked_at = now()
    where id = ${id} and user_id = ${userId} and revoked_at is null returning label`;
  if (!rows[0]) return false;
  await logEvent(actor, { action: "oauth.revoked", target: id, detail: { label: rows[0].label } });
  return true;
}

/** Daily: grants a month past their end, and clients nobody approved in a month. */
export async function sweepOAuth(): Promise<{ grants: number; clients: number }> {
  const grants = await pg()`
    delete from afterword.oauth_grants
    where greatest(code_expires_at, refresh_expires_at, revoked_at) < now() - interval '30 days'
       or ends_at < now() - interval '30 days'`;
  const clients = await pg()`
    delete from afterword.oauth_clients c
    where c.created_at < now() - interval '30 days'
      and not exists (select 1 from afterword.oauth_grants g where g.client_id = c.id)`;
  return { grants: grants.count, clients: clients.count };
}
