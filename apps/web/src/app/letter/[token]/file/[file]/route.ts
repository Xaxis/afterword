import { notFound } from "next/navigation";
import { disposition, NO_STORE } from "@/server/http";
import { letterFile } from "@/server/plan/letters";

export const dynamic = "force-dynamic";

/**
 * A photo or paper kept with a letter, for the person outside the circle it was sent to: the
 * letter's own link is the only proof (server/plan/letters.ts). Never cached, never indexed.
 */
export async function GET(req: Request, ctx: { params: Promise<{ token: string; file: string }> }) {
  const { token, file } = await ctx.params;
  const f = await letterFile(token, file);
  if (!f) notFound();
  const download = new URL(req.url).searchParams.get("download") === "1";
  return new Response(new Uint8Array(f.bytes), {
    headers: {
      ...NO_STORE,
      "content-type": f.mime,
      "content-disposition": disposition(download ? "attachment" : "inline", f.name),
      "x-content-type-options": "nosniff",
      "x-robots-tag": "noindex",
    },
  });
}
