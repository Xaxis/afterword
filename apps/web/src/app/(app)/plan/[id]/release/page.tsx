import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { BackLink } from "@/components/BackLink";
import { Page } from "@/components/Page";
import { Problem } from "@/components/Problem";
import { Submit } from "@/components/Submit";
import { pagePlan } from "@/server/plan/page";
import {
  type PreviewItem,
  preview,
  type Received as ReceivedShape,
  WAITS,
} from "@/server/plan/release";
import { saveWait } from "../release-actions";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Passing your plan on" };

export default async function ReleasePage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const { id } = await params;
  const sp = await searchParams;
  const here = `/plan/${id}/release`;
  const { p, viewer } = await pagePlan(id, here);
  if (!p.isPlanner) redirect(`/plan/${id}/report`);
  const shares = await preview(p);
  const reporters = shares.people;

  return (
    <Page>
      <BackLink href={`/plan/${id}`}>Contents</BackLink>
      {sp.problem ? <Problem items={[{ message: sp.problem }]} /> : null}
      {sp.saved ? (
        <p role="status" className="inset mb-10 font-sans text-[1.1875rem]">
          Saved.
        </p>
      ) : null}
      <h1 className="text-h1 mb-4">How your plan is passed on</h1>
      <hr className="chapter-rule mb-6" />
      <p className="text-lead mb-10 font-serif">
        Nothing is passed on until Afterword is told, a second person confirms it, and a wait has
        passed. If you sign in at any point, it stops.
      </p>

      <section aria-labelledby="h-steps" className="book mb-12">
        <h2 id="h-steps" className="!mt-0">
          The steps
        </h2>
        <ol>
          <li>
            Someone in your circle tells Afterword that you have died, or can no longer manage.
          </li>
          <li>
            We email you straight away, and again on days 2, 4 and 6, with a link that stops it.
            Signing in stops it too.
          </li>
          <li>Someone else in your circle confirms it within 14 days, or it lapses.</li>
          <li>
            Then we wait the time you choose below. Anyone in your circle can say it's a mistake.
          </li>
          <li>
            When the wait is over, each person can open what you chose for them, and nothing else.
          </li>
        </ol>
        {reporters < 2 ? (
          <p className="inset">
            <strong className="font-sans">Worth knowing: </strong>
            {reporters === 0
              ? "Nobody is in your circle yet, so nobody can tell Afterword. "
              : "Only one person is in your circle, so nobody can confirm a report; instead we'd wait twice as long. "}
            <Link href={`/plan/${id}/circle/invite`}>Invite someone you trust</Link>.
          </p>
        ) : null}
      </section>

      <section aria-labelledby="h-wait" className="mb-14">
        <h2 id="h-wait" className="text-h2 mb-3">
          How long to wait
        </h2>
        <p className="mb-5">
          After a report is confirmed, how long should Afterword wait before passing your plan on?
        </p>
        {viewer.fresh ? (
          <form action={saveWait}>
            <input type="hidden" name="plan" value={id} />
            <fieldset className="mb-6">
              <legend className="sr-only">Wait</legend>
              {WAITS.map((d) => (
                <label key={d} className="choice">
                  <input
                    type="radio"
                    name="wait"
                    value={d}
                    defaultChecked={p.plan.wait_days === d}
                  />
                  <span>
                    {d} days{d === 7 ? " (most people choose this)" : ""}
                  </span>
                </label>
              ))}
            </fieldset>
            <Submit kind="secondary">Save the wait</Submit>
          </form>
        ) : (
          <>
            <p className="mb-5 font-sans text-[1.1875rem]">
              Now: <strong>{p.plan.wait_days} days</strong>.
            </p>
            <Link
              href={`/signin?again=1&next=${encodeURIComponent(here)}`}
              className="button button-secondary"
            >
              Confirm it's me to change it
            </Link>
          </>
        )}
      </section>

      <section aria-labelledby="h-who" className="mb-8">
        <h2 id="h-who" className="text-h2 mb-3">
          What each person would receive
        </h2>
        <p className="mb-8">
          Check this now, while it's easy to change. Choose any entry to change who receives it.
        </p>
        {reporters === 0 ? (
          <p className="note">Nobody is in your circle yet, so nothing would be passed on.</p>
        ) : (
          <>
            <Received
              planId={id}
              heading="After you die"
              r={shares.death}
              nobodyNote="Nobody in your circle would receive these. A letter to someone who isn't in your circle, for example, needs someone to pass it on: choose who."
            />
            <Received
              planId={id}
              heading="If you can't manage your own affairs"
              r={shares.incapacity}
            />
          </>
        )}
      </section>
    </Page>
  );
}

function Entries({ planId, items }: { planId: string; items: PreviewItem[] }) {
  return (
    <ul className="mb-6 list-disc pl-6">
      {items.map((i) => (
        <li key={i.id}>
          <Link href={`/plan/${planId}/e/${i.id}/share`}>{i.label}</Link>
        </li>
      ))}
    </ul>
  );
}

function Received({
  planId,
  heading,
  r,
  nobodyNote,
}: {
  planId: string;
  heading: string;
  r: ReceivedShape;
  nobodyNote?: string;
}) {
  const none = r.everyone.length === 0 && r.only.length === 0;
  return (
    <div className="mb-10 border-t border-rule pt-5">
      <h3 className="text-h3 mb-4">{heading}</h3>
      {none ? <p className="mb-6 text-ink-soft">Nobody would receive anything.</p> : null}
      {r.everyone.length ? (
        <>
          <p className="mb-2 font-sans font-bold">Everyone in your circle</p>
          <Entries planId={planId} items={r.everyone} />
        </>
      ) : null}
      {r.only.map((m) => (
        <div key={m.id}>
          <p className="mb-2 font-sans font-bold">
            {r.everyone.length ? `Also, only for ${m.name}` : m.name}
          </p>
          <Entries planId={planId} items={m.items} />
        </div>
      ))}
      {nobodyNote && r.nobody.length ? (
        <div className="inset">
          <p className="mb-2 font-sans font-bold">Nobody yet</p>
          <p className="mb-3">{nobodyNote}</p>
          <Entries planId={planId} items={r.nobody} />
        </div>
      ) : null}
    </div>
  );
}
