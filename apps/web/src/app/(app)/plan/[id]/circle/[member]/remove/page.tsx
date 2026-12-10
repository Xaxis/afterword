import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Page } from "@/components/Page";
import { Submit } from "@/components/Submit";
import { listMembers, newcomersBesides } from "@/server/plan/circle";
import { pagePlan } from "@/server/plan/page";
import { ELDERCARE } from "@/server/plan/safeguards";
import { circleAction } from "../../../actions";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Before you remove someone" };

/**
 * The isolation check (research 03, section 5.4): one calm question, alone on the page, before
 * someone long in the circle is removed soon after someone new arrived. It never stops the planner.
 */
export default async function BeforeRemoving({
  params,
}: {
  params: Promise<{ id: string; member: string }>;
}) {
  const { id, member } = await params;
  const here = `/plan/${id}/circle/${member}/remove`;
  const { p, viewer } = await pagePlan(id, here);
  if (!p.isPlanner) redirect(`/plan/${id}`);
  if (!viewer.fresh) redirect(`/signin?again=1&next=${encodeURIComponent(here)}`);
  const m = (await listMembers(p)).find((x) => x.id === member && !x.isYou);
  if (!m) notFound();
  if (!(await newcomersBesides(p, member)).length) redirect(`/plan/${id}/circle`);

  return (
    <Page>
      <h1 className="text-h1 mb-6">Before you remove {m.name}</h1>
      <p className="text-lead mb-6 font-serif">
        Someone new joined your circle recently. People who are being taken advantage of are
        sometimes asked to cut others out.
      </p>
      <p className="mb-6 font-sans text-[1.25rem] font-semibold">
        Is anyone asking you to make this change?
      </p>
      <p className="mb-8">
        You can take your time: nothing changes until you decide. If you'd like to talk to someone,
        the Eldercare Locator is free:{" "}
        <a href={`tel:+1${ELDERCARE.phone.replaceAll("-", "")}`} className="whitespace-nowrap">
          {ELDERCARE.phone}
        </a>
        .
      </p>
      <div className="flex flex-wrap items-center gap-4">
        <Link href={`/plan/${id}/circle`} className="button button-phone-block">
          Keep {m.name} in my circle
        </Link>
        <form action={circleAction} className="max-sm:w-full max-sm:[&>button]:w-full">
          <input type="hidden" name="plan" value={id} />
          <input type="hidden" name="member" value={member} />
          <input type="hidden" name="what" value="remove_checked" />
          <Submit kind="secondary" busy="Removing…">
            Yes, remove {m.name}
          </Submit>
        </form>
      </div>
      <p className="note mt-8">
        If you remove {m.name}, we'll let the trusted contacts who have been in your circle longest
        know that it changed, without saying who left.
      </p>
    </Page>
  );
}
