import { AFTER_DONT, AFTER_PHASES, NOT_ADVICE } from "@afterword/core";
import { CircleCheck, ExternalLink, FileText } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { BackLink } from "@/components/BackLink";
import { Page } from "@/components/Page";
import { Problem } from "@/components/Problem";
import { Submit } from "@/components/Submit";
import { firstName } from "@/server/plan/access";
import { tasksNow } from "@/server/plan/after";
import { pagePlan } from "@/server/plan/page";
import { dateWords } from "@/server/plan/words";
import { markAfter } from "./actions";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "What to do now" };

/**
 * After a death: what the family does, in the order it comes, built from what the planner wrote
 * down. Anyone in the circle can take a task on and mark it done, and the others see it.
 */
export default async function After({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ problem?: string }>;
}) {
  const { id } = await params;
  const sp = await searchParams;
  const { p } = await pagePlan(id, `/plan/${id}/after`);
  if (p.state !== "death" || p.isPlanner) redirect(`/plan/${id}`);
  const owner = firstName(p.name);
  const tasks = await tasksNow(p);
  const done = tasks.filter((t) => t.doneBy).length;

  const act = (key: string, what: string, label: string, kind: "secondary" | "link" = "link") => (
    <form action={markAfter}>
      <input type="hidden" name="plan" value={id} />
      <input type="hidden" name="key" value={key} />
      <input type="hidden" name="what" value={what} />
      <Submit kind={kind} busy="Saving…">
        {label}
      </Submit>
    </form>
  );

  return (
    <Page>
      <BackLink href={`/plan/${id}`}>{owner}'s plan</BackLink>
      {sp.problem ? <Problem items={[{ message: sp.problem }]} /> : null}
      <h1 className="text-h1 mb-4">What to do now</h1>
      <p className="text-lead mb-4 font-serif">
        A list built from what {owner} wrote down, in the order the work usually comes. Take on what
        you can and mark it done: the others in {owner}'s circle see it. Most of it can wait a few
        days.
      </p>
      <p className="note mb-10">
        {done === 0
          ? "Nothing is marked done yet."
          : `${done} ${done === 1 ? "thing is" : "things are"} done.`}
      </p>

      {AFTER_PHASES.map((phase) => {
        const here = tasks.filter((t) => t.phase === phase.key);
        if (!here.length) return null;
        return (
          <section key={phase.key} aria-labelledby={`h-${phase.key}`} className="mb-10">
            <h2 id={`h-${phase.key}`} className="text-h2 mb-4">
              {phase.title}
            </h2>
            <ul className="list-none space-y-4 p-0">
              {here.map((t) => (
                <li
                  key={t.key}
                  id={`t-${t.key.replace(":", "-")}`}
                  className={`card card-pad scroll-mt-6 ${t.doneBy ? "opacity-80" : ""}`}
                >
                  <h3 className="text-h3 mb-2 flex items-start gap-3">
                    {t.doneBy ? (
                      <CircleCheck
                        aria-hidden="true"
                        className="mt-1 size-6 shrink-0 text-sage"
                        strokeWidth={2.25}
                      />
                    ) : null}
                    <span>{t.title}</span>
                  </h3>
                  <p className="mb-4">{t.detail}</p>
                  {t.entryId || t.link ? (
                    <p className="mb-4 flex flex-wrap gap-x-6 gap-y-2 font-sans text-[1.125rem]">
                      {t.entryId ? (
                        <Link
                          href={`/plan/${id}/e/${t.entryId}`}
                          className="flex items-center gap-2"
                        >
                          <FileText aria-hidden="true" className="size-5" />
                          What {owner} wrote
                        </Link>
                      ) : null}
                      {t.link ? (
                        <a
                          href={t.link.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center gap-2"
                        >
                          <ExternalLink aria-hidden="true" className="size-5" />
                          {t.link.label}
                          <span className="sr-only"> (opens another website)</span>
                        </a>
                      ) : null}
                    </p>
                  ) : null}
                  <div className="flex flex-wrap items-center gap-x-5 gap-y-3 border-t border-rule pt-4 font-sans">
                    {t.doneBy ? (
                      <>
                        <span className="text-ink-soft">
                          Done{t.doneBy === "you" ? " by you" : ` by ${t.doneBy}`}
                          {t.doneAt ? ` on ${dateWords(t.doneAt)}` : ""}.
                        </span>
                        {act(t.key, "undone", "Not done after all")}
                      </>
                    ) : (
                      <>
                        {act(t.key, "done", "It's done", "secondary")}
                        {t.claimedBy ? (
                          <>
                            <span className="text-ink-soft">
                              {t.mine ? "You said you'd do this." : `${t.claimedBy} is doing this.`}
                            </span>
                            {t.mine ? act(t.key, "unclaim", "Leave it for someone else") : null}
                          </>
                        ) : (
                          act(t.key, "claim", "I'll do this")
                        )}
                      </>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          </section>
        );
      })}

      <section aria-labelledby="h-dont" className="inset mb-8">
        <h2 id="h-dont" className="mb-3 font-serif text-[1.375rem] font-bold">
          What not to do
        </h2>
        <ul className="list-disc space-y-2 pl-6">
          {AFTER_DONT.map((d) => (
            <li key={d}>{d}</li>
          ))}
        </ul>
      </section>
      <p className="note">{NOT_ADVICE}</p>
    </Page>
  );
}
