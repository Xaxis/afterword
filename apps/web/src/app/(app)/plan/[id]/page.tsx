import { essentials, progress, progressWords, SECTIONS, sections } from "@afterword/core";
import {
  ArrowRight,
  Bell,
  Camera,
  ChevronDown,
  ChevronRight,
  Circle,
  CircleCheck,
  CircleHelp,
  CircleMinus,
  ClipboardCheck,
  Download,
  Eye,
  HeartHandshake,
  History,
  Printer,
  Scale,
  Send,
  Trash2,
  Undo2,
  UserPlus,
} from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Email } from "@/components/Email";
import { Page } from "@/components/Page";
import { Problem } from "@/components/Problem";
import { Submit } from "@/components/Submit";
import { Avatar, ChapterIcon, Pill, ProgressBar } from "@/components/ui";
import { firstName, planTitle } from "@/server/plan/access";
import { listMembers, takeOverOffer } from "@/server/plan/circle";
import { countKinds, LOOK_AGAIN_DAYS, lastLooked, listItems, skipsOf } from "@/server/plan/items";
import { outsideSent } from "@/server/plan/letters";
import { notesWaiting } from "@/server/plan/notes";
import { pagePlan } from "@/server/plan/page";
import { readiness } from "@/server/plan/ready";
import { canConfirm, incapacityDates, waitingReport } from "@/server/plan/release";
import { pausedUntil } from "@/server/plan/safeguards";
import { type EntrySteps, entrySteps } from "@/server/plan/steps";
import { dateWords, ROLE_NAME } from "@/server/plan/words";
import { changeOfferEmail, offerPlan } from "./actions";
import { managingNow, takeBack } from "./release-actions";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Contents" };

