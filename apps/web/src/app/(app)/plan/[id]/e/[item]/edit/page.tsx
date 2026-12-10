import { forOthers } from "@afterword/core";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { BackLink } from "@/components/BackLink";
import { EntryForm } from "@/components/EntryForm";
import { Page } from "@/components/Page";
import { ChapterIcon } from "@/components/ui";
import { firstName } from "@/server/plan/access";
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
      <header className="mb-8 flex items-start gap-4">
        <ChapterIcon section={item.kind.section} large />
        <div className="min-w-0">
          <p className="font-sans text-[1.0625rem] font-semibold text-ink-soft">
            {p.isPlanner ? item.kind.label : forOthers(item.kind.label, firstName(p.name))}
          </p>
          <h1 className="text-h1 [overflow-wrap:anywhere]">Change {item.title}</h1>
        </div>
      </header>
      <div className="card card-pad">
        <EntryForm
          planId={id}
          kindKey={item.kind.key}
          item={{ id: item.id, rev: item.rev, values: item.values }}
          cancelHref={`/plan/${id}/e/${itemId}`}
        />
      </div>
    </Page>
  );
}
