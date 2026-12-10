import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { BackLink } from "@/components/BackLink";
import { Page } from "@/components/Page";
import { StartForm } from "@/components/StartForm";
import { requireViewer } from "@/server/auth/viewer";
import { listPlans } from "@/server/plan/access";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Start your plan" };

export default async function NewPlan() {
  const viewer = await requireViewer("/plans/new");
  const own = (await listPlans(viewer.user.id)).find((p) => p.role === "planner");
  if (own) redirect(`/plan/${own.id}`);
  return (
    <Page>
      <BackLink href="/plans?stay=1">Your plans</BackLink>
      <h1 className="text-h1 mb-4">What is your full name?</h1>
      <p className="text-lead mb-10 font-serif">
        The plan is yours, in your name. Only you decide who sees it and who receives what.
      </p>
      <StartForm name={viewer.user.name ?? ""} />
      <aside className="inset mt-14" aria-label="Helping someone else">
        <h2 className="mb-2 font-serif text-[1.375rem] font-bold">
          Helping someone else with theirs?
        </h2>
        <p>
          A plan belongs to the person it's about. Sit with them while they start it, or ask them to
          start it and invite you as a helper. Then you can add to it together. If they already
          have, open the invitation in your email.
        </p>
      </aside>
    </Page>
  );
}
