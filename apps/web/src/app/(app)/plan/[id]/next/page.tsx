import { addWords, essentials, KINDS, kindOf, SECTIONS } from "@afterword/core";
import { CircleCheck, Clock, Coffee, Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { BackLink } from "@/components/BackLink";
import { Page } from "@/components/Page";
import { Submit } from "@/components/Submit";
import { ChapterIcon, ProgressBar } from "@/components/ui";
import { countKinds, skipsOf } from "@/server/plan/items";
import { pagePlan } from "@/server/plan/page";
import { skipKind } from "../actions";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Next question" };

/**
 * The guided way through: one question at a time, the essentials in the order of the contents.
 * "Come back to this later" moves on without marking anything; it'll be asked again next time.
 */
export default async function Next({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ after?: string; saved?: string }>;
}) {
  const { id } = await params;
  const sp = await searchParams;
  const { p } = await pagePlan(id, `/plan/${id}/next`);
  // The guided start is the planner's: a helper sees only part of the plan, so "what's missing"
  // would ask them about things the planner already wrote down.
  if (!p.isPlanner || p.state === "death") redirect(`/plan/${id}`);
  const tally = { counts: await countKinds(p), ...(await skipsOf(p)) };
  const missing = essentials(tally)
    .filter((e) => e.state === "missing")
    .map((e) => e.kind);
  const order = KINDS.map((k) => k.key);
  const afterAt = sp.after ? order.indexOf(sp.after) : -1;
  const next =
    missing.find((k) => order.indexOf(k.key) > afterAt) ?? (afterAt >= 0 ? null : missing[0]);
  const saved = sp.saved ? kindOf(sp.after ?? "") : undefined;

  if (!next) {
    return (
      <Page>
        <BackLink href={`/plan/${id}`}>Contents</BackLink>
        {saved ? (
          <p role="status" className="inset inset-ok mb-8 font-sans text-[1.1875rem]">
            Saved.
          </p>
        ) : null}
        <div className="card card-pad text-center">
          <span className="icon-chip icon-chip-lg mx-auto mb-5" aria-hidden="true">
            <CircleCheck className="size-8 text-sage" strokeWidth={2} />
          </span>
          <h1 className="text-h1 mb-4">
            {missing.length ? "That's all for now" : "Every essential is in place"}
          </h1>
          <p className="text-lead mx-auto mb-8 max-w-[34rem] font-serif">
            {missing.length
              ? `There ${missing.length === 1 ? "is one essential" : `are ${missing.length} essentials`} you skipped for later. They'll be here when you're ready.`
              : "Thank you. Your family will be grateful for this. You can add more in any chapter, whenever you like."}
          </p>
          <Link href={`/plan/${id}`} className="button">
            Back to the contents
          </Link>
        </div>
      </Page>
    );
  }

  const section = SECTIONS.find((s) => s.key === next.section)!;
  const position = essentials(tally).findIndex((e) => e.kind.key === next.key) + 1;
  const total = essentials(tally).length;
  const before = essentials(tally).filter((e) => e.state !== "missing").length;
  return (
    <Page>
      <BackLink href={`/plan/${id}`}>Contents</BackLink>
      {saved ? (
        <p
          role="status"
          className="inset inset-ok mb-6 flex flex-wrap items-center gap-x-4 gap-y-2 font-sans text-[1.1875rem]"
        >
          <span className="flex items-center gap-2">
            <CircleCheck aria-hidden="true" className="size-6 text-sage" strokeWidth={2.25} />
            Saved.
          </span>
          {saved.many ? (
            <Link href={`/plan/${id}/add/${saved.key}?then=next`} className="link-button">
              <Plus aria-hidden="true" className="size-5" strokeWidth={2.5} />
              {addWords(saved, true)}
            </Link>
          ) : null}
        </p>
      ) : null}
      <div className="card card-pad">
        <div className="mb-6">
          <div className="mb-2 flex flex-wrap items-baseline justify-between gap-x-4 font-sans text-[1.0625rem] font-semibold text-ink-soft">
            <span>{section.title}</span>
            <span>
              Question {position} of {total}
            </span>
          </div>
          <ProgressBar done={before} of={total} label="Essentials in place" thin />
        </div>
        <div className="mb-5">
          <ChapterIcon section={section.key} large />
        </div>
        <h1 className="text-h1 mb-5">{next.prompt}</h1>
        <p className="text-lead mb-8 font-serif">{next.why}</p>
        <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
          <Link href={`/plan/${id}/add/${next.key}?then=next`} className="button">
            {next.many ? addWords(next) : "Yes, let's write it down"}
          </Link>
          <form action={skipKind} className="contents">
            <input type="hidden" name="plan" value={id} />
            <input type="hidden" name="kind" value={next.key} />
            <input type="hidden" name="back" value="next" />
            <Submit kind="secondary" busy="Saving…">
              This doesn't apply to me
            </Submit>
          </form>
          <form action={skipKind} className="contents">
            <input type="hidden" name="plan" value={id} />
            <input type="hidden" name="kind" value={next.key} />
            <input type="hidden" name="answer" value="not_sure" />
            <input type="hidden" name="back" value="next" />
            <Submit kind="secondary" busy="Saving…">
              I'm not sure
            </Submit>
          </form>
        </div>
        <div className="mt-6 flex flex-wrap gap-x-2 gap-y-1 border-t border-rule pt-4 -ml-4">
          <Link href={`/plan/${id}/next?after=${next.key}`} className="button-quiet">
            <Clock aria-hidden="true" className="size-5" />
            Come back to this later
          </Link>
          <Link href={`/plan/${id}?rest=1`} className="button-quiet">
            <Coffee aria-hidden="true" className="size-5" />
            Stop for today
          </Link>
        </div>
      </div>
    </Page>
  );
}
