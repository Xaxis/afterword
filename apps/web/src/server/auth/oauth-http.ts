/**
 * The OAuth endpoints' HTTP edges (adapted from Overhead's auth/oauth-http.ts, UPSTREAM.md):
 * metadata, registration, the token endpoint, and the consent form's answer. Thin: parse the
 * request, call server/auth/oauth, shape the answer.
 */
import { failure, fromUs, NO_STORE } from "../http";
import {
  approve,
  authorizationServerMetadata,
  denied,
  OAuthError,
  parseAuthorize,
  parseScopes,
  protectedResourceMetadata,
  registerClient,
  token,
} from "./oauth";
import { clientIp, ipPrefix } from "./people";
import { apiViewer } from "./viewer";

/** Discovery is read by assistants' servers and by browsers (MCP Inspector): open to any origin. */
const CORS = {
  "access-control-allow-origin": "*",
  "access-control-allow-methods": "GET, POST, OPTIONS",
  "access-control-allow-headers": "content-type, authorization, mcp-protocol-version",
};

function json(status: number, body: unknown, cors = false): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json", ...NO_STORE, ...(cors ? CORS : {}) },
  });
}

export function preflight(): Response {
  return new Response(null, { status: 204, headers: CORS });
}

function oauthFailure(e: unknown, where: string): Response {
  if (e instanceof OAuthError) {
    const headers: Record<string, string> = {
      "content-type": "application/json",
      ...NO_STORE,
      ...CORS,
    };
    if (e.status === 401) headers["www-authenticate"] = 'Basic realm="afterword"';
    return new Response(JSON.stringify(e.body()), { status: e.status, headers });
  }
  return failure(e, where);
}

export function protectedResourceResponse(): Response {
  return json(200, protectedResourceMetadata(), true);
}

export function authorizationServerResponse(): Response {
  return json(200, authorizationServerMetadata(), true);
}

export async function registerResponse(req: Request): Promise<Response> {
  try {
    if (!req.headers.get("content-type")?.includes("application/json")) {
      throw new OAuthError(400, "invalid_client_metadata", "Send JSON.");
    }
    const text = await req.text();
    if (text.length > 8192) throw new OAuthError(400, "invalid_client_metadata", "Too large.");
    let body: unknown;
    try {
      body = JSON.parse(text);
    } catch {
      throw new OAuthError(400, "invalid_client_metadata", "That isn't JSON.");
    }
    return json(201, await registerClient(body, ipPrefix(clientIp(req.headers))), true);
  } catch (e) {
    return oauthFailure(e, "oauth register");
  }
}

export async function tokenResponse(req: Request): Promise<Response> {
  try {
    if (!req.headers.get("content-type")?.includes("application/x-www-form-urlencoded")) {
      throw new OAuthError(400, "invalid_request", "Send application/x-www-form-urlencoded.");
    }
    const text = await req.text();
    if (text.length > 8192) throw new OAuthError(400, "invalid_request", "Too large.");
    return json(
      200,
      await token(new URLSearchParams(text), req.headers.get("authorization")),
      true,
    );
  } catch (e) {
    return oauthFailure(e, "oauth token");
  }
}

function page(status: number, message: string): Response {
  return new Response(
    `<!doctype html><meta charset="utf-8"><title>Afterword</title><body style="font:20px/1.6 Georgia,serif;max-width:34rem;margin:4rem auto;padding:0 1rem;color:#1f1a14;background:#f7f2e8"><p>${message}</p><p><a href="/">Back to Afterword</a></p>`,
    { status, headers: { "content-type": "text/html; charset=utf-8", ...NO_STORE } },
  );
}

function see(url: string): Response {
  return new Response(null, { status: 303, headers: { location: url, ...NO_STORE } });
}

/**
 * POST /oauth/approve: the consent page's Allow or Don't allow. Only from Afterword's own page,
 * only with a sign-in from the last 15 minutes, and the request is checked again from scratch.
 */
export async function approveResponse(req: Request): Promise<Response> {
  try {
    if (!fromUs(req)) return page(403, "This has to come from Afterword's own page.");
    const viewer = await apiViewer(req);
    if (viewer instanceof Response) return viewer;
    const form = await req.formData();
    const params: Record<string, string> = {};
    for (const [k, v] of form.entries()) if (typeof v === "string") params[k] = v;
    const parsed = await parseAuthorize(params);
    if (parsed.kind === "fatal") return page(400, parsed.message);
    if (parsed.kind === "redirect") return see(parsed.url);
    if (params.decision !== "allow") return see(denied(parsed.request));
    if (!viewer.fresh) {
      return page(
        403,
        "To connect an assistant, please sign in again first, then start again from the assistant.",
      );
    }
    const scopes = parseScopes(params.write === "yes" ? "read write" : "read");
    return see(await approve(viewer.user, parsed.request, scopes));
  } catch (e) {
    return oauthFailure(e, "oauth approve");
  }
}
