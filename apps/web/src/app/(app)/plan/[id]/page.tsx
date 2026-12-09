import { essentials, progress, progressWords, SECTIONS, sections } from "@afterword/core";
import type { Metadata } from "next";
import Link from "next/link";
import { Page } from "@/components/Page";
import { Problem } from "@/components/Problem";
import { Submit } from "@/components/Submit";
import { firstName, planTitle } from "@/server/plan/access";
import { listMembers } from "@/server/plan/circle";
import { countKinds, listItems, skippedKinds } from "@/server/plan/items";
import { notesWaiting } from "@/server/plan/notes";
import { pagePlan } from "@/server/plan/page";
import { waitingReport } from "@/server/plan/release";
import { dateWords, ROLE_NAME } from "@/server/plan/words";
import { takeBack } from "./release-actions";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Contents" };

/** The plan's front page: a book's contents, with each chapter's state in words. */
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
  const [counts, skipped, members, waiting, toCheck, drafts] = await Promise.all([
    countKinds(p),
    skippedKinds(p),
    listMembers(p),
    p.isPlanner ? null : waitingReport(p),
    notesWaiting(p),
    listItems(p, { includeDrafts: true }).then((all) => all.filter((i) => i.status === "draft")),
  ]);
  const tally = { counts, skipped };
  const prog = progress(tally);
  const rows = sections(tally);
  const ess = essentials(tally);
  const owner = firstName(p.name);
  const canWrite = p.role !== "trusted" && p.state !== "death";
  const visibleRows =
    p.role === "trusted" || p.state === "death" ? rows.filter((r) => r.entries > 0) : rows;

  return (
    <Page>
      <p className="running mb-2">
        {p.isPlanner ? "Your plan" : `${owner}'s plan, shared with you`}
      </p>
      <h1 className="text-h1 mb-4">{planTitle(p.name)}</h1>
      {p.stopped ? (
        <p role="status" className="inset mb-10 font-sans text-[1.1875rem]">
          {p.stopped === "report"
            ? "Someone told Afterword that you had died or could no longer manage. Because you're here, we've stopped it, and told your circle. Nothing was passed on."
            : "Welcome back. What was opened while you couldn't manage is private to you again, and we've told your circle."}
        </p>
      ) : null}
      {waiting ? (
        <div role="status" className="inset mb-10">
          <p className="mb-3 font-sans text-[1.1875rem]">
            {waiting.reporter.name === "you" ? "You" : waiting.reporter.name} told Afterword that{" "}
            {owner}{" "}
            {waiting.kind === "death" ? "has died" : "can no longer manage their own affairs"}.
          </p>
          <Link href={`/plan/${id}/report`} className="font-sans font-semibold">
            {waiting.confirmer || waiting.reporter.name === "you"
              ? "See what happens next"
              : "Confirm it, or say it's a mistake"}
          </Link>
        </div>
      ) : null}
      {sp.joined && !p.isPlanner ? (
        <p role="status" className="inset mb-10 font-sans text-[1.1875rem]">
          Welcome. You're in {owner}'s circle now, as a {ROLE_NAME[p.role].toLowerCase()}
          {p.member.executor ? " and executor" : ""}. Below is what {owner} has shared with you so
          far; it grows as they add to it.
        </p>
      ) : null}
      {sp.rest && p.isPlanner ? (
        <p role="status" className="inset mb-10 font-sans text-[1.1875rem]">
          That's plenty for today. Everything you wrote is saved.
          {prog.next ? ` Next time, we'll pick up at ${prog.next.plural.toLowerCase()}.` : ""}
        </p>
      ) : null}
      {sp.takenback ? (
        <p role="status" className="inset mb-10 font-sans text-[1.1875rem]">
          Your plan is yours again, private as it was, and we've told your circle.
        </p>
      ) : null}
      {sp.problem ? <Problem items={[{ message: sp.problem }]} /> : null}
      {p.state === "death" && p.isPlanner ? (
        <form action={takeBack} className="inset mb-10">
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
      {p.state === "death" && !p.isPlanner ? (
        <p className="text-lead mb-8 font-serif">
          {owner} wrote these down for the people close to them, and chose these for you. Take your
          time: nothing in it will change.
        </p>
      ) : p.state === "incapacity" && !p.isPlanner ? (
        <p className="text-lead mb-8 font-serif">
          {owner} chose to open these to you while they can't manage their own affairs. When {owner}{" "}
          signs in again, they become private again.
        </p>
      ) : p.isPlanner ? (
        <p className="text-lead mb-8 font-serif">{progressWords(prog)}</p>
      ) : p.role === "helper" ? (
        <p className="text-lead mb-8 font-serif">
          This is what {owner} has shared with you so far. Add what you know: {owner} decides who
          sees it.
        </p>
      ) : (
        <p className="text-lead mb-8 font-serif">
          {owner} has shared these with everyone in the circle. The rest of the plan stays private
          for now.
        </p>
      )}

      {canWrite && p.isPlanner && prog.next ? (
        <div className="mb-12">
          <Link href={`/plan/${id}/next`} className="button">
            {prog.done === 0 ? "Start with the first question" : "Pick up where you left off"}
          </Link>
          <p className="note mt-3">Next: {prog.next.plural.toLowerCase()}.</p>
        </div>
      ) : null}

      {canWrite ? (
        <div className="mb-12">
          {drafts.length ? (
            <div className="inset mb-4 font-sans">
              <p className="text-[1.1875rem]">
                {drafts.length === 1
                  ? "One entry needs checking:"
                  : `${drafts.length} entries need checking:`}
              </p>
              <ul className="mt-2 list-none p-0">
                {drafts.slice(0, 8).map((d) => (
                  <li key={d.id} className="py-1 text-[1.125rem]">
                    <Link href={`/plan/${id}/e/${d.id}`}>{d.title}</Link>
                    {d.title === d.kind.label ? null : (
                      <span className="text-ink-soft">, {d.kind.label.toLowerCase()}</span>
                    )}
                  </li>
                ))}
              </ul>
              {drafts.length > 8 ? (
                <p className="mt-2 text-ink-soft">
                  And {drafts.length - 8} more, marked in their chapters.
                </p>
              ) : null}
            </div>
          ) : null}
          {toCheck ? (
            <p className="inset mb-4 font-sans text-[1.1875rem]">
              <Link href={`/plan/${id}/notes`}>
                {toCheck === 1 ? "A note is" : `${toCheck} notes are`} waiting for you to check
              </Link>
            </p>
          ) : null}
          <p className="taps font-sans text-[1.125rem] font-semibold">
            <Link href={`/plan/${id}/notes`}>
              Have notes already? Add them from a photo or an email
            </Link>
          </p>
        </div>
      ) : null}

      <h2 className="text-h2 mb-3">Contents</h2>
      <hr className="chapter-rule mb-2" />
      <ol className="mb-12 list-none p-0">
        {visibleRows.map((r) => {
          const n = SECTIONS.findIndex((s) => s.key === r.key) + 1;
          // In words, and only what's true for this reader: someone who sees part of the plan gets
          // a count of what they can see, never "not started" for what is only private.
          const status = !p.isPlanner
            ? r.entries
              ? `${r.entries} ${r.entries === 1 ? "entry" : "entries"}`
              : ""
            : r.essentialsDone === r.essentialsOf && r.essentialsOf > 0
              ? "Done"
              : r.entries > 0 || r.essentialsDone > 0
                ? "Started"
                : "";
          return (
            <li key={r.key} className="border-b border-rule">
              <Link
                href={`/plan/${id}/s/${r.key}`}
                className="flex min-h-[3.5rem] items-baseline gap-3 py-3 text-ink no-underline hover:underline"
              >
                <span className="w-7 shrink-0 font-serif text-ink-soft">{n}</span>
                <span className="min-w-0 flex-1 font-serif text-[1.3125rem] sm:flex-none">
                  {r.title}
                  {/* On a phone the status goes under the title, so a long title can wrap. */}
                  {status ? (
                    <span className="block font-sans text-[1.0625rem] font-semibold text-ink-soft sm:hidden">
                      {status}
                    </span>
                  ) : null}
                </span>
                {status ? (
                  <>
                    <span className="leader hidden sm:block" aria-hidden="true" />
                    <span className="hidden shrink-0 font-sans text-[1.0625rem] font-semibold text-ink-soft sm:inline">
                      {status}
                    </span>
                  </>
                ) : null}
              </Link>
            </li>
          );
        })}
      </ol>

      {p.isPlanner ? (
        <section aria-labelledby="essentials" className="mb-12">
          <h2 id="essentials" className="text-h2 mb-2">
            The essentials
          </h2>
          <p className="note mb-4">
            If someone only does a little, these are what families say they needed most.
          </p>
          <ul className="taps list-none columns-1 gap-8 p-0 sm:columns-2">
            {ess.map((e) => (
              <li key={e.kind.key} className="mb-2 break-inside-avoid font-sans text-[1.125rem]">
                <Link href={`/plan/${id}/s/${e.kind.section}#k-${e.kind.key}`} className="text-ink">
                  {e.kind.plural}
                </Link>
                <span className="text-ink-soft">
                  {e.state === "done" ? ", done" : e.state === "skipped" ? ", doesn't apply" : ""}
                </span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section aria-labelledby="circle" className="mb-12">
        <h2 id="circle" className="text-h2 mb-2">
          {p.isPlanner ? "Your circle" : `${owner}'s circle`}
        </h2>
        <p className="note mb-4">
          The people who help now, and who receive what was chosen for them after a death.
        </p>
        <ul className="mb-4 list-none p-0">
          {members.map((m) => (
            <li key={m.id} className="font-sans text-[1.125rem]">
              {m.name}
              {m.isYou ? " (you)" : ""}
              <span className="text-ink-soft">
                , {ROLE_NAME[m.role].toLowerCase()}
                {m.executor ? " and executor" : ""}
                {m.status === "invited"
                  ? ", invited"
                  : m.status === "waiting"
                    ? ", waiting for a yes"
                    : ""}
              </span>
            </li>
          ))}
        </ul>
        <Link href={`/plan/${id}/circle`} className="tap font-sans text-[1.125rem] font-semibold">
          {p.isPlanner ? "See or change your circle" : "See the circle"}
        </Link>
      </section>

      <section aria-labelledby="more" className="mb-8">
        <h2 id="more" className="text-h2 mb-3">
          Also
        </h2>
        <ul className="taps list-none space-y-1 p-0 font-sans text-[1.125rem] font-semibold">
          <li>
            <Link href={`/plan/${id}/print`}>Print the plan, or save it as a PDF</Link>
          </li>
          <li>
            {/* A plain link: the browser saves the file, no page in between. */}
            <a href={`/plan/${id}/download`}>
              {p.isPlanner
                ? "Download everything: the plan and its papers, in one file"
                : "Download what you can see, in one file"}
            </a>
          </li>
          {canWrite ? (
            <li>
              <Link href={`/plan/${id}/removed`}>Things removed in the last 30 days</Link>
            </li>
          ) : null}
          {p.isPlanner ? (
            <li>
              <Link href={`/plan/${id}/release`}>When and how your plan is passed on</Link>
            </li>
          ) : null}
          {p.isPlanner && p.state !== "death" ? (
            <li>
              <Link href={`/plan/${id}/delete`} className="text-oxblood">
                Delete this plan
              </Link>
            </li>
          ) : null}
          {!p.isPlanner && p.state !== "death" && !waiting ? (
            <li>
              <Link href={`/plan/${id}/report`}>
                Tell Afterword that {owner} has died or can no longer manage
              </Link>
            </li>
          ) : null}
        </ul>
      </section>

      <p className="note">Last changed on {dateWords(p.plan.updated_at)}.</p>
    </Page>
  );
}
