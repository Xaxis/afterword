import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { BackLink } from "@/components/BackLink";
import { LocalTime } from "@/components/LocalTime";
import { Page } from "@/components/Page";
import { Problem } from "@/components/Problem";
import { Submit } from "@/components/Submit";
import { firstName } from "@/server/plan/access";
import { pagePlan } from "@/server/plan/page";
import { canConfirm, waitingReport } from "@/server/plan/release";
import { reportAnswer, tellAfterword } from "../release-actions";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Let Afterword know" };

export default async function ReportPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const { id } = await params;
  const sp = await searchParams;
  const { p } = await pagePlan(id, `/plan/${id}/report`);
  if (p.isPlanner) redirect(`/plan/${id}/release`);
  const owner = firstName(p.name);
  const r = await waitingReport(p);
  const mine = r && r.reporter.id === p.member.id;

  return (
    <Page>
      <BackLink href={`/plan/${id}`}>Contents</BackLink>
      {sp.problem ? <Problem items={[{ message: sp.problem }]} /> : null}
      {sp.told || sp.confirmed || sp.stopped ? (
        <p role="status" className="inset mb-10 font-sans text-[1.1875rem]">
          {sp.told
            ? r && !r.confirmBy
              ? `Thank you. We've emailed ${owner}. Nobody else in the circle can confirm it, so we'll wait twice as long before anything is passed on.`
              : `Thank you. We've emailed ${owner}, and asked the others in the circle to confirm it.`
            : sp.confirmed
              ? "Thank you. We'll email everyone when the plan is passed on."
              : "It's stopped. We've told everyone in the circle."}
        </p>
      ) : null}

      {p.state === "death" ? (
        <>
          <h1 className="text-h1 mb-6">{owner}'s plan has been passed on</h1>
          <p>What {owner} left for you is in the plan, from the contents page.</p>
        </>
      ) : r ? (
        <>
          <h1 className="text-h1 mb-6">
            {r.reporter.name === "you" ? "You" : r.reporter.name} told Afterword that {owner}{" "}
            {r.kind === "death" ? "has died" : "can no longer manage their own affairs"}
          </h1>
          <hr className="chapter-rule mb-8" />
          <dl className="mb-10 space-y-3">
            <div>
              <dt className="font-sans font-bold">When</dt>
              <dd>
                <LocalTime iso={r.createdAt.toISOString()} as="both" />
              </dd>
            </div>
            {r.note ? (
              <div>
                <dt className="font-sans font-bold">What they wrote</dt>
                <dd className="writing">{r.note}</dd>
              </div>
            ) : null}
            <div>
              <dt className="font-sans font-bold">What happens next</dt>
              <dd>
                {r.releaseAt ? (
                  <>
                    {r.confirmer
                      ? `${r.confirmer.name === "you" ? "You" : r.confirmer.name} confirmed it. `
                      : ""}
                    The plan will be passed on{" "}
                    <LocalTime iso={r.releaseAt.toISOString()} as="date" />, unless {owner} signs in
                    or someone says it's a mistake.
                  </>
                ) : (
                  <>
                    Someone else in the circle needs to confirm it
                    {r.confirmBy ? (
                      <>
                        {" "}
                        by <LocalTime iso={r.confirmBy.toISOString()} as="date" />
                      </>
                    ) : null}
                    . We've emailed {owner}: if {owner} signs in, it stops.
                  </>
                )}
              </dd>
            </div>
          </dl>
          {!mine && !r.releaseAt && !canConfirm(p) ? (
            <p className="mb-10">
              You joined {owner}'s circle less than 30 days ago, so someone who has been in it
              longer needs to confirm this. You can still say it's a mistake, below.
            </p>
          ) : null}
          {!mine && !r.releaseAt && canConfirm(p) ? (
            <form action={reportAnswer} className="mb-10">
              <input type="hidden" name="plan" value={id} />
              <input type="hidden" name="report" value={r.id} />
              <input type="hidden" name="what" value="confirm" />
              <h2 className="text-h3 mb-3">Can you confirm it?</h2>
              <p className="mb-5">Only confirm it if you know it to be true.</p>
              <Submit busy="Confirming…">Yes, I confirm it</Submit>
            </form>
          ) : null}
          <form action={reportAnswer} className="inset">
            <input type="hidden" name="plan" value={id} />
            <input type="hidden" name="report" value={r.id} />
            <input type="hidden" name="what" value="stop" />
            <h2 className="mb-3 font-serif text-[1.375rem] font-bold">
              {mine ? "Take it back" : "Is it a mistake?"}
            </h2>
            <label htmlFor="f-why" className="label">
              Why, if you'd like to say
            </label>
            <span className="hint">Everyone in the circle will see this.</span>
            <textarea id="f-why" name="why" className="input mb-5" rows={3} />
            <Submit kind="secondary" busy="Stopping…">
              {mine ? "Take back my report" : "It's a mistake: stop this"}
            </Submit>
          </form>
        </>
      ) : (
        <>
          <h1 className="text-h1 mb-4">Let Afterword know about {owner}</h1>
          <hr className="chapter-rule mb-6" />
          <p className="text-lead mb-8 font-serif">
            {owner} asked Afterword to pass parts of this plan to the people {owner} chose, after{" "}
            {owner} dies or if {owner} can no longer manage. Telling us starts that, carefully.
          </p>
          <form action={tellAfterword}>
            <input type="hidden" name="plan" value={id} />
            <fieldset className="mb-8">
              <legend className="label">What has happened?</legend>
              <label className="choice">
                <input type="radio" name="kind" value="death" />
                <span>{owner} has died</span>
              </label>
              {p.state !== "incapacity" ? (
                <label className="choice">
                  <input type="radio" name="kind" value="incapacity" />
                  <span>
                    {owner} can no longer manage their own affairs, because of illness or injury
                  </span>
                </label>
              ) : null}
            </fieldset>
            <div className="mb-8">
              <label htmlFor="f-note" className="label">
                Anything the others should know
              </label>
              <span className="hint">Optional. Everyone in the circle will see this.</span>
              <textarea id="f-note" name="note" className="input" rows={4} />
            </div>
            <div className="inset mb-8">
              <h2 className="mb-2 font-serif text-[1.375rem] font-bold">What happens next</h2>
              <ol className="mb-4 list-decimal space-y-2 pl-6">
                <li>
                  We email {owner}, with a way to stop it. If {owner} signs in, it stops.
                </li>
                <li>
                  We ask the others in the circle to confirm it. Someone else needs to, within 14
                  days.
                </li>
                <li>
                  Once confirmed, we wait {p.plan.wait_days} days. Then each person can open what{" "}
                  {owner} chose for them.
                </li>
              </ol>
              <label className="choice">
                <input type="checkbox" name="understood" value="yes" />
                <span>I understand, and what I'm telling Afterword is true</span>
              </label>
            </div>
            <Submit busy="Sending…">Tell Afterword</Submit>
          </form>
        </>
      )}
    </Page>
  );
}
