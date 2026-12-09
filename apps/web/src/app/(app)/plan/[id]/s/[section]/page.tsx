import { kindsIn, SECTIONS, type SectionKey } from "@afterword/core";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BackLink } from "@/components/BackLink";
import { Page } from "@/components/Page";
import { Submit } from "@/components/Submit";
import { firstName } from "@/server/plan/access";
import { listItems, skippedKinds } from "@/server/plan/items";
import { pagePlan } from "@/server/plan/page";
import { restoreEntry, skipKind } from "../../actions";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ section: string }>;
}): Promise<Metadata> {
  const { section } = await params;
  return { title: SECTIONS.find((s) => s.key === section)?.title ?? "Chapter" };
}

/** A chapter: its kinds of entry, what's written in each, and what's still to ask. */
export default async function Chapter({
  params,
  searchParams,
}: {
  params: Promise<{ id: string; section: string }>;
  searchParams: Promise<{ removed?: string }>;
}) {
  const { id, section } = await params;
  const sp = await searchParams;
  const n = SECTIONS.findIndex((s) => s.key === section);
  if (n < 0) notFound();
  const sec = SECTIONS[n]!;
  const { p } = await pagePlan(id, `/plan/${id}/s/${section}`);
  const [items, skipped] = await Promise.all([
    listItems(p, { section, includeDrafts: true }),
    skippedKinds(p),
  ]);
  const canWrite = p.role !== "trusted" && p.state !== "death";
  const owner = firstName(p.name);
  const kinds = kindsIn(sec.key as SectionKey).filter(
    (k) => canWrite || items.some((i) => i.kind.key === k.key),
  );
  const prev = SECTIONS[n - 1];
  const next = SECTIONS[n + 1];

  return (
    <Page>
      <BackLink href={`/plan/${id}`}>Contents</BackLink>
      {sp.removed ? (
        <form
          action={restoreEntry}
          className="inset mb-10 flex flex-wrap items-center gap-x-4 gap-y-2 font-sans"
        >
          <input type="hidden" name="plan" value={id} />
          <input type="hidden" name="item" value={sp.removed} />
          <span className="text-[1.1875rem]">Removed. You can bring it back for 30 days.</span>
          <Submit kind="link" busy="Bringing it back…">
            Undo
          </Submit>
        </form>
      ) : null}
      <p className="running mb-1">Chapter {n + 1}</p>
      <h1 className="text-h1 mb-4">{sec.title}</h1>
      <hr className="chapter-rule mb-6" />
      <p className="text-lead mb-12 font-serif">
        {p.isPlanner
          ? sec.intro
          : sec.intro.replace(/\byour\b/g, `${owner}'s`).replace(/\byou\b/g, owner)}
      </p>

      {kinds.map((k) => {
        const mine = items.filter((i) => i.kind.key === k.key);
        const isSkipped = skipped.has(k.key) && mine.length === 0;
        return (
          <section
            key={k.key}
            id={`k-${k.key}`}
            aria-labelledby={`h-${k.key}`}
            className="mb-14 scroll-mt-8"
          >
            <h2 id={`h-${k.key}`} className="text-h2 mb-2">
              {k.plural}
            </h2>
            {mine.length ? (
              <ul className="mb-4 list-none border-t border-rule p-0">
                {mine.map((i) => (
                  <li key={i.id} className="border-b border-rule">
                    <Link
                      href={`/plan/${id}/e/${i.id}`}
                      className="flex min-h-[3.25rem] items-center justify-between gap-4 py-3 font-serif text-[1.25rem] text-ink"
                    >
                      <span>
                        {i.title}
                        {i.status === "draft" ? (
                          <span className="ml-2 font-sans text-[1.0625rem] font-semibold text-oxblood">
                            Needs checking
                          </span>
                        ) : null}
                      </span>
                      <span className="shrink-0 font-sans text-[1.0625rem] font-semibold text-press">
                        Open
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : isSkipped ? (
              <p className="mb-3 font-sans text-[1.125rem] text-ink-soft">
                {p.isPlanner ? "You said" : `${owner} said`} this doesn't apply.
              </p>
            ) : (
              <p className="mb-4 font-serif italic">{p.isPlanner ? k.prompt : k.why}</p>
            )}
            {canWrite ? (
              <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
                {mine.length === 0 || k.many ? (
                  <Link
                    href={`/plan/${id}/add/${k.key}`}
                    className="font-sans text-[1.125rem] font-semibold"
                  >
                    {mine.length
                      ? `Add another ${k.label.toLowerCase()}`
                      : `Add ${k.many ? "a" : "your"} ${k.label.toLowerCase().replace(/^my /, "")}`}
                  </Link>
                ) : null}
                {mine.length === 0 && k.essential ? (
                  <form action={skipKind}>
                    <input type="hidden" name="plan" value={id} />
                    <input type="hidden" name="kind" value={k.key} />
                    {isSkipped ? <input type="hidden" name="undo" value="1" /> : null}
                    <Submit kind="link" busy="Saving…">
                      {isSkipped ? "Actually, it does" : "This doesn't apply to me"}
                    </Submit>
                  </form>
                ) : null}
              </div>
            ) : null}
          </section>
        );
      })}

      <nav
        aria-label="Chapters"
        className="no-print mt-16 flex flex-wrap justify-between gap-4 border-t border-rule pt-6 font-sans text-[1.125rem] font-semibold"
      >
        {prev ? <Link href={`/plan/${id}/s/${prev.key}`}>← {prev.title}</Link> : <span />}
        {next ? (
          <Link href={`/plan/${id}/s/${next.key}`}>{next.title} →</Link>
        ) : (
          <Link href={`/plan/${id}`}>Back to contents</Link>
        )}
      </nav>
    </Page>
  );
}
