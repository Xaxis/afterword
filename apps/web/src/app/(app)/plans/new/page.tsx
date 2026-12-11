import { ArrowRight, HeartHandshake } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { BackLink } from "@/components/BackLink";
import { Page } from "@/components/Page";
import { StartForForm } from "@/components/StartForForm";
import { StartForm } from "@/components/StartForm";
import { requireViewer } from "@/server/auth/viewer";
import { listPlans } from "@/server/plan/access";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Start a plan" };

/**
 * Starting a plan: your own (your name, and it's yours), or one for someone else, like a mother or
 * father, which you build with others until they take it over. Each person has one plan of their
 * own; anyone can start plans for others.
 */
export default async function NewPlan({
  searchParams,
}: {
  searchParams: Promise<{ for?: string }>;
}) {
  const sp = await searchParams;
  const viewer = await requireViewer("/plans/new");
  const plans = await listPlans(viewer.user.id);
  const own = plans.find((p) => p.role === "planner");

  if (sp.for === "someone") {
    return (
      <Page>
        <BackLink href={plans.length ? "/plans?stay=1" : "/plans/new"}>
          {plans.length ? "Your plans" : "Back"}
        </BackLink>
        <h1 className="text-h1 mb-4">Who are you starting a plan for?</h1>
        <p className="text-lead mb-8 font-serif">
          A mother, a father, anyone you're helping. The plan is theirs, in their name.
        </p>
        <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start">
          <div className="card card-pad">
            <StartForForm askName={!viewer.user.name} />
          </div>
          <aside className="inset" aria-labelledby="how">
            <h2 id="how" className="mb-3 font-serif text-[1.375rem] font-bold">
              How it works
            </h2>
            <ol className="list-decimal space-y-3 pl-6">
              <li>You write down what you know, and invite anyone else who can help.</li>
              <li>When you're ready, you invite them to take it over. It's one email.</li>
              <li>
                Then it's theirs: they decide who sees each part, and who receives what. Until they
                take it over, nothing in it is passed on to anyone.
              </li>
            </ol>
          </aside>
        </div>
      </Page>
    );
  }

  if (own) redirect(`/plan/${own.id}`);
  return (
    <Page>
      {plans.length ? <BackLink href="/plans?stay=1">Your plans</BackLink> : null}
      <h1 className="text-h1 mb-4">What is your full name?</h1>
      <p className="text-lead mb-8 font-serif">
        The plan is yours, in your name. Only you decide who sees it and who receives what.
      </p>
      <StartForm name={viewer.user.name ?? ""} />
      <aside className="card card-pad mt-12" aria-labelledby="for-someone">
        <h2 id="for-someone" className="mb-2 flex items-center gap-3 text-h3">
          <span className="icon-chip" aria-hidden="true">
            <HeartHandshake className="size-6" strokeWidth={1.75} />
          </span>
          Starting one for someone else?
        </h2>
        <p className="mb-5">
          For your mother, father or someone you're helping. You write down what you know, others
          can help, and when it's ready they take it over.
        </p>
        <Link href="/plans/new?for=someone" className="button button-secondary">
          Start a plan for someone else
          <ArrowRight aria-hidden="true" className="size-5" strokeWidth={2.5} />
        </Link>
        <p className="note mt-5">
          If they've already started one and invited you, open the invitation in your email.
        </p>
      </aside>
    </Page>
  );
}
