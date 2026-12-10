import { SECTIONS, type Sharing } from "@afterword/core";
import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { BackLink } from "@/components/BackLink";
import { Page } from "@/components/Page";
import { SharingForm } from "@/components/SharingForm";
import { ChapterIcon } from "@/components/ui";
import { listMembers } from "@/server/plan/circle";
import { listItems } from "@/server/plan/items";
import { pagePlan } from "@/server/plan/page";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Who sees this chapter" };

/**
 * Who sees every entry of a chapter at once (planner only). Starts from what the entries share
 * now, when they all agree; otherwise from the first entry's setting.
 */
export default async function ShareChapter({
  params,
}: {
  params: Promise<{ id: string; section: string }>;
}) {
  const { id, section } = await params;
  const sec = SECTIONS.find((s) => s.key === section);
  if (!sec) notFound();
  const { p } = await pagePlan(id, `/plan/${id}/s/${section}/share`);
  if (!p.isPlanner || p.state === "death") redirect(`/plan/${id}/s/${section}`);
  const [items, members] = await Promise.all([
    listItems(p, { section, includeDrafts: true }),
    listMembers(p),
  ]);
  if (!items.length) redirect(`/plan/${id}/s/${section}`);
  const same = items.every((i) => JSON.stringify(i.sharing) === JSON.stringify(items[0]!.sharing));
  const start: Sharing = items[0]!.sharing;
  const people = members.filter((m) => !m.isYou && m.status !== "waiting");
  return (
    <Page>
      <BackLink href={`/plan/${id}/s/${section}`}>{sec.title}</BackLink>
      <header className="mb-5 flex items-start gap-4">
        <ChapterIcon section={sec.key} large />
        <div>
          <p className="text-[1.0625rem] font-semibold text-ink-soft">{sec.title}</p>
          <h1 className="text-h1">Who sees this whole chapter?</h1>
        </div>
      </header>
      <p className="text-lead mb-8 font-serif">
        This sets who sees all {items.length === 1 ? "the one entry" : `${items.length} entries`} in{" "}
        {sec.title.toLowerCase()} at once.{" "}
        {same
          ? "They all share the same setting now."
          : "They don't all share the same setting now; this makes them the same."}{" "}
        You can still change any one of them afterwards, and entries you add later start from their
        usual setting.
      </p>
      <div className="card card-pad">
        <SharingForm
          planId={id}
          section={sec.key}
          sharing={start}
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
