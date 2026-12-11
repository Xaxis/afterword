import { PlanNav } from "@/components/PlanNav";
import { getViewer } from "@/server/auth/viewer";
import { listPlans } from "@/server/plan/access";

/**
 * Every page inside a plan: the plan's navigation on the left (on a computer), the page beside it.
 * The navigation offers each person only the places that are theirs: it reads their role and the
 * plan's state from their list of plans, never by opening the plan (opening it as the planner
 * stops a waiting report, which the page itself must be the one to say).
 */
export default async function PlanLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const viewer = await getViewer();
  const mine = viewer ? (await listPlans(viewer.user.id)).find((x) => x.id === id) : undefined;
  const planner = mine?.role === "planner";
  const kept = mine?.state === "death";
  return (
    <div className="lg:flex">
      <PlanNav
        planId={id}
        places={{
          count: !kept,
          notes: !kept && mine?.role !== "trusted",
          release: planner,
          after: kept && !planner,
        }}
      />
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}
