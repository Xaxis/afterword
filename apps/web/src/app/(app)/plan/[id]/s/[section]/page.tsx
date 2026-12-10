import { addWords, kindsIn, SECTIONS, type SectionKey } from "@afterword/core";
import { ArrowLeft, ArrowRight, ChevronRight, Plus, Undo2 } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BackLink } from "@/components/BackLink";
import { Page } from "@/components/Page";
import { Submit } from "@/components/Submit";
import { CHAPTER_ICONS, ChapterIcon, Pill } from "@/components/ui";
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
    <Page wide>
      <div className="grid items-start gap-10 lg:grid-cols-[16rem_minmax(0,1fr)]">
        <nav aria-label="Chapters" className="no-print sticky top-6 hidden lg:block">
          <p className="running mb-2 px-3">Contents</p>
          <ol className="list-none space-y-0.5 p-0">
            {SECTIONS.map((s, i) => {
              const here = s.key === sec.key;
              const Icon = CHAPTER_ICONS[s.key];
              return (
                <li key={s.key}>
                  <Link
                    href={`/plan/${id}/s/${s.key}`}
                    aria-current={here ? "page" : undefined}
                    className={`flex min-h-[3rem] items-center gap-3 rounded-[0.625rem] px-3 py-2 font-sans text-[1.0625rem] leading-snug no-underline ${
                      here ? "bg-press-wash font-bold text-press" : "text-ink hover:bg-paper-deep"
                    }`}
                  >
                    <Icon aria-hidden="true" className="size-5 shrink-0" strokeWidth={1.75} />
                    <span>
                      <span className="sr-only">Chapter {i + 1}: </span>
                      {s.title}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ol>
          <Link href={`/plan/${id}`} className="button-quiet mt-3">
            <ArrowLeft aria-hidden="true" className="size-5" strokeWidth={2.25} />
            All of the plan
          </Link>
        </nav>

        <div className="min-w-0 max-w-[50rem]">
          <div className="lg:hidden">
            <BackLink href={`/plan/${id}`}>Contents</BackLink>
          </div>
          {sp.removed ? (
            <form
              action={restoreEntry}
              className="inset mb-8 flex flex-wrap items-center gap-x-4 gap-y-2 font-sans"
            >
              <input type="hidden" name="plan" value={id} />
              <input type="hidden" name="item" value={sp.removed} />
              <span className="text-[1.1875rem]">Removed. You can bring it back for 30 days.</span>
              <Submit kind="link" busy="Bringing it back…">
                <Undo2 aria-hidden="true" className="size-5" />
                Undo
              </Submit>
            </form>
          ) : null}
          <header className="mb-8 flex items-start gap-4">
            <ChapterIcon section={sec.key} large />
            <div>
              <p className="font-sans text-[1.0625rem] font-semibold text-ink-soft">
                Chapter {n + 1}
              </p>
              <h1 className="text-h1">{sec.title}</h1>
            </div>
          </header>
          <p className="text-lead mb-10 font-serif">
            {p.isPlanner
              ? sec.intro
              : sec.intro.replace(/\byour\b/g, `${owner}'s`).replace(/\byou\b/g, owner)}
          </p>

          <div className="space-y-5">
            {kinds.map((k) => {
              const mine = items.filter((i) => i.kind.key === k.key);
              const isSkipped = skipped.has(k.key) && mine.length === 0;
              return (
                <section
                  key={k.key}
                  id={`k-${k.key}`}
                  aria-labelledby={`h-${k.key}`}
                  className="card card-pad scroll-mt-6"
                >
                  <div className="mb-2 flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
                    <h2 id={`h-${k.key}`} className="text-h3 font-serif">
                      {k.plural}
                    </h2>
                    {mine.length ? (
                      <Pill tone="done">
                        {k.many
                          ? `${mine.length} ${mine.length === 1 ? "entry" : "entries"}`
                          : "Done"}
                      </Pill>
                    ) : isSkipped ? (
                      <Pill>Doesn't apply</Pill>
                    ) : k.essential && p.isPlanner ? (
                      <Pill tone="started">Essential</Pill>
                    ) : null}
                  </div>
                  {mine.length ? (
                    <ul className="rows mb-4 list-none p-0">
                      {mine.map((i) => (
                        <li key={i.id}>
                          <Link href={`/plan/${id}/e/${i.id}`} className="row-link">
                            <span className="min-w-0 flex-1 font-serif text-[1.25rem]">
                              {i.title}
                            </span>
                            {i.status === "draft" ? <Pill tone="check">Needs checking</Pill> : null}
                            <ChevronRight aria-hidden="true" className="chev size-5" />
                          </Link>
                        </li>
                      ))}
                    </ul>
                  ) : isSkipped ? (
                    <p className="mb-3 font-sans text-[1.125rem] text-ink-soft">
                      {p.isPlanner ? "You said" : `${owner} said`} this doesn't apply.
                    </p>
                  ) : (
                    <p className="mb-5 font-serif italic text-ink-soft">
                      {p.isPlanner ? k.prompt : k.why}
                    </p>
                  )}
                  {canWrite ? (
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-3">
                      {mine.length === 0 || k.many ? (
                        <Link href={`/plan/${id}/add/${k.key}`} className="button button-secondary">
                          <Plus aria-hidden="true" className="size-5" strokeWidth={2.5} />
                          {addWords(k, mine.length > 0)}
                        </Link>
                      ) : null}
                      {mine.length === 0 && k.essential ? (
                        <form action={skipKind}>
                          <input type="hidden" name="plan" value={id} />
                          <input type="hidden" name="kind" value={k.key} />
                          {isSkipped ? <input type="hidden" name="undo" value="1" /> : null}
                          <Submit kind="quiet" busy="Saving…">
                            {isSkipped ? "Actually, it does" : "This doesn't apply to me"}
                          </Submit>
                        </form>
                      ) : null}
                    </div>
                  ) : null}
                </section>
              );
            })}
          </div>

          <nav
            aria-label="Next and previous chapters"
            className="no-print mt-10 grid gap-3 sm:grid-cols-2"
          >
            {prev ? (
              <Link href={`/plan/${id}/s/${prev.key}`} className="card card-link p-4">
                <span className="flex items-center gap-2 font-sans text-[1.0625rem] font-semibold text-ink-soft">
                  <ArrowLeft aria-hidden="true" className="size-4" strokeWidth={2.5} />
                  Previous chapter
                </span>
                <span className="font-serif text-[1.25rem]">{prev.title}</span>
              </Link>
            ) : (
              <span />
            )}
            {next ? (
              <Link href={`/plan/${id}/s/${next.key}`} className="card card-link p-4 sm:text-right">
                <span className="flex items-center gap-2 font-sans text-[1.0625rem] font-semibold text-ink-soft sm:justify-end">
                  Next chapter
                  <ArrowRight aria-hidden="true" className="size-4" strokeWidth={2.5} />
                </span>
                <span className="font-serif text-[1.25rem]">{next.title}</span>
              </Link>
            ) : (
              <Link href={`/plan/${id}`} className="card card-link p-4 sm:text-right">
                <span className="font-sans text-[1.0625rem] font-semibold text-ink-soft">
                  That's the last chapter
                </span>
                <span className="block font-serif text-[1.25rem]">Back to the contents</span>
              </Link>
            )}
          </nav>
        </div>
      </div>
    </Page>
  );
}
