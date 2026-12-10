import type { Metadata } from "next";
import Link from "next/link";
import { SiteHeader } from "@/components/SiteHeader";
import { getViewer } from "@/server/auth/viewer";
import { RecoverForm } from "./RecoverForm";

export const metadata: Metadata = { title: "Lost your email?" };
export const dynamic = "force-dynamic";

/** Back in with the printed recovery sheet, after losing the email address (server/auth/recovery.ts). */
export default async function RecoverPage() {
  const viewer = await getViewer();
  return (
    <>
      <SiteHeader signedIn={!!viewer} />
      <main id="main" className="mx-auto max-w-[76rem] px-5 pt-10 pb-24 sm:px-10 sm:pt-20">
        <div className="card card-pad mx-auto max-w-[34rem]">
          <RecoverForm />
        </div>
        <p className="mx-auto mt-6 max-w-[34rem] text-center font-sans text-[1.125rem]">
          <Link href="/signin">Back to signing in</Link>
        </p>
      </main>
    </>
  );
}
