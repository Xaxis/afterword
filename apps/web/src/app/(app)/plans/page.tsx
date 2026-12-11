import { BookOpen, ChevronRight, HeartHandshake } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Page } from "@/components/Page";
import { Submit } from "@/components/Submit";
import { Avatar } from "@/components/ui";
import { requireViewer } from "@/server/auth/viewer";
import { listPlans, waitingInvitations } from "@/server/plan/access";
import { ROLE_NAME } from "@/server/plan/words";
import { acceptFromList } from "./actions";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Your plans" };

/** Where signing in lands. Someone with just their own plan goes straight into it. */
export default async function Plans({
  searchParams,
}: {
  searchParams: Promise<{ left?: string; stay?: string; deleted?: string; recovered?: string }>;
}) {
  const sp = await searchParams;
  const viewer = await requireViewer("/plans");
  const [plans, invitations] = await Promise.all([
    listPlans(viewer.user.id),
    waitingInvitations(viewer.user.id),
  ]);
  if (
    plans.length === 1 &&
    invitations.length === 0 &&
    !sp.left &&
    !sp.stay &&
    !sp.deleted &&
    !sp.recovered
  )
    redirect(`/plan/${plans[0]!.id}`);
  // Someone new, with no plan and nobody waiting for them: straight to starting their own.
  if (!plans.length && !invitations.length && !sp.left && !sp.stay && !sp.deleted)
    redirect("/plans/new");
  const own = plans.find((p) => p.role === "planner");
  const others = plans.filter((p) => p.role !== "planner");

  return (
    <Page>
      {sp.recovered ? (
        <div role="status" className="inset inset-ok mb-8 font-sans text-[1.1875rem]">
          <p className="mb-3">
            You're back in. Your account now uses {viewer.user.email}, and every other device was
            signed out.
          </p>
          <p>
            Your recovery sheet has been used, so it won't work again.{" "}
            <Link href="/settings#recovery">Make a new one in Settings</Link>.
          </p>
        </div>
      ) : null}
      {sp.left || sp.deleted ? (
        <p role="status" className="inset mb-10 font-sans text-[1.1875rem]">
          {sp.deleted
            ? "Your plan has been deleted, and we've told your circle."
            : "You've left that circle."}
        </p>
      ) : null}
      <h1 className="text-h1 mb-8">{plans.length ? "Your plans" : "Welcome to Afterword"}</h1>

      {invitations.length ? (
        <section aria-labelledby="inv" className="mb-12">
          <h2 id="inv" className="text-h2 mb-4">
            Invitations waiting for you
          </h2>
          <ul className="list-none space-y-3 p-0">
            {invitations.map((i) => (
              <li
                key={i.memberId}
                className="card flex flex-wrap items-center justify-between gap-4 p-5"
              >
                <span>
                  <span className="font-serif text-[1.3125rem]">{i.title}</span>
                  <span className="block font-sans text-[1.0625rem] text-ink-soft">
                    {i.role === "planner"
                      ? "Started for you, to take over"
                      : `as a ${ROLE_NAME[i.role].toLowerCase()}`}
                  </span>
                </span>
                <form action={acceptFromList}>
                  <input type="hidden" name="member" value={i.memberId} />
                  <input type="hidden" name="role" value={i.role} />
                  <Submit busy="Opening…">
                    {i.role === "planner" ? "Take over my plan" : "Accept"}
                  </Submit>
                </form>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {own ? (
        <section aria-labelledby="own" className="mb-12">
          <h2 id="own" className="text-h2 mb-4">
            Your own plan
          </h2>
          <Link href={`/plan/${own.id}`} className="card card-link flex items-center gap-4 p-5">
            <span className="icon-chip icon-chip-lg" aria-hidden="true">
              <BookOpen className="size-7" strokeWidth={1.75} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block font-serif text-[1.5rem] leading-snug">{own.title}</span>
              <span className="block font-sans text-[1.0625rem] text-ink-soft">Open your plan</span>
            </span>
            <ChevronRight aria-hidden="true" className="size-6 shrink-0 text-ink-soft" />
          </Link>
        </section>
      ) : (
        <section aria-labelledby="start" className="card card-pad mb-12">
          <h2 id="start" className="text-h2 mb-3">
            {others.length ? "Your own plan" : "Start your plan"}
          </h2>
          <p className="mb-6 max-w-[32em]">
            A plan is where you gather what your family will need one day: your wishes, where your
            papers are, your accounts, and letters to the people you love. You can do a little at a
            time.
          </p>
          <Link href="/plans/new" className="button">
            Start your plan
          </Link>
        </section>
      )}

      {others.length ? (
        <section aria-labelledby="others" className="mb-12">
          <h2 id="others" className="text-h2 mb-4">
            Plans you help with
          </h2>
          <ul className="list-none space-y-3 p-0">
            {others.map((p) => (
              <li key={p.id}>
                <Link href={`/plan/${p.id}`} className="card card-link flex items-center gap-4 p-5">
                  <Avatar name={p.name} />
                  <span className="min-w-0 flex-1">
                    <span className="block font-serif text-[1.375rem] leading-snug">{p.title}</span>
                    <span className="block font-sans text-[1.0625rem] text-ink-soft">
                      {p.settingUp
                        ? `You're setting it up for ${p.name.split(/\s+/)[0]}`
                        : `You're a ${ROLE_NAME[p.role].toLowerCase()}${p.executor ? " and executor" : ""}${p.state === "death" ? ". It has been passed on" : ""}`}
                    </span>
                  </span>
                  <ChevronRight aria-hidden="true" className="size-6 shrink-0 text-ink-soft" />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <p className="mb-10">
        <Link href="/plans/new?for=someone" className="button button-secondary">
          <HeartHandshake aria-hidden="true" className="size-5" />
          Start a plan for someone else
        </Link>
      </p>

      {!own && !others.length && !invitations.length ? (
        <p className="note">
          If someone has asked you to help with their plan, look for their invitation in your email.
          It will open here once you accept.
        </p>
      ) : null}
    </Page>
  );
}
