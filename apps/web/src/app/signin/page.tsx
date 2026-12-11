import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { SiteHeader } from "@/components/SiteHeader";
import { getViewer } from "@/server/auth/viewer";
import { SignInForm } from "./SignInForm";

export const metadata: Metadata = { title: "Sign in" };
export const dynamic = "force-dynamic";

function safeNext(next: string | string[] | undefined): string {
  const n = Array.isArray(next) ? next[0] : next;
  // Only same-origin paths: never "//evil.com" or "https://...".
  return n?.startsWith("/") && !n.startsWith("//") && !n.startsWith("/\\") ? n : "/plans";
}

/**
 * `again=1` asks for a fresh sign-in even with a live session: changing the circle needs one.
 * `start=1` is someone arriving from "Start your plan", and a `next` of an invitation someone
 * arriving from one: the same door, said as a beginning.
 */
export default async function SignInPage({
  searchParams,
}: {
  searchParams: Promise<{
    next?: string | string[];
    again?: string;
    email?: string;
    start?: string;
  }>;
}) {
  const sp = await searchParams;
  // Starting a plan for a parent: straight to that form once signed in.
  const next = sp.start === "someone" && !sp.next ? "/plans/new?for=someone" : safeNext(sp.next);
  const viewer = await getViewer();
  if (viewer && sp.again !== "1") redirect(next);
  return (
    <>
      <SiteHeader signedIn={!!viewer} />
      <main id="main" className="mx-auto max-w-[76rem] px-5 pt-10 pb-24 sm:px-10 sm:pt-20">
        <div className="card card-pad mx-auto max-w-[34rem]">
          <SignInForm
            next={next}
            again={!!viewer}
            start={
              viewer
                ? undefined
                : next.startsWith("/invite/")
                  ? "invited"
                  : sp.start === "1"
                    ? "plan"
                    : sp.start === "someone"
                      ? "someone"
                      : undefined
            }
            email={viewer?.user.email ?? sp.email ?? ""}
          />
        </div>
      </main>
    </>
  );
}
