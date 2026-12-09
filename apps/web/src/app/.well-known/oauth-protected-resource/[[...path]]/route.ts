import { preflight, protectedResourceResponse } from "@/server/auth/oauth-http";

/** RFC 9728, at the root and at the path /mcp's 401 names. */
export const dynamic = "force-dynamic";

export async function GET(_: Request, ctx: { params: Promise<{ path?: string[] }> }) {
  const { path = [] } = await ctx.params;
  if (path.length && path.join("/") !== "mcp") return new Response("Not found", { status: 404 });
  return protectedResourceResponse();
}

export const OPTIONS = preflight;
