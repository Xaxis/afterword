import type { Metadata } from "next";
import Link from "next/link";
import { Email } from "@/components/Email";
import { Page } from "@/components/Page";
import { Problem } from "@/components/Problem";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { Submit } from "@/components/Submit";
import { getViewer } from "@/server/auth/viewer";
import { firstName, planTitle } from "@/server/plan/access";
import { readInvitation } from "@/server/plan/circle";
import { roleForInvitee } from "@/server/plan/words";
import { accept } from "./actions";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Invitation", robots: { index: false } };

export default async function InvitePage({
  params,
  searchParams,
}: {
  params: Promise<{ token: string }>;
  searchParams: Promise<{ problem?: string }>;
}) {
  const { token } = await params;
  const sp = await searchParams;
  const [inv, viewer] = await Promise.all([readInvitation(token), getViewer()]);
  const here = `/invite/${token}`;

  let body: React.ReactNode;
  if (!inv) {
    body = (
      <>
        <h1 className="text-h1 mb-6">This invitation can't be used</h1>
        <p className="mb-8">
          It may have been accepted already, or taken back, or a newer invitation was sent. If
          you've already accepted, sign in to see the plan. Otherwise, ask the person who invited
          you to send it again.
        </p>
        <Link href="/signin" className="button">
          Sign in
        </Link>
      </>
    );
  } else {
    const owner = firstName(inv.planName);
    const right = viewer && viewer.user.email === inv.email;
    body = (
      <>
        <p className="running mb-2">An invitation</p>
        <h1 className="text-h1 mb-6">
          {inv.role === "planner"
            ? `${inv.inviter} has started a plan for you`
            : inv.role === "helper"
              ? `${inv.inviter} has asked you to help with ${planTitle(inv.planName)}`
              : `${inv.inviter} has asked you to be a trusted contact for ${planTitle(inv.planName)}`}
        </h1>
        {inv.role === "planner" ? (
          <div className="mb-10 space-y-4">
            <p className="text-lead font-serif">
              {inv.inviter} has been writing down what your family will need one day: your wishes,
              where your papers are, the people to call. It's your plan, in your name.
            </p>
            <p>
              Nothing in it is passed on to anyone until you take it over. Then you decide who sees
              each part, and who receives what after you die. You can change or remove anything.
            </p>
          </div>
        ) : (
          <>
            <p className="text-lead mb-6 font-serif">
              Afterword is where {owner} is gathering what family will need one day: wishes,
              documents, accounts and letters.
            </p>
            <dl className="mb-10">
              <dt className="font-sans font-bold">
                You'd be {inv.role === "helper" ? "a helper" : "a trusted contact"}
                {inv.executor ? ", and the executor" : ""}
              </dt>
              <dd>{roleForInvitee(inv.role === "helper" ? "helper" : "trusted", owner)}</dd>
            </dl>
          </>
        )}
        {inv.expired ? (
          <div className="problem">
            <h2>This invitation has run out</h2>
            <p>Invitations last 14 days. Ask {owner} to send a new one.</p>
          </div>
        ) : right ? (
          <form action={accept}>
            <input type="hidden" name="token" value={token} />
            <input type="hidden" name="role" value={inv.role} />
            <Submit busy="Opening…">
              {inv.role === "planner" ? "Take over my plan" : "Accept and open the plan"}
            </Submit>
          </form>
        ) : viewer ? (
          <div className="inset">
            <p className="mb-4">
              This invitation was sent to{" "}
              <strong>
                <Email address={inv.email} />
              </strong>
              , but you're signed in as{" "}
              <strong>
                <Email address={viewer.user.email} />
              </strong>
              . Sign out, then sign in with {inv.email}.
            </p>
            <form action="/api/auth/signout" method="post">
              <button type="submit" className="button button-secondary">
                Sign out
              </button>
            </form>
          </div>
        ) : (
          <>
            <p className="mb-6">
              To accept, sign in with{" "}
              <strong>
                <Email address={inv.email} />
              </strong>
              . If you're new to Afterword, that makes your account. There's no password: we email
              you a code.
            </p>
            <Link
              href={`/signin?next=${encodeURIComponent(here)}&email=${encodeURIComponent(inv.email)}`}
              className="button"
            >
              Continue with {inv.email}
            </Link>
          </>
        )}
        <p className="note mt-12">
          {inv.role === "planner"
            ? `If you weren't expecting this, check with ${inv.inviter} first. Nothing happens unless you take it over.`
            : `If you weren't expecting this, you can ignore it, or check with ${owner} first. Nothing happens unless you accept. You'd be ${inv.role === "helper" ? "a helper" : "a trusted contact"} only on ${planTitle(inv.planName)}.`}
        </p>
      </>
    );
  }
  return (
    <>
      <SiteHeader signedIn={!!viewer} />
      <Page>
        {sp.problem ? <Problem items={[{ message: sp.problem }]} /> : null}
        {body}
      </Page>
      <SiteFooter />
    </>
  );
}
