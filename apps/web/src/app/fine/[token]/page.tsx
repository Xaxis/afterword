import type { Metadata } from "next";
import Link from "next/link";
import { Page } from "@/components/Page";
import { SiteHeader } from "@/components/SiteHeader";
import { Submit } from "@/components/Submit";
import { sayFine } from "./actions";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "I'm fine", robots: { index: false } };

/**
 * The planner's "I'm fine" link from a "Check on me" email. Opening it shows one button: a mail
 * scanner following the link mustn't answer for them, so it takes a press.
 */
export default async function Fine({
  params,
  searchParams,
}: {
  params: Promise<{ token: string }>;
  searchParams: Promise<{ done?: string; gone?: string }>;
}) {
  const { token } = await params;
  const sp = await searchParams;
  return (
    <>
      <SiteHeader signedIn={false} />
      <Page>
        {sp.done ? (
          <>
            <h1 className="text-h1 mb-6">Thank you. We're glad you're well.</h1>
            <p className="mb-4">
              We won't write again until we haven't heard from you for as long as you chose. If we
              had asked the people in your circle to check on you, we've told them you're all right.
            </p>
          </>
        ) : sp.gone ? (
          <>
            <h1 className="text-h1 mb-6">Thank you. Nothing is waiting on this link</h1>
            <p className="mb-4">
              It was pressed already, or you've opened your plan since we wrote, which tells us the
              same thing. There's nothing more to do.
            </p>
            <p>
              <Link href="/signin" className="button button-secondary">
                Sign in to Afterword
              </Link>
            </p>
          </>
        ) : (
          <>
            <h1 className="text-h1 mb-6">Are you all right?</h1>
            <p className="text-lead mb-8 font-serif">
              You asked us to check on you if we hadn't heard from you in a while. If you're well,
              press the button. You don't need to sign in.
            </p>
            <form action={sayFine}>
              <input type="hidden" name="token" value={token} />
              <Submit busy="Letting us know…">I'm fine</Submit>
            </form>
          </>
        )}
      </Page>
    </>
  );
}
