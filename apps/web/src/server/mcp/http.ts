/**
 * POST /mcp: Afterword over MCP's Streamable HTTP transport (from Overhead's, UPSTREAM.md).
 * Stateless: each request checks its OAuth access token and gets its own server and transport,
 * and every answer is one JSON body, so any serverless instance can take any request. Nothing
 * streams, so GET and DELETE answer 405, as the transport allows. Without a token, the 401 says
 * where OAuth starts.
 */
import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";
import { take } from "../auth/limits";
import { oauthMachine, resourceMetadataUrl } from "../auth/oauth";
import { env } from "../env";
import { mcpServer } from "./server";

// Tool calls carry text, never files: a plan's entries are small.
const MAX_BODY = 1_000_000;

function json(status: number, body: unknown, headers: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json", "cache-control": "no-store", ...headers },
  });
}

function bearer(req: Request): string {
  const h = req.headers.get("authorization") ?? "";
  return /^Bearer\s+/i.test(h) ? h.replace(/^Bearer\s+/i, "").trim() : "";
}

/** RFC 6750 §3 and RFC 9728 §5.1: say where the metadata is; say "invalid_token" if one was sent. */
function challenge(presented: boolean): Response {
  const params = [
    'realm="afterword"',
    `resource_metadata="${resourceMetadataUrl()}"`,
    'scope="read write"',
    ...(presented ? ['error="invalid_token"'] : []),
  ];
  return json(
    401,
    { error: { code: "unauthorized", message: "Connect with OAuth first." } },
    { "www-authenticate": `Bearer ${params.join(", ")}` },
  );
}

export async function handleMcp(req: Request): Promise<Response> {
  try {
    // Refusing foreign origins is MCP's rule against DNS rebinding.
    const origin = req.headers.get("origin");
    if (origin && origin !== env().PUBLIC_ORIGIN && origin !== new URL(req.url).origin) {
      return json(403, { error: { code: "forbidden_origin", message: "Not from this origin." } });
    }
    const secret = bearer(req);
    const machine = secret ? await oauthMachine(secret) : null;
    if (!machine) return challenge(secret !== "");
    if (req.method !== "POST")
      return new Response(null, { status: 405, headers: { allow: "POST" } });
    const limited = await take([
      { name: "mcp-min", who: machine.id, limit: 120, windowSec: 60 },
      { name: "mcp-day", who: machine.user.id, limit: 5_000, windowSec: 86_400 },
    ]);
    if (!limited.ok) {
      return json(
        429,
        {
          error: { code: "slow_down", message: `Too many calls. Wait ${limited.retryAfterSec} s.` },
        },
        { "retry-after": String(limited.retryAfterSec) },
      );
    }
    const server = mcpServer(machine);
    const transport = new WebStandardStreamableHTTPServerTransport({
      sessionIdGenerator: undefined,
      enableJsonResponse: true,
      maxRequestBodySize: MAX_BODY,
    });
    await server.connect(transport);
    try {
      const res = await transport.handleRequest(req);
      res.headers.set("cache-control", "no-store");
      return res;
    } finally {
      await server.close();
    }
  } catch (e) {
    console.error("mcp failed", e instanceof Error ? e.message : e);
    return json(500, { error: { code: "failed", message: "Afterword couldn't answer that." } });
  }
}
