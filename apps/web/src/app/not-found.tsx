import Link from "next/link";
import { SiteHeader } from "@/components/SiteHeader";

export default function NotFound() {
  return (
    <>
      <SiteHeader signedIn={false} />
      <main id="main" className="mx-auto max-w-[64rem] px-6 pt-16 pb-24 sm:px-12">
        <div className="max-w-[36rem]">
          <h1 className="text-h1 mb-6">This page isn't here</h1>
          <p className="mb-8">
            The link may be old, or the page may have moved. If you were opening a plan, it may not
            be one you've been invited to.
          </p>
          <Link href="/plans" className="button">
            Go to your plans
          </Link>
        </div>
      </main>
    </>
  );
}