/** The plan's front page: how far it has come, the next step, its chapters, and its circle. */
export default async function Contents({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{
    joined?: string;
    takenback?: string;
    problem?: string;
    rest?: string;
    yours?: string;
    offered?: string;
    managing?: string;
    readdressed?: string;
  }>;
}) {
  const { id } = await params;
  const sp = await searchParams;
  const { p } = await pagePlan(id);
  const [counts, skips, members, waiting, toCheck, all, legal, sentOutside] = await Promise.all([
    countKinds(p),
    skipsOf(p),
    listMembers(p),
    // The planner's visit has already stopped a report of their death: what's left waiting for
    // them is one that they can't manage, which they're asked about.
    p.isPlanner && p.state !== "none" ? null : waitingReport(p),
    notesWaiting(p),
    listItems(p, { includeDrafts: true }),
    p.role !== "trusted" && p.state !== "death" ? entrySteps(p) : Promise.resolve([]),
    p.isPlanner && p.state === "death" ? outsideSent(p) : Promise.resolve([]),
  ]);
  const offer = p.settingUp ? await takeOverOffer(p) : null;
  // Only once there's something to pass on: a first visit isn't the time for this.
  const ready = all.length ? await readiness(p) : null;
  const toDo = ready
    ? [
        !ready.executor && ready.toExecutor > 0 ? "executor" : null,
        ready.trusted < 2 ? "trusted" : null,
        ready.people > 0 && ready.nobody > 0 ? "nobody" : null,
      ].filter((x): x is "executor" | "trusted" | "nobody" => !!x)
    : [];
  // "Make it count", a few lines: each kind once, with the next step most of its entries share.
  const unfinished = legal.filter((l) => l.next);
  const byKind = new Map<string, EntrySteps[]>();
  for (const l of unfinished) byKind.set(l.kindKey, [...(byKind.get(l.kindKey) ?? []), l]);
  const legalRows = [...byKind.values()].map((entries) => {
    const counts = new Map<string, number>();
    for (const e of entries) counts.set(e.next!, (counts.get(e.next!) ?? 0) + 1);
    const [next, sharing] = [...counts.entries()].sort((a, b) => b[1] - a[1])[0]!;
    return { entries, next, sharing };
  });
  const drafts = all.filter((i) => i.status === "draft");
  // Entries nobody has changed or looked at in a year: worth a look again (NIA: review yearly).
  const lookAgainBefore = Date.now() - LOOK_AGAIN_DAYS * 86_400_000;
  const stale =
    p.isPlanner && p.state !== "death"
      ? all
          .filter((i) => i.status === "done" && lastLooked(i).getTime() < lookAgainBefore)
          .sort((a, b) => lastLooked(a).getTime() - lastLooked(b).getTime())
      : [];
  const tally = { counts, ...skips };
  const prog = progress(tally);
  const rows = sections(tally);
  const ess = essentials(tally);
  const owner = firstName(p.name);
  const canWrite = p.role !== "trusted" && p.state !== "death";
  const visibleRows =
    p.role === "trusted" || p.state === "death" ? rows.filter((r) => r.entries > 0) : rows;

  const paused = p.role === "helper" ? null : pausedUntil(p);
  // Someone said the planner can't manage: they're asked, never assumed, either way.
  const opened = p.isPlanner ? incapacityDates(p) : null;
  const ask =
    p.isPlanner && (opened || waiting?.kind === "incapacity")
      ? { opened, report: waiting?.kind === "incapacity" ? waiting : null }
      : null;
  const forCare = all.filter((i) => i.sharing.incapacity).length;
  const notices = (
    <>
      {p.state === "death" && !p.isPlanner ? (
        <section aria-labelledby="h-now" className="card card-pad mb-6">
          <h2 id="h-now" className="mb-2 flex items-center gap-3 text-h3">
            <span className="icon-chip" aria-hidden="true">
              <ClipboardCheck className="size-6" strokeWidth={1.75} />
            </span>
            What to do now
          </h2>
          <p className="mb-4">
            {p.member.executor ? `${owner} named you executor. ` : ""}A list built from {owner}'s
            plan, in the order the work comes: the funeral, the death certificates, each account.
            Anyone in the circle can take a task on, and everyone sees what's done.
          </p>
          <Link href={`/plan/${id}/after`} className="button">
            See what to do now
          </Link>
        </section>
      ) : null}
      {sp.yours && p.isPlanner ? (
        <div role="status" className="inset inset-ok mb-6 space-y-3 font-sans text-[1.1875rem]">
          <p>
            This is your plan now. Everything in it says who added it: look through it when you
            like, and change or remove anything.
          </p>
          <p>
            From now on you decide who sees each part, and who receives what. The people who helped
            set it up are still helpers; you can change that in your circle.
            {toDo.length
              ? " Below are the few things only you can decide, so your plan can reach your family."
              : ""}
          </p>
          {members.some((m) => m.status === "waiting") ? (
            <p>
              <Link href={`/plan/${id}/circle`}>
                Someone is waiting for your yes in your circle
              </Link>
              .
            </p>
          ) : null}
        </div>
      ) : null}
      {sp.joined && !p.isPlanner ? (
        <div role="status" className="inset inset-ok mb-6 space-y-3 font-sans text-[1.1875rem]">
          <p>
            Welcome. You're in {owner}'s circle now, as a {ROLE_NAME[p.role].toLowerCase()}
            {p.member.executor ? " and executor" : ""}.
          </p>
          {p.settingUp ? (
            <p>
              This plan is being set up for {owner}. Add what you know: when {owner} takes it over,
              it's {owner}'s to decide who sees each part.
            </p>
          ) : null}
          {p.role === "trusted" ? (
            <p>
              There's nothing you need to do now. If {owner} dies or can no longer manage, you'll be
              one of the people who confirm it, and then you'll see what {owner} chose for you.
            </p>
          ) : null}
          {p.settlingUntil ? (
            <p>
              Every new helper waits a week to see Money and property. You'll see what {owner} has
              shared there from {dateWords(p.settlingUntil)}.
            </p>
          ) : null}
        </div>
      ) : null}
      {paused ? (
        <p role="status" className="inset mb-6 font-sans text-[1.1875rem]">
          {p.isPlanner
            ? `Someone in your circle is looking out for you. Until ${dateWords(paused)}, changes that would give anyone more of your plan are paused. Nothing anyone can see has changed, and you can still remove people or make entries more private.`
            : `Until ${dateWords(paused)}, changes that would give anyone more of ${owner}'s plan are paused.`}
        </p>
      ) : null}
      {p.settlingUntil && !(sp.joined && !p.isPlanner) ? (
        <p role="status" className="inset mb-6 font-sans text-[1.1875rem]">
          Every new helper waits a week to see Money and property. You'll see what {owner} has
          shared there from {dateWords(p.settlingUntil)}.
        </p>
      ) : null}
      {p.stopped ? (
        <p role="status" className="inset inset-ok mb-6 font-sans text-[1.1875rem]">
          Someone told Afterword that you had died. Because you're here, we've stopped it, and told
          your circle. Nothing was passed on.
        </p>
      ) : null}
      {ask ? (
        <section aria-labelledby="h-managing" className="card card-pad border-press mb-6">
          <h2 id="h-managing" className="mb-2 flex items-center gap-3 text-h3">
            <span className="icon-chip" aria-hidden="true">
              <HeartHandshake className="size-6" strokeWidth={1.75} />
            </span>
            Are you managing your own affairs?
          </h2>
          {ask.report ? (
            <p className="mb-3">
              {ask.report.reporter.name} told Afterword on {dateWords(ask.report.createdAt)} that
              you might need help managing things for a while.{" "}
              {ask.report.releaseAt
                ? `From ${dateWords(ask.report.releaseAt)}, your helpers and your executor can see what you chose to open if you can't manage.`
                : "If one of your trusted contacts agrees, your helpers and your executor can see what you chose to open if you can't manage."}
            </p>
          ) : ask.opened ? (
            <p className="mb-3">
              Your trusted contacts told Afterword you might need help managing things for a while.
              So until {dateWords(ask.opened.ends)}, your helpers and your executor can see what you
              chose to open if you can't manage
              {forCare ? `: ${forCare === 1 ? "one entry" : `${forCare} entries`}` : ""}, such as
              bills, doctors and insurance. Nothing meant for after you die is open.
            </p>
          ) : null}
          <p className="mb-5">
            If you're glad of the help, you don't need to do anything. If you're managing on your
            own, it's yours to stop, and we'll tell your circle.
          </p>
          <form action={managingNow} className="mb-4">
            <input type="hidden" name="plan" value={id} />
            <Submit busy="One moment…">
              {ask.report ? "I'm managing: stop this" : "I'm managing: make it private again"}
            </Submit>
          </form>
          {ask.opened ? (
            <Link href={`/plan/${id}/activity`} className="font-sans text-[1.1875rem]">
              See what they've looked at
            </Link>
          ) : null}
        </section>
      ) : null}
      {sp.managing && p.isPlanner && !ask ? (
        <p role="status" className="inset inset-ok mb-6 font-sans text-[1.1875rem]">
          {sp.managing === "report"
            ? "Stopped. Nothing will be opened, and we've told your circle."
            : "It's private to you again, and we've told your circle."}
        </p>
      ) : null}
      {waiting && !p.isPlanner ? (
        <div role="status" className="inset inset-press mb-6">
          <p className="mb-3 font-sans text-[1.1875rem]">
            {waiting.reporter.name === "you" ? "You" : waiting.reporter.name} told Afterword that{" "}
            {owner} {waiting.kind === "death" ? "has died" : "can no longer manage"}.
          </p>
          <Link href={`/plan/${id}/report`} className="button button-secondary">
            {waiting.confirmer || waiting.reporter.name === "you"
              ? "See what happens next"
              : canConfirm(p)
                ? "Confirm it, or say it's a mistake"
                : "See it, or say it's a mistake"}
          </Link>
        </div>
      ) : null}
      {sp.rest && (p.isPlanner || p.settingUp) ? (
        <p role="status" className="inset inset-ok mb-6 font-sans text-[1.1875rem]">
          That's plenty for today. Everything you wrote is saved.
          {prog.next ? ` Next time, we'll pick up at ${prog.next.plural.toLowerCase()}.` : ""}
        </p>
      ) : null}
      {sp.takenback ? (
        <p role="status" className="inset inset-ok mb-6 font-sans text-[1.1875rem]">
          Your plan is yours again, private as it was, and we've told your circle.
        </p>
      ) : null}
      {sp.problem ? <Problem items={[{ message: sp.problem }]} /> : null}
      {p.state === "death" && p.isPlanner ? (
        <form action={takeBack} className="inset mb-6">
          <input type="hidden" name="plan" value={id} />
          <h2 className="text-h3 mb-2 font-serif">Afterword was told that you had died</h2>
          <p className="mb-4 font-sans text-[1.1875rem]">
            What you chose for each person was opened to them
            {p.plan.released_at ? <> on {dateWords(p.plan.released_at)}</> : null}. If you're
            reading this, it was a mistake. You can take your plan back: it becomes private to you
            again, and we tell your circle.
          </p>
          {sentOutside.length ? (
            <p className="mb-4 font-sans text-[1.1875rem]">
              {sentOutside.length === 1
                ? `Your letter to ${sentOutside[0]!.email} was already emailed, on ${dateWords(sentOutside[0]!.sentAt)}. We can't call it back, so you may want to get in touch yourself.`
                : `Your letters to ${sentOutside.map((x) => x.email).join(", ")} were already emailed, from ${dateWords(sentOutside[0]!.sentAt)}. We can't call them back, so you may want to get in touch with each of them yourself.`}
            </p>
          ) : null}
          <Submit busy="Taking it back…">It's me: take my plan back</Submit>
        </form>
      ) : null}
    </>
  );

  const lead =
    p.state === "death" && !p.isPlanner
      ? `${owner} wrote these down for the family, and chose these for you. Take your time: nothing in it will change.`
      : p.state === "incapacity" && !p.isPlanner
        ? `${owner} chose to open these to you while ${owner} can't manage. If ${owner} tells Afterword they're managing again, these become private again.`
        : p.role === "helper"
          ? `This is what ${owner} has shared with you so far. Add what you know: ${owner} decides who sees it.`
          : !p.isPlanner
            ? visibleRows.length
              ? `${owner} has shared these with everyone in the circle. The rest of the plan stays private for now.`
              : `${owner} hasn't shared anything with you yet. What ${owner} chose for you opens after ${owner} dies.`
            : null;

  return (
    <Page wide>
      <header className="mb-8">
        <p className="running mb-1">
          {p.isPlanner
            ? "Your plan"
            : p.settingUp
              ? `You're setting this up for ${owner}`
              : `${owner}'s plan, shared with you`}
        </p>
        <h1 className="text-h1">{planTitle(p.name)}</h1>
      </header>
      {notices}

      <div className="space-y-10">
        {offer ? (
          <section aria-labelledby="h-offer" className="card card-pad border-press">
            <h2 id="h-offer" className="mb-2 flex items-center gap-3 text-h3">
              <span className="icon-chip" aria-hidden="true">
                <HeartHandshake className="size-6" strokeWidth={1.75} />
              </span>
              {offer.sentAt ? `${owner} is invited to take it over` : `When ${owner} is ready`}
            </h2>
            {offer.sentAt ? (
              <p className="mb-4">
                {sp.offered ? "Sent. " : ""}We emailed {owner} at <Email address={offer.email} /> on{" "}
                {dateWords(offer.sentAt)}. When {owner} takes it over, it's {owner}'s to decide who
                sees each part, and who receives what. Until then, nothing in it is passed on.
              </p>
            ) : (
              <p className="mb-4">
                When you've written down what you know, invite {owner} to take the plan over. Then
                it's {owner}'s to decide who sees each part, and who receives what. Until then,
                nothing in it is passed on to anyone.
              </p>
            )}
            <form action={offerPlan}>
              <input type="hidden" name="plan" value={id} />
              {/* Secondary: filling the plan in is the page's one main thing to do. */}
              <Submit kind="secondary" busy="Sending…">
                {offer.sentAt ? "Send it again" : `Invite ${owner} to take it over`}
              </Submit>
            </form>
            {offer.sentAt ? null : (
              <p className="note mt-3">
                {sp.readdressed ? "Changed. " : ""}We'll email <Email address={offer.email} />. Or
                sit with {owner} and open the email together.
              </p>
            )}
            <details className="mt-4">
              <summary className="cursor-pointer font-sans text-[1.125rem]">
                Use a different address for {owner}
              </summary>
              <p className="mt-3 mb-4">
                It needs to be {owner}'s own. If anyone ever tells Afterword that {owner} has died
                and it isn't true, that address is how we reach {owner} to stop it. If {owner}{" "}
                doesn't have one, or shares one, you could set one up together first.
                {offer.sentAt ? " The invitation already sent will stop working." : ""}
              </p>
              <form action={changeOfferEmail}>
                <input type="hidden" name="plan" value={id} />
                <label htmlFor="f-offer-email" className="label">
                  {owner}'s email address
                </label>
                <div className="flex flex-col gap-3 sm:flex-row">
                  <input
                    id="f-offer-email"
                    name="email"
                    type="email"
                    autoComplete="off"
                    spellCheck={false}
                    required
                    className="input min-w-0 flex-1"
                  />
                  <Submit kind="secondary" busy="Saving…">
                    Use this address
                  </Submit>
                </div>
              </form>
            </details>
          </section>
        ) : null}
        <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_21rem]">
          {(p.isPlanner || p.settingUp) && p.state !== "death" ? (
            <section aria-labelledby="h-progress" className="card card-pad">
              <h2 id="h-progress" className="mb-1 font-serif text-[1.625rem] leading-tight">
                {progressWords(prog)}
              </h2>
              <p className="note mb-4">
                These are what families say they needed most. Do them in any order, a few at a time.
              </p>
              <ProgressBar done={prog.done} of={prog.of} label="Essentials in place" />
              {prog.next ? (
                <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-3">
                  <Link href={`/plan/${id}/next`} className="button button-phone-block">
                    {prog.done === 0
                      ? "Start with the first question"
                      : "Pick up where you left off"}
                    <ArrowRight aria-hidden="true" className="size-5" strokeWidth={2.5} />
                  </Link>
                  <p className="font-sans text-[1.125rem] text-ink-soft">
                    Next: {prog.next.plural.toLowerCase()}
                  </p>
                </div>
              ) : null}
            </section>
          ) : lead ? (
            <p className="text-lead font-serif">{lead}</p>
          ) : null}
          {p.isPlanner && p.state !== "death" && members.length === 1 ? (
            <section aria-labelledby="h-help" className="card card-pad">
              <h2 id="h-help" className="mb-2 flex items-center gap-3 text-h3">
                <span className="icon-chip" aria-hidden="true">
                  <UserPlus className="size-6" strokeWidth={1.75} />
                </span>
                Would someone like to help?
              </h2>
              <p className="note mb-4">
                Invite a son, daughter or friend to add what they know. You decide what they see.
              </p>
              <Link
                href={`/plan/${id}/circle/invite`}
                className="button button-secondary button-block"
              >
                Invite someone to help
              </Link>
            </section>
          ) : null}
          {canWrite ? (
            <section aria-labelledby="h-notes" className="card card-pad">
              <h2 id="h-notes" className="mb-2 flex items-center gap-3 text-h3">
                <span className="icon-chip" aria-hidden="true">
                  <Camera className="size-6" strokeWidth={1.75} />
                </span>
                Have notes already?
              </h2>
              <p className="note mb-4">
                Take a photo of them, or email them in. We read them and suggest entries for you to
                check.
              </p>
              <Link href={`/plan/${id}/notes`} className="button button-secondary button-block">
                Add notes
              </Link>
            </section>
          ) : null}
        </div>

        {ready && toDo.length ? (
          <section aria-labelledby="h-ready" className="card card-pad">
            <h2 id="h-ready" className="mb-2 flex items-center gap-3 text-h3">
              <span className="icon-chip" aria-hidden="true">
                <Send className="size-6" strokeWidth={1.75} />
              </span>
              Before your plan can reach your family
            </h2>
            <p className="note mb-4">Only you can decide these.</p>
            <ul className="list-none space-y-5 p-0">
              {toDo.includes("executor") ? (
                <li>
                  <p className="mb-2">
                    <strong>Choose your executor.</strong>{" "}
                    {ready.toExecutor === 1
                      ? "One entry is meant for your executor"
                      : `${ready.toExecutor} entries, like your accounts, are meant for your executor`}
                    , and nobody is marked yet, so after you die{" "}
                    {ready.toExecutor === 1 ? "it would" : "they would"} reach nobody.
                  </p>
                  {ready.willNames ? (
                    <Link href={`/plan/${id}/circle/${ready.willNames.memberId}`}>
                      Your will names {ready.willNames.name}: mark them as executor
                    </Link>
                  ) : ready.willExecutor ? (
                    <Link href={`/plan/${id}/circle/invite`}>
                      Your will names {ready.willExecutor}: invite them as your executor
                    </Link>
                  ) : ready.people ? (
                    <Link href={`/plan/${id}/circle`}>Choose your executor in your circle</Link>
                  ) : (
                    <Link href={`/plan/${id}/circle/invite`}>Invite your executor</Link>
                  )}
                </li>
              ) : null}
              {toDo.includes("trusted") ? (
                <li>
                  <p className="mb-2">
                    <strong>
                      {ready.trusted === 0
                        ? "Ask two people to be trusted contacts."
                        : "Ask one more person to be a trusted contact."}
                    </strong>{" "}
                    They confirm it if you die: one tells Afterword, another confirms.{" "}
                    {ready.trusted === 0
                      ? "With nobody to confirm it, your family would wait twice as long, and need an obituary or the funeral home's name."
                      : "With only one, your family would wait twice as long."}
                  </p>
                  <Link href={`/plan/${id}/circle/invite`}>Invite a trusted contact</Link>
                </li>
              ) : null}
              {toDo.includes("nobody") ? (
                <li>
                  <p className="mb-2">
                    <strong>
                      {ready.nobody === 1
                        ? "One entry would reach nobody"
                        : `${ready.nobody} entries would reach nobody`}{" "}
                      after you die.
                    </strong>{" "}
                    Choose who should receive {ready.nobody === 1 ? "it" : "them"}.
                  </p>
                  <Link href={`/plan/${id}/release#h-who`}>See what each person would receive</Link>
                </li>
              ) : null}
            </ul>
          </section>
        ) : null}
        {canWrite && (drafts.length || toCheck) ? (
          <section aria-labelledby="h-check" className="card card-pad">
            <h2 id="h-check" className="mb-3 flex items-center gap-3 text-h3">
              <span className="icon-chip" aria-hidden="true">
                <ClipboardCheck className="size-6" strokeWidth={1.75} />
              </span>
              Waiting for you to check
            </h2>
            <ul className="rows list-none p-0">
              {toCheck ? (
                <li>
                  <Link href={`/plan/${id}/notes`} className="row-link">
                    <span className="flex-1">
                      {toCheck === 1 ? "A note" : `${toCheck} notes`} read from a photo or email
                    </span>
                    <ChevronRight aria-hidden="true" className="chev size-5" />
                  </Link>
                </li>
              ) : null}
              {drafts.slice(0, 8).map((d) => (
                <li key={d.id}>
                  <Link href={`/plan/${id}/e/${d.id}`} className="row-link">
                    <span className="min-w-0 flex-1">
                      {d.title}
                      {d.title === d.kind.label ? null : (
                        <span className="text-ink-soft">, {d.kind.label.toLowerCase()}</span>
                      )}
                    </span>
                    <Pill tone="check">Needs checking</Pill>
                    <ChevronRight aria-hidden="true" className="chev size-5" />
                  </Link>
                </li>
              ))}
            </ul>
            {drafts.length > 8 ? (
              <p className="note mt-2">And {drafts.length - 8} more, marked in their chapters.</p>
            ) : null}
          </section>
        ) : null}

        <section aria-labelledby="h-contents">
          <h2 id="h-contents" className="text-h2 mb-4">
            Contents
          </h2>
          {visibleRows.length ? (
            <ol className="grid list-none gap-3 p-0 sm:grid-cols-2 sm:gap-4 xl:grid-cols-3">
              {visibleRows.map((r) => {
                const n = SECTIONS.findIndex((s) => s.key === r.key) + 1;
                // In words, and only what's true for this reader: someone who sees part of the
                // plan gets a count of what they can see, never "not started" for what is private.
                const done = r.essentialsDone === r.essentialsOf && r.essentialsOf > 0;
                const status = !p.isPlanner
                  ? r.entries
                    ? `${r.entries} ${r.entries === 1 ? "entry" : "entries"}`
                    : ""
                  : done
                    ? "Done"
                    : r.entries > 0 || r.essentialsDone > 0
                      ? "Started"
                      : "";
                return (
                  <li key={r.key} className="h-full">
                    <Link
                      href={`/plan/${id}/s/${r.key}`}
                      className="card card-link flex h-full gap-4 p-4 sm:flex-col sm:p-5"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <ChapterIcon section={r.key} />
                        {status ? (
                          <span className="hidden sm:inline-flex">
                            <Pill
                              tone={!p.isPlanner ? "plain" : status === "Done" ? "done" : "started"}
                            >
                              {status}
                            </Pill>
                          </span>
                        ) : null}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-[1rem] font-semibold text-ink-soft">Chapter {n}</p>
                        <p className="text-[1.25rem] font-bold leading-snug tracking-[-0.005em]">
                          {r.title}
                        </p>
                        <p className="note mt-1 max-sm:hidden">
                          {p.isPlanner ? r.intro : r.introOf.replaceAll("{name}", owner)}
                        </p>
                        {p.isPlanner && r.essentialsOf > 0 ? (
                          <div className="mt-4 hidden sm:block">
                            <ProgressBar
                              done={r.essentialsDone}
                              of={r.essentialsOf}
                              label={`Essentials in ${r.title}`}
                              thin
                            />
                            <p className="mt-1.5 text-[1rem] text-ink-soft">
                              {r.essentialsDone} of {r.essentialsOf}{" "}
                              {r.essentialsOf === 1 ? "essential" : "essentials"}
                            </p>
                          </div>
                        ) : null}
                        {status ? (
                          <span className="mt-2 inline-flex sm:hidden">
                            <Pill
                              tone={!p.isPlanner ? "plain" : status === "Done" ? "done" : "started"}
                            >
                              {status}
                            </Pill>
                          </span>
                        ) : null}
                      </div>
                      <ChevronRight
                        aria-hidden="true"
                        className="size-6 shrink-0 self-center text-ink-soft sm:hidden"
                      />
                    </Link>
                  </li>
                );
              })}
            </ol>
          ) : (
            <p className="note">Nothing has been shared with you yet.</p>
          )}
        </section>

        {stale.length ? (
          <section aria-labelledby="h-again" className="card card-pad">
            <h2 id="h-again" className="mb-1 flex items-center gap-3 text-h2">
              <span className="icon-chip" aria-hidden="true">
                <History className="size-6" strokeWidth={1.75} />
              </span>
              Worth a look again
            </h2>
            <p className="note mb-4">
              Nobody has changed or looked at these for a year. Things change: open each one, and if
              it's still right, say so.
            </p>
            <ul className="rows list-none p-0">
              {stale.slice(0, 6).map((i) => (
                <li key={i.id}>
                  <Link href={`/plan/${id}/e/${i.id}`} className="row-link">
                    <span className="min-w-0 flex-1">
                      <span className="block font-semibold">
                        {i.title === i.kind.label ? i.kind.label : `${i.kind.label}: ${i.title}`}
                      </span>
                      <span className="block text-[1.0625rem] text-ink-soft">
                        Last looked at {dateWords(lastLooked(i))}
                      </span>
                    </span>
                    <ChevronRight aria-hidden="true" className="chev size-5" />
                  </Link>
                </li>
              ))}
            </ul>
            {stale.length > 6 ? (
              <p className="note mt-2">And {stale.length - 6} more, in their chapters.</p>
            ) : null}
          </section>
        ) : null}

        {legalRows.length ? (
          <section aria-labelledby="h-legal" className="card card-pad">
            <h2 id="h-legal" className="mb-1 flex items-center gap-3 text-h2">
              <span className="icon-chip" aria-hidden="true">
                <Scale className="size-6" strokeWidth={1.75} />
              </span>
              Make it count
            </h2>
            <p className="note mb-4">
              What turns an entry into something that counts outside Afterword: signing, filing or a
              company's own form. {legal.length - unfinished.length} of {legal.length}{" "}
              {legal.length === 1 ? "entry has" : "entries have"} every step done.
            </p>
            <ul className="rows list-none p-0">
              {legalRows.slice(0, 5).map(({ entries, next, sharing }) => {
                const one = entries.length === 1 ? entries[0]! : null;
                return (
                  <li key={entries[0]!.kindKey}>
                    <Link
                      href={
                        one
                          ? `/plan/${id}/e/${one.itemId}#count`
                          : `/plan/${id}/count#k-${entries[0]!.kindKey}`
                      }
                      className="row-link"
                    >
                      <span className="min-w-0 flex-1">
                        <span className="block font-semibold">
                          {one
                            ? one.title === one.kind
                              ? one.kind
                              : `${one.kind}: ${one.title}`
                            : `${entries[0]!.plural} (${entries.length})`}
                        </span>
                        <span className="block text-[1.0625rem] text-ink-soft">
                          {one
                            ? "Next"
                            : sharing === entries.length
                              ? "Next for each"
                              : `Next for ${sharing} of them`}
                          : {next}
                        </span>
                      </span>
                      <ChevronRight aria-hidden="true" className="chev size-5" />
                    </Link>
                  </li>
                );
              })}
            </ul>
            <Link
              href={`/plan/${id}/count`}
              className="button button-secondary button-phone-block mt-4"
            >
              {legalRows.length > 5
                ? `See all ${unfinished.length} that need a step`
                : "See every step"}
              <ArrowRight aria-hidden="true" className="size-5" strokeWidth={2.5} />
            </Link>
          </section>
        ) : null}

        {p.isPlanner || p.settingUp ? <Essentials planId={id} ess={ess} /> : null}

        <div className="grid items-start gap-6 md:grid-cols-2">
          <section aria-labelledby="h-circle" className="card card-pad">
            <h2 id="h-circle" className="mb-1 text-h3">
              {p.isPlanner ? "Your circle" : `${owner}'s circle`}
            </h2>
            <p className="note mb-3">
              {p.isPlanner
                ? "The people who help you now, and who receive what you chose for them after you die."
                : p.state === "death"
                  ? `The people ${owner} chose, each for their own part of the plan.`
                  : `The people who help ${owner} now, and who receive what ${owner} chose for them.`}
            </p>
            <ul className="mb-4 list-none space-y-3 p-0">
              {members.map((m) => (
                <li key={m.id} className="flex items-center gap-3 font-sans">
                  <Avatar name={m.name} />
                  <span className="min-w-0 text-[1.125rem] leading-snug">
                    <span className="block font-semibold">
                      {m.name}
                      {m.isYou ? " (you)" : ""}
                    </span>
                    <span className="block text-[1.0625rem] text-ink-soft">
                      {ROLE_NAME[m.role]}
                      {m.executor ? " and executor" : ""}
                      {m.status === "invited"
                        ? ", invited"
                        : m.status === "waiting"
                          ? ", waiting for a yes"
                          : ""}
                    </span>
                  </span>
                </li>
              ))}
            </ul>
            {(p.isPlanner && members.length === 1) || p.settingUp ? (
              <Link
                href={`/plan/${id}/circle/invite`}
                className="button button-secondary button-block"
              >
                {p.settingUp ? "Invite someone to help" : "Invite someone"}
              </Link>
            ) : (
              <Link href={`/plan/${id}/circle`} className="button button-secondary button-block">
                {p.isPlanner ? "Change your circle" : "See the circle"}
              </Link>
            )}
          </section>
          <section aria-labelledby="h-more" className="card card-pad">
            <h2 id="h-more" className="mb-2 text-h3">
              More
            </h2>
            <ul className="rows list-none p-0">
              {p.isPlanner || all.length ? (
                <>
                  <li>
                    <Link href={`/plan/${id}/print`} className="row-link">
                      <Printer aria-hidden="true" className="size-5 shrink-0 text-press" />
                      Print it, or save a PDF
                      <ChevronRight aria-hidden="true" className="chev size-5" />
                    </Link>
                  </li>
                  <li>
                    {/* A plain link: the browser saves the file, no page in between. */}
                    <a href={`/plan/${id}/download`} className="row-link">
                      <Download aria-hidden="true" className="size-5 shrink-0 text-press" />
                      {p.isPlanner ? "Download everything" : "Download what you can see"}
                    </a>
                  </li>
                </>
              ) : null}
              {p.isPlanner ? (
                <>
                  <li>
                    <Link href={`/plan/${id}/release`} className="row-link">
                      <Send aria-hidden="true" className="size-5 shrink-0 text-press" />
                      How your plan is passed on
                      <ChevronRight aria-hidden="true" className="chev size-5" />
                    </Link>
                  </li>
                  <li>
                    <Link href={`/plan/${id}/activity`} className="row-link">
                      <Eye aria-hidden="true" className="size-5 shrink-0 text-press" />
                      What others have done
                      <ChevronRight aria-hidden="true" className="chev size-5" />
                    </Link>
                  </li>
                </>
              ) : null}
              {canWrite ? (
                <li>
                  <Link href={`/plan/${id}/removed`} className="row-link">
                    <Undo2 aria-hidden="true" className="size-5 shrink-0 text-press" />
                    Removed in the last 30 days
                    <ChevronRight aria-hidden="true" className="chev size-5" />
                  </Link>
                </li>
              ) : null}
              {p.role === "trusted" && p.state !== "death" && !waiting ? (
                <li>
                  <Link href={`/plan/${id}/worried`} className="row-link">
                    <HeartHandshake aria-hidden="true" className="size-5 shrink-0 text-press" />
                    {paused ? "Changes are paused" : `I'm worried about ${owner}`}
                    <ChevronRight aria-hidden="true" className="chev size-5" />
                  </Link>
                </li>
              ) : null}
              {!p.isPlanner && !p.settingUp && p.state !== "death" && !waiting ? (
                <li>
                  <Link href={`/plan/${id}/report`} className="row-link">
                    <Bell aria-hidden="true" className="size-5 shrink-0 text-press" />
                    Tell Afterword that {owner} has died or can no longer manage
                    <ChevronRight aria-hidden="true" className="chev size-5" />
                  </Link>
                </li>
              ) : null}
              {p.isPlanner && p.state !== "death" ? (
                <li>
                  <Link href={`/plan/${id}/delete`} className="row-link text-oxblood">
                    <Trash2 aria-hidden="true" className="size-5 shrink-0" />
                    Delete this plan
                    <ChevronRight aria-hidden="true" className="chev size-5" />
                  </Link>
                </li>
              ) : null}
            </ul>
            <p className="note mt-3 border-t border-rule pt-3">
              Last changed on {dateWords(p.plan.updated_at)}.
            </p>
          </section>
        </div>
      </div>
    </Page>
  );
}

