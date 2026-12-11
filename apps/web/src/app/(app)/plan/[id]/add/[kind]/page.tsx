import { addWords, forOthers, kindOf, SECTIONS } from "@afterword/core";
import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { BackLink } from "@/components/BackLink";
import { EntryForm } from "@/components/EntryForm";
import { KindNotes } from "@/components/KindNotes";
import { Page } from "@/components/Page";
import { ChapterIcon } from "@/components/ui";
import { firstName } from "@/server/plan/access";
import { pagePlan } from "@/server/plan/page";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ kind: string }>;
}): Promise<Metadata> {
  const { kind } = await params;
  const k = kindOf(kind);
  return { title: k ? (k.many ? addWords(k) : k.label) : "Add" };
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
      <header className="mb-5 flex items-start gap-4">
        <ChapterIcon section={section.key} large />
        <div>
          <p className="font-sans text-[1.0625rem] font-semibold text-ink-soft">{section.title}</p>
          <h1 className="text-h1">
            {p.isPlanner
              ? kind.many
                ? addWords(kind)
                : kind.label
              : forOthers(kind.many ? addWords(kind) : kind.label, firstName(p.name))}
          </h1>
        </div>
      </header>
      {/* Why it matters is said to the planner; for anyone else its "you" would be wrong. */}
      {p.isPlanner ? <p className="text-lead mb-8 font-serif">{kind.why}</p> : null}
      <div className="card card-pad">
        <EntryForm
          planId={id}
          kindKey={kind.key}
          then={guided ? "next" : undefined}
          // She gave her full name to start the plan: never ask for it twice.
          start={
            kind.key === "me" && (p.isPlanner || p.settingUp) ? { legal_name: p.name } : undefined
          }
          cancelHref={
            guided
              ? `/plan/${id}/next?after=${kind.key}`
              : `/plan/${id}/s/${section.key}#k-${kind.key}`
          }
        />
      </div>
      <div className="mt-8">
        <KindNotes kind={kind} />
      </div>
    </Page>
  );
}
