import { essentials, progress, progressWords, SECTIONS, sections } from "@afterword/core";
import {
  ArrowRight,
  Bell,
  Camera,
  ChevronRight,
  Circle,
  CircleCheck,
  CircleHelp,
  CircleMinus,
  ClipboardCheck,
  Download,
  History,
  Printer,
  Scale,
  Send,
  Trash2,
  Undo2,
} from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Page } from "@/components/Page";
import { Problem } from "@/components/Problem";
import { Submit } from "@/components/Submit";
import { Avatar, ChapterIcon, Pill, ProgressBar } from "@/components/ui";
import { firstName, planTitle } from "@/server/plan/access";
import { listMembers } from "@/server/plan/circle";
import { countKinds, LOOK_AGAIN_DAYS, lastLooked, listItems, skipsOf } from "@/server/plan/items";
import { notesWaiting } from "@/server/plan/notes";
import { pagePlan } from "@/server/plan/page";
import { canConfirm, waitingReport } from "@/server/plan/release";
import { nextSteps } from "@/server/plan/steps";
import { dateWords, ROLE_NAME } from "@/server/plan/words";
import { takeBack } from "./release-actions";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Contents" };

/** The plan's front page: how far it has come, the next step, its chapters, and its circle. */
export default async function Contents({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ joined?: string; takenback?: string; problem?: string; rest?: string }>;
}) {
  const { id } = await params;
  const sp = await searchParams;
  const { p } = await pagePlan(id);
  const [counts, skips, members, waiting, toCheck, all, legal] = await Promise.all([
    countKinds(p),
    skipsOf(p),
    listMembers(p),
    p.isPlanner ? null : waitingReport(p),
    notesWaiting(p),
    listItems(p, { includeDrafts: true }),
    p.isPlanner && p.state !== "death" ? nextSteps(p) : Promise.resolve([]),
  ]);
  const drafts = all.filter((i) => i.status === "draft");
  // Entries nobody has changed or looked at in a year: worth a look again (NIA: review yearly).
  const lookAgainBefore = Date.now() - LOOK_AGAIN_DAYS * 86_400_000;
  const stale =
    p.isPlanner && p.state !== "death"
      ? all
          .filter((i) => i.status === "done" && lastLooked(i).getTime() < lookAgainBefore)
          .sort((a, b) => lastLooked(a).getTime() - lastLooked(b).getTime())
      : [];
  const tally = { counts, ...skips };
  const prog = progress(tally);
  const rows = sections(tally);
  const ess = essentials(tally);
  const owner = firstName(p.name);
  const canWrite = p.role !== "trusted" && p.state !== "death";
  const visibleRows =
    p.role === "trusted" || p.state === "death" ? rows.filter((r) => r.entries > 0) : rows;

  const notices = (
    <>
      {p.stopped ? (
        <p role="status" className="inset inset-ok mb-6 font-sans text-[1.1875rem]">
          {p.stopped === "report"
            ? "Someone told Afterword that you had died or could no longer manage. Because you're here, we've stopped it, and told your circle. Nothing was passed on."
            : "Welcome back. What was opened while you couldn't manage is private to you again, and we've told your circle."}
        </p>
      ) : null}
      {waiting ? (
        <div role="status" className="inset inset-press mb-6">
          <p className="mb-3 font-sans text-[1.1875rem]">
            {waiting.reporter.name === "you" ? "You" : waiting.reporter.name} told Afterword that{" "}
            {owner}{" "}
            {waiting.kind === "death" ? "has died" : "can no longer manage their own affairs"}.
          </p>
          <Link href={`/plan/${id}/report`} className="button button-secondary">
            {waiting.confirmer || waiting.reporter.name === "you"
              ? "See what happens next"
              : canConfirm(p)
                ? "Confirm it, or say it's a mistake"
                : "See it, or say it's a mistake"}
          </Link>
        </div>
      ) : null}
      {sp.joined && !p.isPlanner ? (
        <p role="status" className="inset inset-ok mb-6 font-sans text-[1.1875rem]">
          Welcome. You're in {owner}'s circle now, as a {ROLE_NAME[p.role].toLowerCase()}
          {p.member.executor ? " and executor" : ""}. Below is what {owner} has shared with you so
          far; it grows as they add to it.
        </p>
      ) : null}
      {sp.rest && p.isPlanner ? (
        <p role="status" className="inset inset-ok mb-6 font-sans text-[1.1875rem]">
          That's plenty for today. Everything you wrote is saved.
          {prog.next ? ` Next time, we'll pick up at ${prog.next.plural.toLowerCase()}.` : ""}
        </p>
      ) : null}
      {sp.takenback ? (
        <p role="status" className="inset inset-ok mb-6 font-sans text-[1.1875rem]">
          Your plan is yours again, private as it was, and we've told your circle.
        </p>
      ) : null}
      {sp.problem ? <Problem items={[{ message: sp.problem }]} /> : null}
      {p.state === "death" && p.isPlanner ? (
        <form action={takeBack} className="inset mb-6">
          <input type="hidden" name="plan" value={id} />
          <h2 className="text-h3 mb-2 font-serif">Afterword was told that you had died</h2>
          <p className="mb-4 font-sans text-[1.1875rem]">
            Your plan was passed to the people you chose
            {p.plan.released_at ? <> on {dateWords(p.plan.released_at)}</> : null}. If you're
            reading this, it was a mistake. You can take your plan back: it becomes private to you
            again, and we tell your circle.
          </p>
          <Submit busy="Taking it back…">It's me: take my plan back</Submit>
        </form>
      ) : null}
    </>
  );

  const lead =
    p.state === "death" && !p.isPlanner
      ? `${owner} wrote these down for the people close to them, and chose these for you. Take your time: nothing in it will change.`
      : p.state === "incapacity" && !p.isPlanner
        ? `${owner} chose to open these to you while they can't manage their own affairs. When ${owner} signs in again, they become private again.`
        : p.role === "helper"
          ? `This is what ${owner} has shared with you so far. Add what you know: ${owner} decides who sees it.`
          : !p.isPlanner
            ? `${owner} has shared these with everyone in the circle. The rest of the plan stays private for now.`
            : null;

  return (
    <Page wide>
      <header className="mb-8">
        <p className="running mb-1">
          {p.isPlanner ? "Your plan" : `${owner}'s plan, shared with you`}
        </p>
        <h1 className="text-h1">{planTitle(p.name)}</h1>
      </header>
      {notices}

      <div className="space-y-10">
        <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_21rem]">
          {p.isPlanner && p.state !== "death" ? (
            <section aria-labelledby="h-progress" className="card card-pad">
              <h2 id="h-progress" className="mb-1 font-serif text-[1.625rem] leading-tight">
                {progressWords(prog)}
              </h2>
              <p className="note mb-4">
                These are what families say they needed most. Do them in any order, a few at a time.
              </p>
              <ProgressBar done={prog.done} of={prog.of} label="Essentials in place" />
              {prog.next ? (
                <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-3">
                  <Link href={`/plan/${id}/next`} className="button button-phone-block">
                    {prog.done === 0
                      ? "Start with the first question"
                      : "Pick up where you left off"}
                    <ArrowRight aria-hidden="true" className="size-5" strokeWidth={2.5} />
                  </Link>
                  <p className="font-sans text-[1.125rem] text-ink-soft">
                    Next: {prog.next.plural.toLowerCase()}
                  </p>
                </div>
              ) : null}
            </section>
          ) : lead ? (
            <p className="text-lead font-serif">{lead}</p>
          ) : null}
          {canWrite ? (
            <section aria-labelledby="h-notes" className="card card-pad">
              <h2 id="h-notes" className="mb-2 flex items-center gap-3 text-h3">
                <span className="icon-chip" aria-hidden="true">
                  <Camera className="size-6" strokeWidth={1.75} />
                </span>
                Have notes already?
              </h2>
              <p className="note mb-4">
                Take a photo of them, or email them in. We read them and suggest entries for you to
                check.
              </p>
              <Link href={`/plan/${id}/notes`} className="button button-secondary button-block">
                Add notes
              </Link>
            </section>
          ) : null}
        </div>

        {canWrite && (drafts.length || toCheck) ? (
          <section aria-labelledby="h-check" className="card card-pad">
            <h2 id="h-check" className="mb-3 flex items-center gap-3 text-h3">
              <span className="icon-chip" aria-hidden="true">
                <ClipboardCheck className="size-6" strokeWidth={1.75} />
              </span>
              Waiting for you to check
            </h2>
            <ul className="rows list-none p-0">
              {toCheck ? (
                <li>
                  <Link href={`/plan/${id}/notes`} className="row-link">
                    <span className="flex-1">
                      {toCheck === 1 ? "A note" : `${toCheck} notes`} read from a photo or email
                    </span>
                    <ChevronRight aria-hidden="true" className="chev size-5" />
                  </Link>
                </li>
              ) : null}
              {drafts.slice(0, 8).map((d) => (
                <li key={d.id}>
                  <Link href={`/plan/${id}/e/${d.id}`} className="row-link">
                    <span className="min-w-0 flex-1">
                      {d.title}
                      {d.title === d.kind.label ? null : (
                        <span className="text-ink-soft">, {d.kind.label.toLowerCase()}</span>
                      )}
                    </span>
                    <Pill tone="check">Needs checking</Pill>
                    <ChevronRight aria-hidden="true" className="chev size-5" />
                  </Link>
                </li>
              ))}
            </ul>
            {drafts.length > 8 ? (
              <p className="note mt-2">And {drafts.length - 8} more, marked in their chapters.</p>
            ) : null}
          </section>
        ) : null}

        <section aria-labelledby="h-contents">
          <h2 id="h-contents" className="text-h2 mb-4">
            Contents
          </h2>
          {visibleRows.length ? (
            <ol className="grid list-none gap-3 p-0 sm:grid-cols-2 sm:gap-4 xl:grid-cols-3">
              {visibleRows.map((r) => {
                const n = SECTIONS.findIndex((s) => s.key === r.key) + 1;
                // In words, and only what's true for this reader: someone who sees part of the
                // plan gets a count of what they can see, never "not started" for what is private.
                const done = r.essentialsDone === r.essentialsOf && r.essentialsOf > 0;
                const status = !p.isPlanner
                  ? r.entries
                    ? `${r.entries} ${r.entries === 1 ? "entry" : "entries"}`
                    : ""
                  : done
                    ? "Done"
                    : r.entries > 0 || r.essentialsDone > 0
                      ? "Started"
                      : "";
                return (
                  <li key={r.key} className="h-full">
                    <Link
                      href={`/plan/${id}/s/${r.key}`}
                      className="card card-link flex h-full gap-4 p-4 sm:flex-col sm:p-5"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <ChapterIcon section={r.key} />
                        {status ? (
                          <span className="hidden sm:inline-flex">
                            <Pill
                              tone={!p.isPlanner ? "plain" : status === "Done" ? "done" : "started"}
                            >
                              {status}
                            </Pill>
                          </span>
                        ) : null}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-[1rem] font-semibold text-ink-soft">Chapter {n}</p>
                        <p className="text-[1.25rem] font-bold leading-snug tracking-[-0.005em]">
                          {r.title}
                        </p>
                        <p className="note mt-1 line-clamp-2 max-sm:hidden">
                          {p.isPlanner
                            ? r.intro
                            : r.intro.replace(/\byour\b/g, `${owner}'s`).replace(/\byou\b/g, owner)}
                        </p>
                        {p.isPlanner && r.essentialsOf > 0 ? (
                          <div className="mt-4 hidden sm:block">
                            <ProgressBar
                              done={r.essentialsDone}
                              of={r.essentialsOf}
                              label={`Essentials in ${r.title}`}
                              thin
                            />
                            <p className="mt-1.5 text-[1rem] text-ink-soft">
                              {r.essentialsDone} of {r.essentialsOf}{" "}
                              {r.essentialsOf === 1 ? "essential" : "essentials"}
                            </p>
                          </div>
                        ) : null}
                        {status ? (
                          <span className="mt-2 inline-flex sm:hidden">
                            <Pill
                              tone={!p.isPlanner ? "plain" : status === "Done" ? "done" : "started"}
                            >
                              {status}
                            </Pill>
                          </span>
                        ) : null}
                      </div>
                      <ChevronRight
                        aria-hidden="true"
                        className="size-6 shrink-0 self-center text-ink-soft sm:hidden"
                      />
                    </Link>
                  </li>
                );
              })}
            </ol>
          ) : (
            <p className="note">Nothing has been shared with you yet.</p>
          )}
        </section>

        {stale.length ? (
          <section aria-labelledby="h-again" className="card card-pad">
            <h2 id="h-again" className="mb-1 flex items-center gap-3 text-h2">
              <span className="icon-chip" aria-hidden="true">
                <History className="size-6" strokeWidth={1.75} />
              </span>
              Worth a look again
            </h2>
            <p className="note mb-4">
              Nobody has changed or looked at these for a year. Things change: open each one, and if
              it's still right, say so.
            </p>
            <ul className="rows list-none p-0">
              {stale.slice(0, 6).map((i) => (
                <li key={i.id}>
                  <Link href={`/plan/${id}/e/${i.id}`} className="row-link">
                    <span className="min-w-0 flex-1">
                      <span className="block font-semibold">
                        {i.title === i.kind.label ? i.kind.label : `${i.kind.label}: ${i.title}`}
                      </span>
                      <span className="block text-[1.0625rem] text-ink-soft">
                        Last looked at {dateWords(lastLooked(i))}
                      </span>
                    </span>
                    <ChevronRight aria-hidden="true" className="chev size-5" />
                  </Link>
                </li>
              ))}
            </ul>
            {stale.length > 6 ? (
              <p className="note mt-2">And {stale.length - 6} more, in their chapters.</p>
            ) : null}
          </section>
        ) : null}

        {legal.length ? (
          <section aria-labelledby="h-legal" className="card card-pad">
            <h2 id="h-legal" className="mb-1 flex items-center gap-3 text-h2">
              <span className="icon-chip" aria-hidden="true">
                <Scale className="size-6" strokeWidth={1.75} />
              </span>
              Make it count
            </h2>
            <p className="note mb-4">
              What turns these entries into something that counts outside Afterword: signing, filing
              or a company's own form. The next step for each, as you've told us.
            </p>
            <ul className="grid list-none gap-x-6 p-0 lg:grid-cols-2">
              {legal.slice(0, 10).map((l) => (
                <li
                  key={l.itemId}
                  className="border-b border-rule last:border-b-0 lg:[&:nth-last-child(2)]:border-b-0"
                >
                  <Link href={`/plan/${id}/e/${l.itemId}#count`} className="row-link">
                    <span className="min-w-0 flex-1">
                      <span className="block font-semibold">
                        {l.title === l.kind ? l.kind : `${l.kind}: ${l.title}`}
                      </span>
                      <span className="block text-[1.0625rem] text-ink-soft">Next: {l.step}</span>
                    </span>
                    <ChevronRight aria-hidden="true" className="chev size-5" />
                  </Link>
                </li>
              ))}
            </ul>
            {legal.length > 10 ? (
              <p className="note mt-2">And {legal.length - 10} more, on their own pages.</p>
            ) : null}
          </section>
        ) : null}

        {p.isPlanner ? (
          <div className="space-y-6">
            <section aria-labelledby="h-essentials" className="card card-pad">
              <h2 id="h-essentials" className="text-h2 mb-1">
                The essentials
              </h2>
              <p className="note mb-4">
                If someone only does a little, these are what families say they needed most.
              </p>
              <ul className="grid list-none gap-x-6 p-0 sm:grid-cols-2 xl:grid-cols-3">
                {ess.map((e) => (
                  <li key={e.kind.key}>
                    <Link
                      href={`/plan/${id}/s/${e.kind.section}#k-${e.kind.key}`}
                      className="row-link"
                    >
                      {e.state === "done" ? (
                        <CircleCheck
                          aria-hidden="true"
                          className="size-6 shrink-0 text-sage"
                          strokeWidth={2.25}
                        />
                      ) : e.state === "skipped" ? (
                        <CircleMinus
                          aria-hidden="true"
                          className="size-6 shrink-0 text-ink-soft"
                          strokeWidth={2}
                        />
                      ) : e.state === "unsure" ? (
                        <CircleHelp
                          aria-hidden="true"
                          className="size-6 shrink-0 text-amber"
                          strokeWidth={2}
                        />
                      ) : (
                        <Circle
                          aria-hidden="true"
                          className="size-6 shrink-0 text-line"
                          strokeWidth={2}
                        />
                      )}
                      <span className="min-w-0 flex-1">
                        {e.kind.plural}
                        {e.state === "done" ? (
                          <span className="sr-only">, done</span>
                        ) : e.state === "skipped" ? (
                          <span className="block text-[1.0625rem] text-ink-soft">
                            Doesn't apply
                          </span>
                        ) : e.state === "unsure" ? (
                          <span className="block text-[1.0625rem] text-ink-soft">
                            Not sure yet: to find out
                          </span>
                        ) : null}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
            <div className="grid items-start gap-6 md:grid-cols-2">
              <section aria-labelledby="h-circle" className="card card-pad">
                <h2 id="h-circle" className="mb-1 text-h3">
                  {p.isPlanner ? "Your circle" : `${owner}'s circle`}
                </h2>
                <p className="note mb-3">
                  The people who help now, and who receive what was chosen for them after a death.
                </p>
                <ul className="mb-4 list-none space-y-3 p-0">
                  {members.map((m) => (
                    <li key={m.id} className="flex items-center gap-3 font-sans">
                      <Avatar name={m.name} />
                      <span className="min-w-0 text-[1.125rem] leading-snug">
                        <span className="block font-semibold">
                          {m.name}
                          {m.isYou ? " (you)" : ""}
                        </span>
                        <span className="block text-[1.0625rem] text-ink-soft">
                          {ROLE_NAME[m.role]}
                          {m.executor ? " and executor" : ""}
                          {m.status === "invited"
                            ? ", invited"
                            : m.status === "waiting"
                              ? ", waiting for a yes"
                              : ""}
                        </span>
                      </span>
                    </li>
                  ))}
                </ul>
                <Link href={`/plan/${id}/circle`} className="button button-secondary button-block">
                  {p.isPlanner ? "Change your circle" : "See the circle"}
                </Link>
              </section>
              <section aria-labelledby="h-more" className="card card-pad">
                <h2 id="h-more" className="mb-2 text-h3">
                  More
                </h2>
                <ul className="rows list-none p-0">
                  <li>
                    <Link href={`/plan/${id}/print`} className="row-link">
                      <Printer aria-hidden="true" className="size-5 shrink-0 text-press" />
                      Print it, or save a PDF
                      <ChevronRight aria-hidden="true" className="chev size-5" />
                    </Link>
                  </li>
                  <li>
                    {/* A plain link: the browser saves the file, no page in between. */}
                    <a href={`/plan/${id}/download`} className="row-link">
                      <Download aria-hidden="true" className="size-5 shrink-0 text-press" />
                      {p.isPlanner ? "Download everything" : "Download what you can see"}
                    </a>
                  </li>
                  {p.isPlanner ? (
                    <li>
                      <Link href={`/plan/${id}/release`} className="row-link">
                        <Send aria-hidden="true" className="size-5 shrink-0 text-press" />
                        How your plan is passed on
                        <ChevronRight aria-hidden="true" className="chev size-5" />
                      </Link>
                    </li>
                  ) : null}
                  {canWrite ? (
                    <li>
                      <Link href={`/plan/${id}/removed`} className="row-link">
                        <Undo2 aria-hidden="true" className="size-5 shrink-0 text-press" />
                        Removed in the last 30 days
                        <ChevronRight aria-hidden="true" className="chev size-5" />
                      </Link>
                    </li>
                  ) : null}
                  {!p.isPlanner && p.state !== "death" && !waiting ? (
                    <li>
                      <Link href={`/plan/${id}/report`} className="row-link">
                        <Bell aria-hidden="true" className="size-5 shrink-0 text-press" />
                        Tell Afterword that {owner} has died or can no longer manage
                        <ChevronRight aria-hidden="true" className="chev size-5" />
                      </Link>
                    </li>
                  ) : null}
                  {p.isPlanner && p.state !== "death" ? (
                    <li>
                      <Link href={`/plan/${id}/delete`} className="row-link text-oxblood">
                        <Trash2 aria-hidden="true" className="size-5 shrink-0" />
                        Delete this plan
                        <ChevronRight aria-hidden="true" className="chev size-5" />
                      </Link>
                    </li>
                  ) : null}
                </ul>
                <p className="note mt-3 border-t border-rule pt-3">
                  Last changed on {dateWords(p.plan.updated_at)}.
                </p>
              </section>
            </div>
          </div>
        ) : (
          <div className="grid items-start gap-6 md:grid-cols-2">
            <section aria-labelledby="h-circle" className="card card-pad">
              <h2 id="h-circle" className="mb-1 text-h3">
                {p.isPlanner ? "Your circle" : `${owner}'s circle`}
              </h2>
              <p className="note mb-3">
                The people who help now, and who receive what was chosen for them after a death.
              </p>
              <ul className="mb-4 list-none space-y-3 p-0">
                {members.map((m) => (
                  <li key={m.id} className="flex items-center gap-3 font-sans">
                    <Avatar name={m.name} />
                    <span className="min-w-0 text-[1.125rem] leading-snug">
                      <span className="block font-semibold">
                        {m.name}
                        {m.isYou ? " (you)" : ""}
                      </span>
                      <span className="block text-[1.0625rem] text-ink-soft">
                        {ROLE_NAME[m.role]}
                        {m.executor ? " and executor" : ""}
                        {m.status === "invited"
                          ? ", invited"
                          : m.status === "waiting"
                            ? ", waiting for a yes"
                            : ""}
                      </span>
                    </span>
                  </li>
                ))}
              </ul>
              <Link href={`/plan/${id}/circle`} className="button button-secondary button-block">
                {p.isPlanner ? "Change your circle" : "See the circle"}
              </Link>
            </section>
            <section aria-labelledby="h-more" className="card card-pad">
              <h2 id="h-more" className="mb-2 text-h3">
                More
              </h2>
              <ul className="rows list-none p-0">
                <li>
                  <Link href={`/plan/${id}/print`} className="row-link">
                    <Printer aria-hidden="true" className="size-5 shrink-0 text-press" />
                    Print it, or save a PDF
                    <ChevronRight aria-hidden="true" className="chev size-5" />
                  </Link>
                </li>
                <li>
                  {/* A plain link: the browser saves the file, no page in between. */}
                  <a href={`/plan/${id}/download`} className="row-link">
                    <Download aria-hidden="true" className="size-5 shrink-0 text-press" />
                    {p.isPlanner ? "Download everything" : "Download what you can see"}
                  </a>
                </li>
                {p.isPlanner ? (
                  <li>
                    <Link href={`/plan/${id}/release`} className="row-link">
                      <Send aria-hidden="true" className="size-5 shrink-0 text-press" />
                      How your plan is passed on
                      <ChevronRight aria-hidden="true" className="chev size-5" />
                    </Link>
                  </li>
                ) : null}
                {canWrite ? (
                  <li>
                    <Link href={`/plan/${id}/removed`} className="row-link">
                      <Undo2 aria-hidden="true" className="size-5 shrink-0 text-press" />
                      Removed in the last 30 days
                      <ChevronRight aria-hidden="true" className="chev size-5" />
                    </Link>
                  </li>
                ) : null}
                {!p.isPlanner && p.state !== "death" && !waiting ? (
                  <li>
                    <Link href={`/plan/${id}/report`} className="row-link">
                      <Bell aria-hidden="true" className="size-5 shrink-0 text-press" />
                      Tell Afterword that {owner} has died or can no longer manage
                      <ChevronRight aria-hidden="true" className="chev size-5" />
                    </Link>
                  </li>
                ) : null}
                {p.isPlanner && p.state !== "death" ? (
                  <li>
                    <Link href={`/plan/${id}/delete`} className="row-link text-oxblood">
                      <Trash2 aria-hidden="true" className="size-5 shrink-0" />
                      Delete this plan
                      <ChevronRight aria-hidden="true" className="chev size-5" />
                    </Link>
                  </li>
                ) : null}
              </ul>
              <p className="note mt-3 border-t border-rule pt-3">
                Last changed on {dateWords(p.plan.updated_at)}.
              </p>
            </section>
          </div>
        )}
      </div>
    </Page>
  );
}
