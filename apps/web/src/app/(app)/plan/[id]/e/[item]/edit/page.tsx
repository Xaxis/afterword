import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { BackLink } from "@/components/BackLink";
import { EntryForm } from "@/components/EntryForm";
import { Page } from "@/components/Page";
import { getItem } from "@/server/plan/items";
import { orNotFound, pagePlan } from "@/server/plan/page";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Change" };

export default async function Edit({ params }: { params: Promise<{ id: string; item: string }> }) {
  const { id, item: itemId } = await params;
  const { p } = await pagePlan(id, `/plan/${id}/e/${itemId}/edit`);
  const item = await orNotFound(getItem(p, itemId));
  if (!item.canEdit || p.state === "death") redirect(`/plan/${id}/e/${itemId}`);
  return (
    <Page>
      <BackLink href={`/plan/${id}/e/${itemId}`}>{item.title}</BackLink>
      <p className="running mb-1">{item.kind.label}</p>
      <h1 className="text-h1 mb-10">Change {item.title}</h1>
      <EntryForm
        planId={id}
        kindKey={item.kind.key}
        item={{ id: item.id, rev: item.rev, values: item.values }}
        cancelHref={`/plan/${id}/e/${itemId}`}
      />
    </Page>
  );
}
