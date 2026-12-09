import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Page } from "@/components/Page";
import { Submit } from "@/components/Submit";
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
  searchParams: Promise<{ left?: string; stay?: string; deleted?: string }>;
}) {
  const sp = await searchParams;
  const viewer = await requireViewer("/plans");
  const [plans, invitations] = await Promise.all([
    listPlans(viewer.user.id),
    waitingInvitations(viewer.user.id),
  ]);
  if (plans.length === 1 && invitations.length === 0 && !sp.left && !sp.stay && !sp.deleted)
    redirect(`/plan/${plans[0]!.id}`);
  const own = plans.find((p) => p.role === "planner");
  const others = plans.filter((p) => p.role !== "planner");

  return (
    <Page>
      {sp.left || sp.deleted ? (
        <p role="status" className="inset mb-10 font-sans text-[1.1875rem]">
          {sp.deleted
            ? "Your plan has been deleted, and we've told your circle."
            : "You've left that circle."}
        </p>
      ) : null}
      <h1 className="text-h1 mb-4">{plans.length ? "Your plans" : "Welcome to Afterword"}</h1>
      <hr className="chapter-rule mb-8" />

      {invitations.length ? (
        <section aria-labelledby="inv" className="mb-12">
          <h2 id="inv" className="text-h2 mb-4">
            Invitations waiting for you
          </h2>
          <ul className="list-none border-t border-rule p-0">
            {invitations.map((i) => (
              <li
                key={i.memberId}
                className="flex flex-wrap items-center justify-between gap-4 border-b border-rule py-4"
              >
                <span>
                  <span className="font-serif text-[1.3125rem]">{i.title}</span>
                  <span className="block font-sans text-[1.0625rem] text-ink-soft">
                    as a {ROLE_NAME[i.role].toLowerCase()}
                  </span>
                </span>
                <form action={acceptFromList}>
                  <input type="hidden" name="member" value={i.memberId} />
                  <Submit busy="Joining…">Accept</Submit>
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
          <p>
            <Link href={`/plan/${own.id}`} className="font-serif text-[1.375rem]">
              {own.title}
            </Link>
          </p>
        </section>
      ) : (
        <section aria-labelledby="start" className="mb-12">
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
          <ul className="list-none border-t border-rule p-0">
            {others.map((p) => (
              <li key={p.id} className="border-b border-rule">
                <Link
                  href={`/plan/${p.id}`}
                  className="flex min-h-[3.5rem] items-center justify-between gap-4 py-3 text-ink"
                >
                  <span className="font-serif text-[1.3125rem]">{p.title}</span>
                  <span className="font-sans text-[1.0625rem] font-semibold text-ink-soft">
                    {ROLE_NAME[p.role]}
                    {p.executor ? ", executor" : ""}
                    {p.state === "death" ? ", passed on" : ""}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {!own && !others.length && !invitations.length ? (
        <p className="note">
          If someone has asked you to help with their plan, look for their invitation in your email.
          It will open here once you accept.
        </p>
      ) : null}
    </Page>
  );
}
