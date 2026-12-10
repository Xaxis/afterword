import { LEGAL_HELP, NOT_ADVICE, pathwayOf } from "@afterword/core";
import { ChevronRight, CircleCheck } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Links } from "@/components/MakeItCount";
import { Page } from "@/components/Page";
import { ChapterIcon, ProgressBar } from "@/components/ui";
import { firstName } from "@/server/plan/access";
import { pagePlan } from "@/server/plan/page";
import { type EntrySteps, entrySteps } from "@/server/plan/steps";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Make it count" };

/**
 * Every entry that needs signing, filing or a company's own form, by kind, and how far each has
 * come: the whole of "Make it count" in one place, where the front page shows only the next few.
 */
export default async function CountPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { p } = await pagePlan(id, `/plan/${id}/count`);
  // Its steps are the planner's, to take while alive ("Ask the bank for its payable-on-death
  // form"). Once a plan is passed on they no longer apply, so the page isn't offered.
  if (p.state === "death") redirect(`/plan/${id}`);
  const steps = await entrySteps(p);
  const owner = firstName(p.name);
  const your = p.isPlanner ? "your" : `${owner}'s`;
  const finished = steps.filter((s) => !s.next).length;
  const kinds = new Map<string, EntrySteps[]>();
  for (const s of steps) kinds.set(s.kindKey, [...(kinds.get(s.kindKey) ?? []), s]);

  return (
    <Page wide>
      <header className="mb-8">
        <p className="running mb-1">{p.isPlanner ? "Your plan" : `${owner}'s plan`}</p>
        <h1 className="text-h1">Make it count</h1>
        <p className="text-lead mt-3 max-w-[40rem] font-serif">
          Some things only work once they're signed, witnessed or filed. A will is signed in front
          of witnesses; a bank account passes on through the bank's own form. Here are the steps for{" "}
          {p.isPlanner ? "each of your entries" : `each entry ${owner} has shared with you`}, and
          how far each has come.
        </p>
      </header>

      {steps.length ? (
        <div className="space-y-6">
          <section aria-labelledby="h-sofar" className="card card-pad">
            <h2 id="h-sofar" className="mb-3 font-serif text-[1.625rem] leading-tight">
              {finished === steps.length
                ? `Every step is done on all ${steps.length === 1 ? "" : `${steps.length} `}${steps.length === 1 ? "of them" : "entries"}.`
                : `${finished} of ${steps.length} ${steps.length === 1 ? "entry has" : "entries have"} every step done.`}
            </h2>
            <ProgressBar done={finished} of={steps.length} label="Entries with every step done" />
            <p className="note mt-3">
              Open an entry to see its steps, with {your} state's own rule where it matters, and
              mark each one done when it is.
            </p>
          </section>

          {[...kinds.entries()].map(([kindKey, entries]) => {
            const first = entries[0]!;
            // Said once for the kind when every unfinished entry of it waits on the same step.
            const nexts = new Set(entries.map((e) => e.next).filter(Boolean));
            const shared = entries.length > 1 && nexts.size === 1 ? [...nexts][0]! : null;
            return (
              <section
                key={kindKey}
                id={`k-${kindKey}`}
                aria-labelledby={`h-${kindKey}`}
                className="card card-pad scroll-mt-6"
              >
                <h2 id={`h-${kindKey}`} className="mb-1 flex items-center gap-3 text-h3">
                  <ChapterIcon section={first.section} />
                  {entries.length === 1 ? first.kind : first.plural}
                </h2>
                <p className="note mb-3">{pathwayOf(kindKey)?.makesItCount}</p>
                {shared ? (
                  <p className="mb-3 font-sans text-[1.125rem]">
                    <span className="font-semibold">
                      Next for{" "}
                      {nexts.size === 1 && entries.every((e) => e.next) ? "each" : "the rest"}:
                    </span>{" "}
                    {shared}
                  </p>
                ) : null}
                <ul className="rows list-none p-0">
                  {entries.map((e) => (
                    <li key={e.itemId}>
                      <Link href={`/plan/${id}/e/${e.itemId}#count`} className="row-link">
                        <span className="min-w-0 flex-1">
                          <span className="block font-semibold">{e.title}</span>
                          {e.next ? (
                            <>
                              <span className="block text-[1.0625rem] text-ink-soft">
                                {e.done} of {e.of} steps done
                                {shared ? "" : `. Next: ${e.next}`}
                              </span>
                              <span className="mt-2 block max-w-[22rem]">
                                <ProgressBar
                                  done={e.done}
                                  of={e.of}
                                  label={`Steps done for ${e.title}`}
                                  thin
                                />
                              </span>
                            </>
                          ) : (
                            <span className="flex items-center gap-1.5 text-[1.0625rem] text-ink-soft">
                              <CircleCheck
                                aria-hidden="true"
                                className="size-5 shrink-0 text-sage"
                                strokeWidth={2.25}
                              />
                              Every step done
                            </span>
                          )}
                        </span>
                        <ChevronRight aria-hidden="true" className="chev size-5" />
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            );
          })}
        </div>
      ) : (
        <section className="card card-pad">
          <p className="mb-4 font-sans text-[1.1875rem]">
            {p.isPlanner
              ? "None of your entries needs signing or filing yet. When you add a will, a home, a bank account, or a power of attorney (the paper that names someone to act for you), its steps show here."
              : `None of what ${owner} has shared with you needs signing or filing.`}
          </p>
          {p.isPlanner ? (
            <Link href={`/plan/${id}/s/papers`} className="button button-phone-block">
              Go to Legal papers
            </Link>
          ) : null}
        </section>
      )}

      <div className="inset mt-8">
        <p className="mb-2 text-[1.0625rem]">{NOT_ADVICE}</p>
        <Links links={LEGAL_HELP} />
      </div>
    </Page>
  );
}
