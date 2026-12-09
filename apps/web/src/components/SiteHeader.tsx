import Link from "next/link";
import { Wordmark } from "./Wordmark";

/** The header on every page: the name on the left, a few words on the right. No icons. */
export function SiteHeader({ signedIn }: { signedIn: boolean }) {
  return (
    <header className="no-print border-b border-rule">
      <div className="mx-auto flex max-w-[64rem] flex-wrap items-center justify-between gap-x-6 gap-y-2 px-6 py-4 sm:px-12">
        <Link
          href={signedIn ? "/plans" : "/"}
          className="no-underline"
          aria-label="Afterword, home"
        >
          <Wordmark />
        </Link>
        <nav
          aria-label="Main"
          className="flex flex-wrap items-center gap-x-5 gap-y-1 text-[1.125rem] font-semibold"
        >
          {signedIn ? (
            <>
              <Link href="/plans">Your plans</Link>
              <Link href="/settings">Settings</Link>
              <Link href="/help">Help</Link>
            </>
          ) : (
            <>
              <Link href="/how-it-works">How it works</Link>
              <Link href="/security">Keeping it safe</Link>
              <Link href="/signin">Sign in</Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
