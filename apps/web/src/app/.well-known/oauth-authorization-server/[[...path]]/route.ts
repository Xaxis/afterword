import { authorizationServerResponse, preflight } from "@/server/auth/oauth-http";

/** RFC 8414, at the root and at the resource's path (some clients ask there). */
export const dynamic = "force-dynamic";

export async function GET(_: Request, ctx: { params: Promise<{ path?: string[] }> }) {
  const { path = [] } = await ctx.params;
  if (path.length && path.join("/") !== "mcp") return new Response("Not found", { status: 404 });
  return authorizationServerResponse();
}

export const OPTIONS = preflight;
