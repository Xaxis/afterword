import { ExternalLink } from "lucide-react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { BackLink } from "@/components/BackLink";
import { Page } from "@/components/Page";
import { Problem } from "@/components/Problem";
import { Submit } from "@/components/Submit";
import { firstName } from "@/server/plan/access";
import { pagePlan } from "@/server/plan/page";
import { ELDERCARE, PAUSE_DAYS, pausedUntil } from "@/server/plan/safeguards";
import { dateWords } from "@/server/plan/words";
import { worried } from "./actions";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Worried about someone" };

/**
 * "I'm worried about June", for trusted contacts (research 03, section 5.4): pause every change
 * that would give anyone more of the plan, and where to turn. Never shows anything in the plan.
 */
export default async function Worried({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const { id } = await params;
  const sp = await searchParams;
  const { p } = await pagePlan(id, `/plan/${id}/worried`);
  if (p.role !== "trusted" || p.state === "death") redirect(`/plan/${id}`);
  const owner = firstName(p.name);
  const until = pausedUntil(p);

  const help = (
    <section aria-labelledby="h-help" className="card card-pad mt-6">
      <h2 id="h-help" className="text-h3 mb-3">
        Where to turn
      </h2>
      <ul className="list-none space-y-3 p-0 font-sans text-[1.1875rem]">
        <li>If {owner} is in danger right now, call 911.</li>
        <li>
          To talk to someone about elder abuse or neglect near {owner}, call the Eldercare Locator:{" "}
          <a href={`tel:+1${ELDERCARE.phone.replaceAll("-", "")}`} className="whitespace-nowrap">
            {ELDERCARE.phone}
          </a>
          . It's free, and it can put you in touch with Adult Protective Services in {owner}'s
          state.
          <a
            href={ELDERCARE.url}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-2 flex items-start gap-1.5 font-semibold"
          >
            <span>
              Or find them online at eldercare.acl.gov
              <span className="sr-only"> (opens another website)</span>
            </span>
            <ExternalLink aria-hidden="true" className="mt-1 size-4 shrink-0" />
          </a>
        </li>
      </ul>
    </section>
  );

  return (
    <Page>
      <BackLink href={`/plan/${id}`}>{owner}'s plan</BackLink>
      {sp.problem ? <Problem items={[{ message: sp.problem }]} /> : null}
      {until ? (
        <>
          {sp.paused ? (
            <p role="status" className="inset inset-ok mb-6 font-sans text-[1.1875rem]">
              Done. We've told {owner} that someone in their circle is looking out for them, and
              told {owner}'s other trusted contacts that it was you.
            </p>
          ) : null}
          <h1 className="text-h1 mb-4">Changes are paused until {dateWords(until)}</h1>
          <p className="text-lead mb-6 font-serif">
            Until then, nobody can be added to {owner}'s circle, and nothing in {owner}'s plan can
            be shared more widely or passed on sooner. Nothing anyone can see now has changed, and{" "}
            {owner} can still remove people or make entries more private.
          </p>
          <form action={worried} className="card card-pad">
            <input type="hidden" name="plan" value={id} />
            <input type="hidden" name="what" value="end" />
            <p className="mb-4">
              If you've talked with {owner} and there's nothing to worry about, you can end the
              pause now. {owner} will be told it has ended.
            </p>
            <Submit kind="secondary" busy="Ending it…">
              End the pause
            </Submit>
          </form>
          {help}
        </>
      ) : (
        <>
          {sp.ended ? (
            <p role="status" className="inset inset-ok mb-6 font-sans text-[1.1875rem]">
              The pause has ended, and {owner} has been told.
            </p>
          ) : null}
          <h1 className="text-h1 mb-4">Worried about {owner}?</h1>
          <p className="text-lead mb-6 font-serif">
            If you think someone may be pressuring {owner}, or taking advantage of them, you can
            pause any change that would give anyone more of {owner}'s plan, for {PAUSE_DAYS} days.
          </p>
          <form action={worried} className="card card-pad">
            <input type="hidden" name="plan" value={id} />
            <input type="hidden" name="what" value="pause" />
            <h2 className="text-h3 mb-3">What a pause does</h2>
            <ul className="mb-6 list-disc space-y-2 pl-6 font-sans text-[1.1875rem]">
              <li>Nobody new can join {owner}'s circle, and nobody gets a bigger role.</li>
              <li>Nothing can be shared more widely, passed on sooner, or sent to someone new.</li>
              <li>
                Nothing anyone can see now changes, and nothing in the plan is shown to anyone, you
                included.
              </li>
              <li>{owner} can still remove people and make entries more private, straight away.</li>
              <li>
                We tell {owner} that someone in their circle is looking out for them, but not who.
                We tell {owner}'s other trusted contacts that it was you, so you can talk.
              </li>
            </ul>
            <label className="choice mb-6">
              <input type="checkbox" name="understood" value="yes" />
              <span>I understand, and I'm worried about {owner}</span>
            </label>
            <Submit busy="Pausing…">Pause changes for {PAUSE_DAYS} days</Submit>
          </form>
          {help}
        </>
      )}
    </Page>
  );
}
