import { addWords, answersFor, essentials, KINDS, kindOf, SECTIONS } from "@afterword/core";
import { CircleCheck, Clock, Coffee, Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { BackLink } from "@/components/BackLink";
import { OneAnswer } from "@/components/OneAnswer";
import { Page } from "@/components/Page";
import { Submit } from "@/components/Submit";
import { ChapterIcon, ProgressBar } from "@/components/ui";
import { firstName } from "@/server/plan/access";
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
  // would ask them about things the planner already wrote down. While a plan is being set up for
  // someone, its helpers wrote all of it, so they're the ones asked, on the planner's behalf.
  if ((!p.isPlanner && !p.settingUp) || p.state === "death") redirect(`/plan/${id}`);
  const owner = firstName(p.name);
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
            Saved. {saved.kept}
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
              ? "What you skipped for later will be here when you're ready."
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
  const total = essentials(tally).length;
  const before = essentials(tally).filter((e) => e.state !== "missing").length;
  const answers = answersFor(next);
  return (
    <Page>
      <BackLink href={`/plan/${id}`}>Contents</BackLink>
      {saved ? (
        <p
          role="status"
          className="inset inset-ok mb-6 flex flex-wrap items-center gap-x-4 gap-y-3 font-sans text-[1.1875rem]"
        >
          <span className="flex items-start gap-3">
            <CircleCheck
              aria-hidden="true"
              className="mt-0.5 size-6 shrink-0 text-sage"
              strokeWidth={2.25}
            />
            <span>
              <strong className="font-semibold">Saved.</strong> {saved.kept}
            </span>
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
          <p className="mb-2 font-sans text-[1.0625rem] font-semibold text-ink-soft">
            {section.title}
          </p>
          <ProgressBar done={before} of={total} label="Essentials in place" thin />
        </div>
        <div className="mb-5">
          <ChapterIcon section={section.key} large />
        </div>
        {p.isPlanner ? null : (
          <p className="mb-2 font-sans text-[1.0625rem] font-semibold text-ink-soft">
            A question for {owner}: answer what you know
          </p>
        )}
        <h1 className="text-h1 mb-5">{next.prompt}</h1>
        <p className="text-lead mb-8 font-serif">{next.why}</p>
        <OneAnswer key={next.key}>
          <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
            <Link href={`/plan/${id}/add/${next.key}?then=next`} className="button">
              {next.many ? addWords(next) : "Yes, let's write it down"}
            </Link>
            {answers.includes("doesnt_apply") ? (
              <form action={skipKind} className="contents">
                <input type="hidden" name="plan" value={id} />
                <input type="hidden" name="kind" value={next.key} />
                <input type="hidden" name="back" value="next" />
                <Submit kind="secondary" busy="Saving…">
                  {p.isPlanner ? "This doesn't apply to me" : `This doesn't apply to ${owner}`}
                </Submit>
              </form>
            ) : null}
            {answers.includes("not_sure") ? (
              <form action={skipKind} className="contents">
                <input type="hidden" name="plan" value={id} />
                <input type="hidden" name="kind" value={next.key} />
                <input type="hidden" name="answer" value="not_sure" />
                <input type="hidden" name="back" value="next" />
                <Submit kind="secondary" busy="Saving…">
                  {p.isPlanner ? "I'm not sure" : "Not sure yet"}
                </Submit>
              </form>
            ) : null}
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
        </OneAnswer>
      </div>
    </Page>
  );
}
