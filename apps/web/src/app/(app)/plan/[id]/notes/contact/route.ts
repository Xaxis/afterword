import { notFound } from "next/navigation";
import { NO_STORE } from "@/server/http";
import { firstName } from "@/server/plan/access";
import { notesAddressFor } from "@/server/plan/notes-email";
import { pagePlan } from "@/server/plan/page";

export const dynamic = "force-dynamic";

/** The plan's notes address as a contact card, so a phone keeps it: "Afterword notes". */
export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const { p } = await pagePlan(id);
  const a = await notesAddressFor(p);
  if (!a.address || !a.mayUse) notFound();
  const owner = firstName(p.name).replace(/[;,\n\\]/g, "");
  const card = [
    "BEGIN:VCARD",
    "VERSION:3.0",
    `FN:Afterword notes (${owner})`,
    `N:Notes (${owner});Afterword;;;`,
    `EMAIL;TYPE=INTERNET:${a.address}`,
    `NOTE:Email notes and photos for ${owner}'s plan here. Afterword reads them and asks you to check what it found.`,
    "END:VCARD",
    "",
  ].join("\r\n");
  return new Response(card, {
    headers: {
      ...NO_STORE,
      "content-type": "text/vcard; charset=utf-8",
      "content-disposition": 'attachment; filename="afterword-notes.vcf"',
    },
  });
}
