import { Pencil, UserPlus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { BackLink } from "@/components/BackLink";
import { Email } from "@/components/Email";
import { Page } from "@/components/Page";
import { Problem } from "@/components/Problem";
import { Submit } from "@/components/Submit";
import { Avatar, Pill } from "@/components/ui";
import { firstName } from "@/server/plan/access";
import { listMembers } from "@/server/plan/circle";
import { pagePlan } from "@/server/plan/page";
import { dateWords, ROLE_NAME, roleMeans } from "@/server/plan/words";
import { circleAction } from "../actions";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Circle" };

const NOTES: Record<string, string> = {
  invited:
    "Invitation sent. They'll get an email with a link. It helps to tell them it's coming, so they know it's really from you.",
  approved: "Done. They've been sent an invitation.",
  declined: "Done. They won't be invited.",
  removed: "Done. They can no longer open the plan.",
  resent: "A new invitation is on its way. The old link no longer works.",
  changed: "Saved.",
};

/** What each circle action says while it works. */
const BUSY: Record<string, string> = {
  approve: "Letting them in…",
  decline: "Saying no…",
  resend: "Sending it again…",
  remove: "Removing…",
  leave: "Leaving…",
};

function Act({
  planId,
  memberId,
  what,
  children,
  kind = "link",
}: {
  planId: string;
  memberId: string;
  what: string;
  children: React.ReactNode;
  kind?: "link" | "link-warning" | "primary" | "secondary";
}) {
  return (
    <form action={circleAction}>
      <input type="hidden" name="plan" value={planId} />
      <input type="hidden" name="member" value={memberId} />
      <input type="hidden" name="what" value={what} />
      <Submit kind={kind} busy={BUSY[what] ?? "Saving…"}>
        {children}
      </Submit>
    </form>
  );
}

export default async function Circle({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const { id } = await params;
  const sp = await searchParams;
  const { p, viewer } = await pagePlan(id, `/plan/${id}/circle`);
  const members = await listMembers(p);
  const owner = firstName(p.name);
  const waiting = members.filter((m) => m.status === "waiting");
  const others = members.filter((m) => m.status !== "waiting");
  const note = Object.keys(NOTES).find((k) => sp[k]);
  const canInvite = p.role !== "trusted" && p.state !== "death";
  const here = `/plan/${id}/circle`;

  return (
    <Page>
      <BackLink href={`/plan/${id}`}>Contents</BackLink>
      {sp.problem ? <Problem items={[{ message: sp.problem }]} /> : null}
      {note ? (
        <p role="status" className="inset mb-10 font-sans text-[1.1875rem]">
          {note === "invited" && !p.isPlanner
            ? `Thank you. ${owner} will be asked first, and nobody is invited until ${owner} says yes.`
            : NOTES[note]}
        </p>
      ) : null}
      <h1 className="text-h1 mb-4">{p.isPlanner ? "Your circle" : `${owner}'s circle`}</h1>
      <p className="text-lead mb-8 font-serif">
        {p.isPlanner
          ? "The people who help you now, and who receive what you've chosen for them after you die. Only you decide who is here and what they see."
          : p.settingUp
            ? `You're setting this plan up for ${owner}. Anyone you invite as a helper can add to it with you. A trusted contact, who confirms a death and receives what ${owner} chose, waits until ${owner} takes the plan over and says yes.`
            : `The people ${owner} has asked to help now, and to receive what ${owner} chose for them after ${owner} dies. ${owner} decides who is here and what they see.`}
      </p>

      {p.isPlanner && !viewer.fresh && canInvite ? (
        <div className="inset mb-10">
          <p className="mb-4">
            Before you invite or remove anyone, we'll ask you to confirm it's you. It keeps your
            plan safe if someone else ever picks up your phone.
          </p>
          <Link
            href={`/signin?again=1&next=${encodeURIComponent(here)}`}
            className="button button-secondary"
          >
            Confirm it's me
          </Link>
        </div>
      ) : null}

      {p.isPlanner && waiting.length ? (
        <section aria-labelledby="waiting" className="mb-12">
          <h2 id="waiting" className="text-h2 mb-2">
            Waiting for your yes
          </h2>
          <p className="note mb-4">
            A helper asked to add these people. Nothing happens unless you say yes.
          </p>
          <ul className="list-none space-y-3 p-0">
            {waiting.map((m) => (
              <li key={m.id} className="card card-pad">
                <p className="font-serif text-[1.25rem]">
                  {m.name}{" "}
                  <span className="font-sans text-[1.0625rem] text-ink-soft">({m.email})</span>
                </p>
                <p className="mb-3 font-sans text-[1.125rem] text-ink-soft">
                  As a {ROLE_NAME[m.role].toLowerCase()}. Asked on {dateWords(m.createdAt)}.
                </p>
                <div className="flex flex-wrap gap-4">
                  <Act planId={id} memberId={m.id} what="approve" kind="primary">
                    Yes, invite {firstName(m.name)}
                  </Act>
                  <Act planId={id} memberId={m.id} what="decline" kind="secondary">
                    No
                  </Act>
                </div>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section aria-labelledby="people" className="mb-12">
        <h2 id="people" className="sr-only">
          People
        </h2>
        <ul className="list-none space-y-4 p-0">
          {others.map((m) => (
            <li key={m.id} className="card card-pad flex gap-4">
              <Avatar name={m.name} />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
                  <p className="font-serif text-[1.375rem] leading-snug">
                    {m.name}
                    {m.isYou ? (
                      <span className="font-sans text-[1.0625rem] text-ink-soft"> (you)</span>
                    ) : null}
                  </p>
                  <span className="flex flex-wrap gap-2">
                    <Pill tone={m.role === "planner" ? "check" : "plain"}>{ROLE_NAME[m.role]}</Pill>
                    {m.executor ? <Pill tone="done">Executor</Pill> : null}
                    {m.status === "invited" ? <Pill tone="started">Invited</Pill> : null}
                  </span>
                </div>
                {m.relationship ? (
                  <p className="font-sans text-[1.125rem]">
                    {/* "my daughter" is the planner's word: to anyone else it's "June's daughter". */}
                    {p.isPlanner ? m.relationship : m.relationship.replace(/^my\b/i, `${owner}'s`)}
                  </p>
                ) : null}
                {m.email ? (
                  <p className="font-sans text-[1.125rem] text-ink-soft">
                    <Email address={m.email} />
                  </p>
                ) : null}
                <p className="note mt-2">
                  {m.role === "planner" && m.status !== "joined"
                    ? `It's ${owner}'s plan. ${owner} hasn't taken it over yet.`
                    : m.status === "joined"
                      ? roleMeans(m.role, p.isPlanner ? undefined : owner)
                      : m.status === "invited"
                        ? "Invited. They haven't accepted yet."
                        : "The invitation ran out before they accepted."}
                </p>
                {p.isPlanner && !m.isYou && p.state !== "death" ? (
                  <div className="mt-4 flex flex-wrap gap-2">
                    <Link href={`/plan/${id}/circle/${m.id}`} className="link-button">
                      <Pencil aria-hidden="true" className="size-4" strokeWidth={2.25} />
                      Change<span className="sr-only"> {m.name}</span>
                    </Link>
                    {m.status !== "joined" ? (
                      <Act planId={id} memberId={m.id} what="resend">
                        Send the invitation again
                      </Act>
                    ) : null}
                    <Act planId={id} memberId={m.id} what="remove" kind="link-warning">
                      Remove from the circle
                    </Act>
                  </div>
                ) : null}
              </div>
            </li>
          ))}
        </ul>
      </section>

      {canInvite ? (
        <p className="mb-12">
          <Link href={`/plan/${id}/circle/invite`} className="button">
            <UserPlus aria-hidden="true" className="size-5" strokeWidth={2.25} />
            {p.isPlanner
              ? "Invite someone"
              : p.settingUp
                ? "Invite someone to help"
                : `Suggest someone to ${owner}`}
          </Link>
        </p>
      ) : null}

      <section aria-labelledby="roles" className="inset mb-12">
        <h2 id="roles" className="mb-3 font-serif text-[1.375rem] font-bold">
          What each person can do
        </h2>
        <dl>
          {(["helper", "trusted"] as const).map((r) => (
            <div key={r} className="mb-3">
              <dt className="font-sans font-bold">{ROLE_NAME[r]}</dt>
              <dd>{roleMeans(r, p.isPlanner ? undefined : owner)}</dd>
            </div>
          ))}
          <div>
            <dt className="font-sans font-bold">Executor</dt>
            <dd>
              Anyone can also be marked as executor: the person who will settle things. Some entries
              go only to the executor.
            </dd>
          </div>
        </dl>
      </section>

      {!p.isPlanner ? (
        <Act planId={id} memberId={p.member.id} what="leave" kind="link-warning">
          Leave {owner}'s circle
        </Act>
      ) : null}
    </Page>
  );
}
