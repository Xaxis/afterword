import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BackLink } from "@/components/BackLink";
import { Page } from "@/components/Page";
import { Problem } from "@/components/Problem";
import { Submit } from "@/components/Submit";
import { pagePlan } from "@/server/plan/page";
import { deletePlan } from "../actions";

export const metadata: Metadata = { title: "Delete this plan" };
export const dynamic = "force-dynamic";

/** The planner deletes their plan for good. Says what goes, offers the print first, asks once. */
export default async function DeletePlan({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ problem?: string }>;
}) {
  const { id } = await params;
  const sp = await searchParams;
  const { p, viewer } = await pagePlan(id, `/plan/${id}/delete`);
  if (!p.isPlanner || p.state === "death") notFound();
  return (
    <Page>
      <BackLink href={`/plan/${id}`}>Contents</BackLink>
      <h1 className="text-h1 mb-4">Delete this plan</h1>
      <hr className="chapter-rule mb-8" />
      {sp.problem ? <Problem items={[{ message: sp.problem }]} /> : null}
      <p className="text-lead mb-6 font-serif">
        Everything in it goes: every entry, letter, paper and photo, and the record of who changed
        what. Nobody in your circle will be able to open it again, and neither will we. It can't be
        undone.
      </p>
      <p className="mb-6">
        If you'd like a copy first,{" "}
        <Link href={`/plan/${id}/print`}>print it, or save it as a PDF</Link>.
      </p>
      <p className="mb-10">We'll email the people in your circle to say it has been deleted.</p>
      {viewer.fresh ? (
        <form action={deletePlan}>
          <input type="hidden" name="plan" value={id} />
          <label className="choice mb-8">
            <input type="checkbox" name="understood" value="yes" required />
            <span>I understand that my plan will be deleted for good.</span>
          </label>
          <Submit kind="warning" busy="Deleting…">
            Delete my plan for good
          </Submit>
        </form>
      ) : (
        <>
          <p className="mb-6">To keep your plan safe, please sign in again first.</p>
          <Link
            href={`/signin?again=1&next=${encodeURIComponent(`/plan/${id}/delete`)}`}
            className="button button-secondary"
          >
            Sign in again
          </Link>
        </>
      )}
    </Page>
  );
}
