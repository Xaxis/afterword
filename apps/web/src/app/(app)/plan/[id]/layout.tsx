import { PlanNav } from "@/components/PlanNav";

/** Every page inside a plan: the plan's navigation on the left (on a computer), the page beside it. */
export default async function PlanLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return (
    <div className="lg:flex">
      <PlanNav planId={id} />
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}
