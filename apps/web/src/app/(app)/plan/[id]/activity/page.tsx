import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { BackLink } from "@/components/BackLink";
import { Page } from "@/components/Page";
import { ACTIVITY_DAYS, activity } from "@/server/plan/activity";
import { pagePlan } from "@/server/plan/page";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "What others have done" };

/**
 * What the people in the circle, and assistants, did in the plan: for the planner alone
 * (research 03, section 5.4, "The planner sees what helpers did").
 */
export default async function Activity({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { p } = await pagePlan(id, `/plan/${id}/activity`);
  if (!p.isPlanner) redirect(`/plan/${id}`);
  const days = await activity(p);

  return (
    <Page>
      <BackLink href={`/plan/${id}`}>Contents</BackLink>
      <h1 className="text-h1 mb-4">What others have done</h1>
      <p className="text-lead mb-8 font-serif">
        Everything the people in your circle, and any assistant you've connected, have done in your
        plan in the last {ACTIVITY_DAYS} days. Only you see this page.
      </p>
      {days.length ? (
        <div className="space-y-6">
          {days.map((d) => (
            <section key={d.day} aria-label={d.day} className="card card-pad">
              <h2 className="text-h3 mb-2">{d.day}</h2>
              <ul className="rows list-none p-0">
                {d.lines.map((l) => (
                  <li key={`${l.who}:${l.what}`} className="py-3 font-sans text-[1.125rem]">
                    <span className="font-semibold">{l.who}</span> {l.what}
                    {l.times > 1 ? <span className="text-ink-soft">, {l.times} times</span> : null}.
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      ) : (
        <p className="card card-pad font-sans text-[1.1875rem]">
          Nobody else has done anything in your plan in the last {ACTIVITY_DAYS} days.
        </p>
      )}
      <p className="note mt-8">
        Each week that someone else does something in your plan, we email you a short note of who
        did how much. If anything here surprises you, talk with the person, or take them out of your
        circle on its page.
      </p>
    </Page>
  );
}
