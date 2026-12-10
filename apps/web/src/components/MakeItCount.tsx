import {
  LEGAL_HELP,
  NOT_ADVICE,
  type Pathway,
  pathwayProgress,
  type RuleTopic,
  ruleFor,
  STATES,
  type StateCode,
  stateName,
} from "@afterword/core";
import {
  Circle,
  CircleCheck,
  CircleMinus,
  ExternalLink,
  Landmark,
  MapPin,
  Scale,
} from "lucide-react";
import { saveHomeState } from "@/app/(app)/plan/[id]/actions";
import { markStep } from "@/app/(app)/plan/[id]/e/[item]/step-actions";
import { dateWords } from "@/server/plan/words";
import { Submit } from "./Submit";

export function Links({ links }: { links: readonly { label: string; url: string }[] }) {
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

/** The planner says which state they live in, so steps that differ by state can say its rule. */
function StateForm({
  planId,
  back,
  state,
  label,
}: {
  planId: string;
  back: string;
  state: StateCode | null;
  label: string;
}) {
  return (
    <form action={saveHomeState} className="flex flex-wrap items-end gap-3">
      <input type="hidden" name="plan" value={planId} />
      <input type="hidden" name="back" value={back} />
      <div className="min-w-0 flex-1 basis-60">
        <label htmlFor="home-state" className="label">
          {label}
        </label>
        <select id="home-state" name="state" defaultValue={state ?? ""} className="input">
          <option value="">Choose a state</option>
          {STATES.map(([code, name]) => (
            <option key={code} value={code}>
              {name}
            </option>
          ))}
        </select>
      </div>
      <Submit kind="secondary" busy="Saving…">
        Save
      </Submit>
    </form>
  );
}

/** One state's rule for a step, with where it comes from; or plainly, that it isn't confirmed. */
function StateRule({ state, topic, today }: { state: StateCode; topic: RuleTopic; today: string }) {
  const rule = ruleFor(state, topic, today);
  const name = stateName(state);
  if (!rule.known) {
    return (
      <div className="inset mt-2">
        <p className="flex items-start gap-1.5 text-[1.0625rem]">
          <Landmark aria-hidden="true" className="mt-1 size-4 shrink-0" />
          <span>
            We haven't confirmed {name}'s rule for this yet. Follow the signing page of your state's
            official form, or ask a lawyer.
          </span>
        </p>
      </div>
    );
  }
  return (
    <div className="inset inset-press mt-2">
      <p className="mb-1 text-[1rem] font-semibold text-ink-soft">The rule in {name}</p>
      <p className="text-[1.0625rem]">{rule.says}</p>
      {rule.links?.length ? <Links links={rule.links} /> : null}
      <p className="note mt-2">
        Source:{" "}
        <a href={rule.source.url} target="_blank" rel="noopener noreferrer">
          {rule.source.label}
          <span className="sr-only"> (opens another website)</span>
        </a>
        {rule.source.copy ? ", read on a copy of the law" : ""}, as of {dateWords(rule.readOn)}.
      </p>
    </div>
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
  state: home,
  canSetState,
  today,
}: {
  planId: string;
  itemId: string;
  pathway: Pathway;
  stored: Record<string, string>;
  canMark: boolean;
  /** The planner's first name when someone else is reading; otherwise it speaks to the planner. */
  owner?: string;
  /** The plan's state, when the planner has said it. */
  state: StateCode | null;
  /** Only the planner says which state, and not after a death. */
  canSetState: boolean;
  /** YYYY-MM-DD: a state rule can change on a date. */
  today: string;
}) {
  const steps = pathwayProgress(pathway, stored);
  const who = owner ?? "You";
  const back = `/plan/${planId}/e/${itemId}#count`;
  const differs = pathway.steps.some((s) => s.stateRule);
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

      {differs && !home ? (
        <div className="inset mb-2">
          {canSetState ? (
            <>
              <p className="mb-3 flex items-start gap-2 text-[1.0625rem]">
                <MapPin aria-hidden="true" className="mt-1 size-5 shrink-0" />
                Some of these steps differ from state to state. Say which state you live in to see
                its rules.
              </p>
              <StateForm
                planId={planId}
                back={back}
                state={null}
                label="Which state do you live in?"
              />
            </>
          ) : (
            <p className="flex items-start gap-2 text-[1.0625rem]">
              <MapPin aria-hidden="true" className="mt-1 size-5 shrink-0" />
              Some of these steps differ from state to state. {owner ?? "The planner"} hasn't said
              which state yet.
            </p>
          )}
        </div>
      ) : null}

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
              {step.stateRule && home ? (
                <StateRule state={home} topic={step.stateRule} today={today} />
              ) : step.byState ? (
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

      {differs && home && canSetState ? (
        <details className="mt-3">
          <summary className="cursor-pointer font-semibold">
            Showing the rules for {stateName(home)}. Live somewhere else?
          </summary>
          <div className="mt-3">
            <StateForm
              planId={planId}
              back={back}
              state={home}
              label="Which state do you live in?"
            />
          </div>
        </details>
      ) : null}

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