/**
 * The 25 essentials as a checklist, folded away until opened: the chapters above already count
 * them, and on a phone the whole list was most of the page.
 */
function Essentials({ planId, ess }: { planId: string; ess: ReturnType<typeof essentials> }) {
  const n = (state: string) => ess.filter((e) => e.state === state).length;
  const parts = [
    `${n("done")} in place`,
    n("unsure") ? `${n("unsure")} not sure yet` : "",
    n("skipped") ? `${n("skipped")} ${n("skipped") === 1 ? "doesn't" : "don't"} apply` : "",
  ].filter(Boolean);
  return (
    <details className="group card card-pad">
      <summary className="flex cursor-pointer list-none flex-wrap items-center gap-x-6 gap-y-3 [&::-webkit-details-marker]:hidden">
        <span className="min-w-0 flex-1">
          <h2 className="text-h2 mb-1">The essentials</h2>
          <span className="note block">
            If someone only does a little, these are what families say they needed most.{" "}
            {parts.join(", ")}.
          </span>
        </span>
        <span className="button button-secondary max-sm:w-full">
          <span className="group-open:hidden">See all {ess.length}</span>
          <span className="hidden group-open:inline">Hide the list</span>
          <ChevronDown
            aria-hidden="true"
            className="size-5 transition-transform group-open:rotate-180"
            strokeWidth={2.5}
          />
        </span>
      </summary>
      <ul className="mt-4 grid list-none gap-x-6 border-t border-rule p-0 pt-2 sm:grid-cols-2 xl:grid-cols-3">
        {ess.map((e) => (
          <li key={e.kind.key}>
            <Link href={`/plan/${planId}/s/${e.kind.section}#k-${e.kind.key}`} className="row-link">
              {e.state === "done" ? (
                <CircleCheck
                  aria-hidden="true"
                  className="size-6 shrink-0 text-sage"
                  strokeWidth={2.25}
                />
              ) : e.state === "skipped" ? (
                <CircleMinus
                  aria-hidden="true"
                  className="size-6 shrink-0 text-ink-soft"
                  strokeWidth={2}
                />
              ) : e.state === "unsure" ? (
                <CircleHelp
                  aria-hidden="true"
                  className="size-6 shrink-0 text-amber"
                  strokeWidth={2}
                />
              ) : (
                <Circle aria-hidden="true" className="size-6 shrink-0 text-line" strokeWidth={2} />
              )}
              <span className="min-w-0 flex-1">
                {e.kind.plural}
                {e.state === "done" ? (
                  <span className="sr-only">, done</span>
                ) : e.state === "skipped" ? (
                  <span className="block text-[1.0625rem] text-ink-soft">Doesn't apply</span>
                ) : e.state === "unsure" ? (
                  <span className="block text-[1.0625rem] text-ink-soft">
                    Not sure yet: to find out
                  </span>
                ) : null}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </details>
  );
}
