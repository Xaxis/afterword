import { LEGAL_HELP, NOT_ADVICE, type Pathway, pathwayProgress } from "@afterword/core";
import { Circle, CircleCheck, CircleMinus, ExternalLink, Landmark, Scale } from "lucide-react";
import { markStep } from "@/app/(app)/plan/[id]/e/[item]/step-actions";
import { dateWords } from "@/server/plan/words";
import { Submit } from "./Submit";

function Links({ links }: { links: readonly { label: string; url: string }[] }) {
  return (
    <ul className="mt-2 list-none space-y-1.5 p-0">
      {links.map((l) => (
        <li key={l.url}>
          <a
            href={l.url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-start gap-1.5 font-semibold"
          >
            <span>
              {l.label}
              <span className="sr-only"> (opens another website)</span>
            </span>
            <ExternalLink aria-hidden="true" className="mt-1 size-4 shrink-0" />
          </a>
        </li>
      ))}
    </ul>
  );
}

/**
 * What makes an entry count outside Afterword, step by step, with the person's own report of
 * where they are (docs/research/08-legal-pathways.md). General information, the same for everyone;
 * never a judgement about this person's document.
 */
export function MakeItCount({
  planId,
  itemId,
  pathway,
  stored,
  canMark,
  owner,
}: {
  planId: string;
  itemId: string;
  pathway: Pathway;
  stored: Record<string, string>;
  canMark: boolean;
  /** The planner's first name when someone else is reading; otherwise it speaks to the planner. */
  owner?: string;
}) {
  const steps = pathwayProgress(pathway, stored);
  const who = owner ?? "You";
  return (
    <section id="count" aria-labelledby="h-count" className="card card-pad scroll-mt-6">
      <h2 id="h-count" className="mb-2 flex items-center gap-3 text-h3">
        <span className="icon-chip" aria-hidden="true">
          <Scale className="size-6" strokeWidth={1.75} />
        </span>
        Make it count
      </h2>
      <p className="mb-1 text-[1.1875rem]">{pathway.makesItCount}</p>
      <p className="note mb-4">Who does it: {pathway.who}</p>

      <ol className="rows list-none p-0">
        {steps.map(({ step, state }) => (
          <li key={step.key} id={`step-${step.key}`} className="flex scroll-mt-6 gap-3 py-4">
            {state.status === "done" ? (
              <CircleCheck
                aria-hidden="true"
                className="mt-0.5 size-6 shrink-0 text-sage"
                strokeWidth={2.25}
              />
            ) : state.status === "not_needed" ? (
              <CircleMinus
                aria-hidden="true"
                className="mt-0.5 size-6 shrink-0 text-ink-soft"
                strokeWidth={2}
              />
            ) : (
              <Circle
                aria-hidden="true"
                className="mt-0.5 size-6 shrink-0 text-line"
                strokeWidth={2}
              />
            )}
            <div className="min-w-0 flex-1">
              <p className="font-semibold leading-snug">{step.label}</p>
              {step.detail ? <p className="note mt-1">{step.detail}</p> : null}
              {step.byState ? (
                <p className="note mt-1 flex items-start gap-1.5">
                  <Landmark aria-hidden="true" className="mt-1 size-4 shrink-0" />
                  This differs from state to state: follow your state's own form, or ask a lawyer.
                </p>
              ) : null}
              {step.links?.length ? <Links links={step.links} /> : null}
              {state.status === "done" ? (
                <p className="mt-2 text-[1.0625rem] font-semibold text-sage">
                  {who} marked this done on {dateWords(state.on)}.
                </p>
              ) : state.status === "not_needed" ? (
                <p className="mt-2 text-[1.0625rem] text-ink-soft">{who} marked this not needed.</p>
              ) : null}
              {canMark ? (
                <form action={markStep} className="no-print mt-2 -ml-3 flex flex-wrap gap-1">
                  <input type="hidden" name="plan" value={planId} />
                  <input type="hidden" name="item" value={itemId} />
                  <input type="hidden" name="step" value={step.key} />
                  {state.status === "not_started" ? (
                    <>
                      <Submit kind="quiet" name="to" value="done" busy="Saving…">
                        <CircleCheck aria-hidden="true" className="size-5" />
                        Done<span className="sr-only">: {step.label}</span>
                      </Submit>
                      {step.optional ? (
                        <Submit kind="quiet" name="to" value="not_needed" busy="Saving…">
                          Not needed<span className="sr-only">: {step.label}</span>
                        </Submit>
                      ) : null}
                    </>
                  ) : (
                    <Submit kind="quiet" name="to" value="undo" busy="Saving…">
                      Not done after all<span className="sr-only">: {step.label}</span>
                    </Submit>
                  )}
                </form>
              ) : null}
            </div>
          </li>
        ))}
      </ol>

      {pathway.notes?.map((n) => (
        <p key={n} className="note mt-3">
          {n}
        </p>
      ))}

      <div className="inset mt-5">
        <p className="mb-2 text-[1.0625rem]">{NOT_ADVICE}</p>
        <Links links={LEGAL_HELP} />
      </div>
    </section>
  );
}
