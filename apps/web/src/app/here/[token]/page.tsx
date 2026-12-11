import type { Metadata } from "next";
import Link from "next/link";
import { Page } from "@/components/Page";
import { SiteHeader } from "@/components/SiteHeader";
import { Submit } from "@/components/Submit";
import { reportByLink } from "@/server/plan/release";
import { stopIt } from "./actions";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "I'm here", robots: { index: false } };

/**
 * The planner's "I'm here" link. Opening it shows one button: a mail scanner following the link
 * mustn't stop a report by itself, so stopping takes a press.
 */
export default async function Here({
  params,
  searchParams,
}: {
  params: Promise<{ token: string }>;
  searchParams: Promise<{ done?: string; gone?: string }>;
}) {
  const { token } = await params;
  const sp = await searchParams;
  const report = sp.done || sp.gone ? null : await reportByLink(token);
  const managing = report?.kind === "incapacity";
  return (
    <>
      <SiteHeader signedIn={false} />
      <Page>
        {sp.done ? (
          <>
            <h1 className="text-h1 mb-6">Thank you. It's stopped.</h1>
            <p className="mb-4">
              Nothing has been passed on. We've told the people in your circle that you're here.
            </p>
            <p>If you didn't expect any of this, you may want to talk with them.</p>
          </>
        ) : sp.gone ? (
          <>
            <h1 className="text-h1 mb-6">This link has nothing waiting to stop</h1>
            <p className="mb-4">
              It was used already, or what it was about has ended. If you are worried that someone
              has told Afterword you have died or can no longer manage, sign in. You'll see where
              things stand, and you can stop anything still waiting.
            </p>
            <p>
              <Link href="/signin" className="button">
                Sign in to Afterword
              </Link>
            </p>
          </>
        ) : (
          <>
            <h1 className="text-h1 mb-6">Are you all right?</h1>
            <p className="text-lead mb-8 font-serif">
              {managing
                ? "Someone told Afterword that you can no longer manage your own affairs. If you're managing them yourself, press the button and we'll stop it."
                : "Someone told Afterword that you have died, or can no longer manage. If you're reading this, press the button and we'll stop it."}
            </p>
            <form action={stopIt}>
              <input type="hidden" name="token" value={token} />
              <Submit busy="Stopping…">
                {managing ? "I'm managing: stop this" : "I'm here: stop this"}
              </Submit>
            </form>
          </>
        )}
      </Page>
    </>
  );
}
