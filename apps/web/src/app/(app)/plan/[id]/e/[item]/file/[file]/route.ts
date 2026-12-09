import { notFound } from "next/navigation";
import { NO_STORE } from "@/server/http";
import { entryFile } from "@/server/plan/entry-files";
import { pagePlan } from "@/server/plan/page";

export const dynamic = "force-dynamic";

/**
 * A paper or photo kept with an entry, decrypted for someone who may see the entry. Opens in the
 * browser; `?download=1` saves it under its own name. Never cached, never indexed.
 */
export async function GET(
  req: Request,
  ctx: { params: Promise<{ id: string; item: string; file: string }> },
) {
  const { id, item, file } = await ctx.params;
  const { p } = await pagePlan(id);
  try {
    const f = await entryFile(p, item, file);
    const download = new URL(req.url).searchParams.get("download") === "1";
    const name = encodeURIComponent(f.name.replace(/[\r\n"]/g, ""));
    return new Response(new Uint8Array(f.bytes), {
      headers: {
        ...NO_STORE,
        "content-type": f.mime,
        "content-disposition": `${download ? "attachment" : "inline"}; filename*=UTF-8''${name}`,
        "x-content-type-options": "nosniff",
        "x-robots-tag": "noindex",
      },
    });
  } catch {
    notFound();
  }
}
