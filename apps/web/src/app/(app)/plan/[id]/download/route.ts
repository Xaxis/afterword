import { redirect } from "next/navigation";
import { disposition, NO_STORE } from "@/server/http";
import { planArchive } from "@/server/plan/export";
import { pagePlan } from "@/server/plan/page";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

/**
 * Everything this person may see in a plan, as one ZIP (server/plan/export.ts). It's all of it at
 * once, so it needs a sign-in from the last 15 minutes, like the other things that matter most.
 */
export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const { p, viewer } = await pagePlan(id, `/plan/${id}`);
  if (!viewer.fresh) {
    redirect(`/signin?again=1&next=${encodeURIComponent(`/plan/${id}/download`)}`);
  }
  const { fileName, stream } = await planArchive(p);
  return new Response(stream, {
    headers: {
      ...NO_STORE,
      "content-type": "application/zip",
      "content-disposition": disposition("attachment", fileName),
      "x-content-type-options": "nosniff",
      "x-robots-tag": "noindex",
    },
  });
}
