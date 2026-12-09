import { kindOf, SECTIONS } from "@afterword/core";
import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { BackLink } from "@/components/BackLink";
import { EntryForm } from "@/components/EntryForm";
import { KindNotes } from "@/components/KindNotes";
import { Page } from "@/components/Page";
import { pagePlan } from "@/server/plan/page";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ kind: string }>;
}): Promise<Metadata> {
  const { kind } = await params;
  const k = kindOf(kind);
  return { title: k ? `Add ${k.label.toLowerCase()}` : "Add" };
}

export default async function Add({
  params,
  searchParams,
}: {
  params: Promise<{ id: string; kind: string }>;
  searchParams: Promise<{ then?: string }>;
}) {
  const { id, kind: kindKey } = await params;
  const sp = await searchParams;
  const kind = kindOf(kindKey);
  if (!kind) notFound();
  const { p } = await pagePlan(id, `/plan/${id}/add/${kindKey}`);
  if (p.role === "trusted" || p.state === "death") redirect(`/plan/${id}`);
  const section = SECTIONS.find((s) => s.key === kind.section)!;
  const guided = sp.then === "next";
  return (
    <Page>
      <BackLink href={guided ? `/plan/${id}` : `/plan/${id}/s/${section.key}#k-${kind.key}`}>
        {guided ? "Contents" : section.title}
      </BackLink>
      <p className="running mb-1">{section.title}</p>
      <h1 className="text-h1 mb-4">
        {kind.many ? `Add a ${kind.label.toLowerCase()}` : kind.label}
      </h1>
      <p className="text-lead mb-10 font-serif">{kind.why}</p>
      <EntryForm
        planId={id}
        kindKey={kind.key}
        then={guided ? "next" : undefined}
        cancelHref={
          guided
            ? `/plan/${id}/next?after=${kind.key}`
            : `/plan/${id}/s/${section.key}#k-${kind.key}`
        }
      />
      <KindNotes kind={kind} />
    </Page>
  );
}
