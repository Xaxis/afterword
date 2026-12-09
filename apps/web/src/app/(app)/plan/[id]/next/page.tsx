import { addWords, essentials, KINDS, kindOf, SECTIONS } from "@afterword/core";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { BackLink } from "@/components/BackLink";
import { Page } from "@/components/Page";
import { Submit } from "@/components/Submit";
import { countKinds, skippedKinds } from "@/server/plan/items";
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
  const tally = { counts: await countKinds(p), skipped: await skippedKinds(p) };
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
          <p role="status" className="inset mb-10 font-sans text-[1.1875rem]">
            Saved.
          </p>
        ) : null}
        <h1 className="text-h1 mb-6">
          {missing.length ? "That's all for now" : "Every essential is in place"}
        </h1>
        <p className="text-lead mb-8 font-serif">
          {missing.length
            ? `There ${missing.length === 1 ? "is one essential" : `are ${missing.length} essentials`} you skipped for later. They'll be here when you're ready.`
            : "Thank you. Your family will be grateful for this. You can add more in any chapter, whenever you like."}
        </p>
        <p>
          <Link href={`/plan/${id}`} className="button">
            Back to the contents
          </Link>
        </p>
      </Page>
    );
  }

  const section = SECTIONS.find((s) => s.key === next.section)!;
  const position = essentials(tally).findIndex((e) => e.kind.key === next.key) + 1;
  const total = essentials(tally).length;
  return (
    <Page>
      <BackLink href={`/plan/${id}`}>Contents</BackLink>
      {saved ? (
        <p role="status" className="inset mb-10 font-sans text-[1.1875rem]">
          Saved.{" "}
          {saved.many ? (
            <Link href={`/plan/${id}/add/${saved.key}?then=next`}>{addWords(saved, true)}</Link>
          ) : null}
        </p>
      ) : null}
      <p className="running mb-1">
        {section.title}, question {position} of {total}
      </p>
      <h1 className="text-h1 mb-6">{next.prompt}</h1>
      <p className="text-lead mb-10 font-serif">{next.why}</p>
      <div className="flex flex-col items-start gap-5">
        <Link href={`/plan/${id}/add/${next.key}?then=next`} className="button">
          {next.many ? addWords(next) : "Yes, let's write it down"}
        </Link>
        <form action={skipKind}>
          <input type="hidden" name="plan" value={id} />
          <input type="hidden" name="kind" value={next.key} />
          <input type="hidden" name="back" value="next" />
          <Submit kind="secondary" busy="Saving…">
            This doesn't apply to me
          </Submit>
        </form>
        <Link
          href={`/plan/${id}/next?after=${next.key}`}
          className="tap font-sans text-[1.125rem] font-semibold"
        >
          Come back to this later
        </Link>
        <Link href={`/plan/${id}?rest=1`} className="tap font-sans text-[1.125rem] font-semibold">
          Stop for today
        </Link>
      </div>
    </Page>
  );
}
