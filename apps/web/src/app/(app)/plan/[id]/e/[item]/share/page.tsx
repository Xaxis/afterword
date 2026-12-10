import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { BackLink } from "@/components/BackLink";
import { Page } from "@/components/Page";
import { SharingForm } from "@/components/SharingForm";
import { listMembers } from "@/server/plan/circle";
import { getItem } from "@/server/plan/items";
import { orNotFound, pagePlan } from "@/server/plan/page";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Who sees this" };

export default async function Share({ params }: { params: Promise<{ id: string; item: string }> }) {
  const { id, item: itemId } = await params;
  const { p } = await pagePlan(id, `/plan/${id}/e/${itemId}/share`);
  if (!p.isPlanner || p.state === "death") redirect(`/plan/${id}/e/${itemId}`);
  const item = await orNotFound(getItem(p, itemId));
  const people = (await listMembers(p)).filter((m) => !m.isYou && m.status !== "waiting");
  return (
    <Page>
      <BackLink href={`/plan/${id}/e/${itemId}`}>{item.title}</BackLink>
      <p className="running mb-1">{item.kind.label}</p>
      <h1 className="text-h1 mb-10">
        Who sees{" "}
        {item.kind.many ? item.title : `your ${item.kind.label.toLowerCase().replace(/^my /, "")}`}?
      </h1>
      <div className="card card-pad">
        <SharingForm
          planId={id}
          itemId={item.id}
          sharing={item.sharing}
          people={people.map((m) => ({
            id: m.id,
            name: m.name,
            role: m.role,
            executor: m.executor,
          }))}
        />
      </div>
    </Page>
  );
}
