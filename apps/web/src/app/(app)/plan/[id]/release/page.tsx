import { ChevronRight, Mail, UserRound, Users } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { BackLink } from "@/components/BackLink";
import { Page } from "@/components/Page";
import { Problem } from "@/components/Problem";
import { Submit } from "@/components/Submit";
import { listMembers } from "@/server/plan/circle";
import { pagePlan } from "@/server/plan/page";
import {
  type PreviewItem,
  preview,
  type Received as ReceivedShape,
  WAITS,
} from "@/server/plan/release";
import { CHECK_ON_MONTHS, spanWords } from "@/server/plan/touch";
import { saveCheckOn, saveWait } from "../release-actions";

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
  // Only the planner chooses how the plan is passed on. Anyone else who opens this goes back to
  // the contents, never to the page for reporting a death.
  if (!p.isPlanner) redirect(`/plan/${id}`);
  const [shares, members] = await Promise.all([preview(p), listMembers(p)]);
  const askable = members.filter((m) => !m.isYou && m.status === "joined");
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
      <p className="text-lead mb-8 font-serif">
        Nothing is passed on until Afterword is told, one of your trusted contacts confirms it, and
        a wait has passed. If you sign in at any point, a report of your death stops. If someone
        says you can no longer manage, you'll be asked when you sign in, and one press stops it.
      </p>

      <section aria-labelledby="h-steps" className="card card-pad mb-6">
        <h2 id="h-steps" className="text-h2 mb-5">
          The steps
        </h2>
        <ol className="mb-2 list-none space-y-4 p-0">
          {[
            "Someone in your circle tells Afterword that you have died, or can no longer manage.",
            "We email you straight away, and again on days 2, 4 and 6, with a link that stops it. Signing in stops it too.",
            "One of your trusted contacts, in your circle for at least 30 days, confirms it within 14 days. If nobody does, it ends there.",
            "Then we wait the time you choose below. Anyone in your circle can say it's a mistake.",
            "When the wait is over, each person can open what you chose for them, and nothing else. If you can't manage, that lasts 90 days unless your trusted contacts renew it.",
          ].map((step, i) => (
            <li key={step} className="flex gap-4">
              <span
                aria-hidden="true"
                className="grid size-9 shrink-0 place-items-center rounded-full bg-press-wash font-sans text-[1.0625rem] font-bold text-press"
              >
                {i + 1}
              </span>
              <span className="pt-1">{step}</span>
            </li>
          ))}
        </ol>
        {reporters === 0 || shares.trusted < 2 ? (
          <p className="inset">
            <strong className="font-sans">Worth knowing: </strong>
            {reporters === 0
              ? "Nobody is in your circle yet, so nobody can tell Afterword. "
              : shares.trusted === 0
                ? "You have no trusted contacts yet, so nobody can confirm a report. Instead we'd wait twice as long, and a report of your death would need a link to an obituary or the funeral home's name. "
                : "You have one trusted contact. If they make a report, nobody else can confirm it, so we'd wait twice as long. Two trusted contacts are safer. "}
            <Link href={`/plan/${id}/circle/invite`}>Invite a trusted contact</Link>.
          </p>
        ) : null}
      </section>

      <section aria-labelledby="h-wait" className="card card-pad mb-6">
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

      <section
        id="check-on-me"
        aria-labelledby="h-checkon"
        className="card card-pad mb-6 scroll-mt-8"
      >
        <h2 id="h-checkon" className="text-h2 mb-3">
          Check on me
        </h2>
        {sp.checkon ? (
          <p role="status" className="inset inset-ok mb-5 font-sans text-[1.1875rem]">
            {sp.checkon === "on"
              ? "Saved. We'll check on you if we don't hear from you."
              : "Saved. We won't check on you."}
          </p>
        ) : null}
        <p className="mb-3">
          If you live alone, Afterword can notice when we haven't heard from you. If you haven't
          opened your plan for the time you choose, we email to ask if you're all right, four times
          over three weeks. If there's still no answer, we ask the people in your circle to check on
          you.
        </p>
        <p className="mb-5">
          It never passes your plan on. Opening your plan, or pressing "I'm fine" in one of our
          emails, is all it takes.
        </p>
        <form action={saveCheckOn}>
          <input type="hidden" name="plan" value={id} />
          <fieldset className="mb-5">
            <legend className="mb-2 font-sans text-[1.1875rem] font-semibold">
              Check on me if you haven't heard from me in
            </legend>
            {CHECK_ON_MONTHS.map((m) => (
              <label key={m} className="choice">
                <input
                  type="radio"
                  name="months"
                  value={m}
                  defaultChecked={p.plan.check_on_months === m}
                />
                <span>
                  {spanWords(m).replace(/^./, (c) => c.toUpperCase())}
                  {m === 6 ? " (most people who use it choose this)" : ""}
                </span>
              </label>
            ))}
            <label className="choice">
              <input
                type="radio"
                name="months"
                value="off"
                defaultChecked={p.plan.check_on_months === null}
              />
              <span>Don't check on me</span>
            </label>
          </fieldset>
          <p className="note mb-5">
            {askable.length
              ? `We would ask ${askable
                  .map((m) => m.name)
                  .join(", ")
                  .replace(/, ([^,]*)$/, " and $1")}.`
              : "There's nobody in your circle yet for us to ask. "}
            {askable.length ? null : (
              <Link href={`/plan/${id}/circle/invite`}>Invite someone to your circle</Link>
            )}
          </p>
          <Submit kind="secondary">Save "Check on me"</Submit>
        </form>
      </section>

      <section aria-labelledby="h-who" className="card card-pad mb-8">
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
              nobodyNote="Nobody would receive these. To send a letter to someone outside your circle, open it, choose Change who sees this, and add their email address."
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
    <ul className="rows mb-6 list-none p-0">
      {items.map((i) => (
        <li key={i.id}>
          <Link href={`/plan/${planId}/e/${i.id}/share`} className="row-link">
            <span className="min-w-0 flex-1">{i.label}</span>
            <ChevronRight aria-hidden="true" className="chev size-5" />
          </Link>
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
  const none = r.everyone.length === 0 && r.only.length === 0 && r.outside.length === 0;
  return (
    <div className="mt-8 border-t border-rule pt-6">
      <h3 className="text-h3 mb-4">{heading}</h3>
      {none ? <p className="mb-6 text-ink-soft">Nobody would receive anything.</p> : null}
      {r.everyone.length ? (
        <>
          <p className="mb-1 flex items-center gap-2 font-sans font-bold">
            <Users aria-hidden="true" className="size-5 text-press" />
            Everyone in your circle
          </p>
          <Entries planId={planId} items={r.everyone} />
        </>
      ) : null}
      {r.only.map((m) => (
        <div key={m.id}>
          <p className="mb-1 flex items-center gap-2 font-sans font-bold">
            <UserRound aria-hidden="true" className="size-5 text-press" />
            {r.everyone.length ? `Also, only for ${m.name}` : m.name}
          </p>
          <Entries planId={planId} items={m.items} />
        </div>
      ))}
      {r.outside.length ? (
        <div>
          <p className="mb-1 flex items-center gap-2 font-sans font-bold">
            <Mail aria-hidden="true" className="size-5 text-press" />
            Emailed to people outside your circle
          </p>
          <ul className="rows mb-6 list-none p-0">
            {r.outside.map((i) => (
              <li key={i.id}>
                <Link href={`/plan/${planId}/e/${i.id}/share#outside`} className="row-link">
                  <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">
                    {i.label}
                    <span className="block text-[1.0625rem] text-ink-soft">
                      To {i.to.join(", ")}
                    </span>
                  </span>
                  <ChevronRight aria-hidden="true" className="chev size-5" />
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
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
