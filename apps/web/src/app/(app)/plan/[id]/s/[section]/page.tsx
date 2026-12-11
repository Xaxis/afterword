import {
  addWords,
  answersFor,
  forOthers,
  kindsIn,
  SECTIONS,
  SETTLING_SECTIONS,
  type SectionKey,
  sectionIntro,
} from "@afterword/core";
import { ArrowLeft, ArrowRight, ChevronRight, Eye, Plus, ShieldCheck, Undo2 } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BackLink } from "@/components/BackLink";
import { Page } from "@/components/Page";
import { Submit } from "@/components/Submit";
import { ChapterIcon, Pill } from "@/components/ui";
import { firstName } from "@/server/plan/access";
import { countKinds, listItems, skipsOf } from "@/server/plan/items";
import { pagePlan } from "@/server/plan/page";
import { dateWords } from "@/server/plan/words";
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
  searchParams: Promise<{ removed?: string; shared?: string }>;
}) {
  const { id, section } = await params;
  const sp = await searchParams;
  const n = SECTIONS.findIndex((s) => s.key === section);
  if (n < 0) notFound();
  const sec = SECTIONS[n]!;
  const { p } = await pagePlan(id, `/plan/${id}/s/${section}`);
  const [items, { skipped, unsure }, counts] = await Promise.all([
    listItems(p, { section, includeDrafts: true }),
    skipsOf(p),
    countKinds(p),
  ]);
  const canWrite = p.role !== "trusted" && p.state !== "death";
  // Someone who only reads moves between the chapters that have something for them, as the
  // contents page lists them; the rest would open empty.
  const shown = SECTIONS.filter(
    (s) => canWrite || s.key === sec.key || kindsIn(s.key).some((k) => (counts[k.key] ?? 0) > 0),
  );
  const owner = firstName(p.name);
  const kinds = kindsIn(sec.key as SectionKey).filter(
    (k) => canWrite || items.some((i) => i.kind.key === k.key),
  );
  const at = shown.findIndex((s) => s.key === sec.key);
  const prev = shown[at - 1];
  const next = shown[at + 1];

  const mineOf = (key: string) => items.filter((i) => i.kind.key === key);
  // Names said to whoever reads: "People who depend on me" to the planner, "on June" to others.
  const named = (t: string) => (p.isPlanner ? t : forOthers(t, owner));
  const isSkipped = (key: string) => skipped.has(key) && mineOf(key).length === 0;
  const isUnsure = (key: string) => unsure.has(key) && mineOf(key).length === 0;
  // Three groups, so what's done, what matters next and what's optional read apart.
  const written = kinds.filter((k) => mineOf(k.key).length > 0 || isSkipped(k.key));
  const toAnswer = canWrite ? kinds.filter((k) => k.essential && !written.includes(k)) : [];
  const more = canWrite ? kinds.filter((k) => !k.essential && !written.includes(k)) : [];

  /** One kind in full: its entries, or its question, and what can be done. */
  const full = (k: (typeof kinds)[number]) => {
    const mine = mineOf(k.key);
    const skippedHere = isSkipped(k.key);
    const unsureHere = isUnsure(k.key);
    return (
      <section
        key={k.key}
        id={`k-${k.key}`}
        aria-labelledby={`h-${k.key}`}
        className="card card-pad scroll-mt-6"
      >
        <div className="mb-2 flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
          <h3 id={`h-${k.key}`} className="text-h3">
            {named(k.plural)}
          </h3>
          {!canWrite ? null : mine.length ? (
            <Pill tone="done">
              {k.many ? `${mine.length} ${mine.length === 1 ? "entry" : "entries"}` : "Done"}
            </Pill>
          ) : skippedHere ? (
            <Pill>Doesn't apply</Pill>
          ) : unsureHere ? (
            <Pill tone="check">Not sure yet</Pill>
          ) : null}
        </div>
        {mine.length ? (
          <ul className="rows mb-4 list-none p-0">
            {mine.map((i) => (
              <li key={i.id}>
                <Link href={`/plan/${id}/e/${i.id}`} className="row-link">
                  <span className="min-w-0 flex-1 text-[1.125rem] font-medium">{i.title}</span>
                  {i.status === "draft" ? <Pill tone="check">Needs checking</Pill> : null}
                  <ChevronRight aria-hidden="true" className="chev size-5" />
                </Link>
              </li>
            ))}
          </ul>
        ) : skippedHere ? (
          <p className="mb-3 text-ink-soft">
            {p.isPlanner ? "You said" : p.settingUp ? "It was marked as" : `${owner} said`}
            {p.settingUp && !p.isPlanner ? " not applying." : " this doesn't apply."}
          </p>
        ) : unsureHere ? (
          <p className="mb-5 text-ink-soft">
            {p.isPlanner ? "You weren't" : `${owner} wasn't`} sure about this yet. When{" "}
            {p.isPlanner ? "you find" : "it's found"} out, add it
            {answersFor(k).includes("doesnt_apply") ? ", or say it doesn't apply." : "."}
          </p>
        ) : p.isPlanner || p.settingUp ? (
          <p className="mb-5 text-ink-soft">{k.prompt}</p>
        ) : null}
        {canWrite ? (
          <div className="flex flex-wrap items-center gap-x-3 gap-y-3">
            {mine.length === 0 || k.many ? (
              <Link
                href={`/plan/${id}/add/${k.key}`}
                // On a phone each one spans the card, so a long one that wraps keeps its plus beside it.
                className="button button-secondary max-sm:w-full max-sm:justify-start max-sm:text-left"
              >
                <Plus aria-hidden="true" className="size-5 shrink-0" strokeWidth={2.5} />
                {named(addWords(k, mine.length > 0))}
              </Link>
            ) : null}
            {mine.length === 0 &&
            k.essential &&
            (skippedHere || answersFor(k).includes("doesnt_apply")) ? (
              <form action={skipKind}>
                <input type="hidden" name="plan" value={id} />
                <input type="hidden" name="kind" value={k.key} />
                {skippedHere ? <input type="hidden" name="undo" value="1" /> : null}
                <Submit kind="quiet" busy="Saving…">
                  {skippedHere
                    ? "Actually, it does"
                    : p.isPlanner
                      ? "This doesn't apply to me"
                      : `This doesn't apply to ${owner}`}
                </Submit>
              </form>
            ) : null}
            {mine.length === 0 &&
            k.essential &&
            !skippedHere &&
            !unsureHere &&
            answersFor(k).includes("not_sure") ? (
              <form action={skipKind}>
                <input type="hidden" name="plan" value={id} />
                <input type="hidden" name="kind" value={k.key} />
                <input type="hidden" name="answer" value="not_sure" />
                <Submit kind="quiet" busy="Saving…">
                  {p.isPlanner ? "I'm not sure" : "Not sure yet"}
                </Submit>
              </form>
            ) : null}
          </div>
        ) : null}
      </section>
    );
  };

  return (
    <Page wide>
      <div className="mx-auto min-w-0 max-w-[52rem]">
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
          {sectionIntro(sec, p.isPlanner ? undefined : owner)}
        </p>

        {p.state === "death" && !p.isPlanner ? (
          <p className="note -mt-6 mb-8">These are what {owner} chose to show you.</p>
        ) : null}
        {sec.key === "money" && p.role !== "trusted" && p.state !== "death" ? (
          // The scariest thing to type into a website, so say what it never asks for first.
          <p className="inset mb-8 flex items-start gap-3 font-sans text-[1.125rem]">
            <ShieldCheck aria-hidden="true" className="mt-0.5 size-6 shrink-0 text-sage" />
            <span>
              Here you write which bank or company it is, and at most the last four digits. Never a
              full account number, a PIN or a password.
            </span>
          </p>
        ) : null}
        {p.settlingUntil && SETTLING_SECTIONS.includes(sec.key) ? (
          <p role="status" className="inset mb-8 font-sans text-[1.125rem]">
            For your first week as a helper, what {owner} has shared here stays hidden. You'll see
            it from {dateWords(p.settlingUntil)}. Anything you add yourself, you can see now.
          </p>
        ) : null}
        {sp.shared ? (
          <p role="status" className="inset mb-8 font-sans text-[1.125rem]">
            Saved. Who sees{" "}
            {sp.shared === "1" ? "the one entry" : `all ${Number(sp.shared) || 0} entries`} in this
            chapter is changed.
          </p>
        ) : null}
        {written.length ? (
          <section aria-labelledby="h-written" className="mb-10">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
              <h2 id="h-written" className="text-h2">
                Written down
              </h2>
              {p.isPlanner && p.state !== "death" && items.length ? (
                <Link href={`/plan/${id}/s/${sec.key}/share`} className="button-quiet -mr-4">
                  <Eye aria-hidden="true" className="size-5" />
                  Who sees this chapter
                </Link>
              ) : null}
            </div>
            <div className="space-y-4">{written.map((k) => full(k))}</div>
          </section>
        ) : null}

        {toAnswer.length ? (
          <section aria-labelledby="h-answer" className="mb-10">
            <h2 id="h-answer" className="text-h2 mb-1">
              {written.length ? "Still to answer" : "Where to start"}
            </h2>
            <p className="note mb-4">
              {p.isPlanner || p.settingUp
                ? "These are among the essentials: what families say they needed most."
                : p.settlingUntil && SETTLING_SECTIONS.includes(sec.key)
                  ? `${owner} may have written some of these already. You'll see what ${owner} has shared from ${dateWords(p.settlingUntil)}.`
                  : `These are among the essentials, and nothing of them is shared with you yet. ${owner} may have written some: add what you know, and ${owner} decides who sees it.`}
            </p>
            <div className="space-y-4">{toAnswer.map((k) => full(k))}</div>
          </section>
        ) : null}

        {more.length ? (
          <section aria-labelledby="h-more" className="mb-4">
            <h2 id="h-more" className="text-h2 mb-1">
              You could also add
            </h2>
            <p className="note mb-4">Only if they apply. Leave the rest.</p>
            <ul className="grid list-none gap-3 p-0 md:grid-cols-2">
              {more.map((k) => (
                <li
                  key={k.key}
                  id={`k-${k.key}`}
                  className="card flex scroll-mt-6 flex-col justify-between gap-3 p-5"
                >
                  <div>
                    <h3 className="text-[1.125rem]">{named(k.plural)}</h3>
                    {p.isPlanner || p.settingUp ? <p className="note mt-1">{k.prompt}</p> : null}
                  </div>
                  <p className="-ml-1">
                    <Link href={`/plan/${id}/add/${k.key}`} className="link-button">
                      <Plus aria-hidden="true" className="size-5" strokeWidth={2.5} />
                      {named(addWords(k))}
                    </Link>
                  </p>
                </li>
              ))}
            </ul>
          </section>
        ) : null}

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
    </Page>
  );
}
