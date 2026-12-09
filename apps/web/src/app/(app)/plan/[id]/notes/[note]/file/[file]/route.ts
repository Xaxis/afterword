import { notFound } from "next/navigation";
import { NO_STORE } from "@/server/http";
import { noteFile } from "@/server/plan/notes";
import { pagePlan } from "@/server/plan/page";

export const dynamic = "force-dynamic";

/** A note's photo or PDF, decrypted for the person checking it. Never cached, never indexed. */
export async function GET(
  _req: Request,
  ctx: { params: Promise<{ id: string; note: string; file: string }> },
) {
  const { id, note, file } = await ctx.params;
  const { p } = await pagePlan(id);
  try {
    const f = await noteFile(p, note, file);
    return new Response(new Uint8Array(f.bytes), {
      headers: {
        ...NO_STORE,
        "content-type": f.mime,
        "content-disposition": "inline",
        "x-content-type-options": "nosniff",
        "x-robots-tag": "noindex",
      },
    });
  } catch {
    notFound();
  }
}
