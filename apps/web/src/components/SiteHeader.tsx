import { BookOpen, LifeBuoy, Settings } from "lucide-react";
import Link from "next/link";
import { Wordmark } from "./Wordmark";

/** The header on every page: the name on the left, a few words on the right, each with its icon. */
export function SiteHeader({ signedIn }: { signedIn: boolean }) {
  const icon = "hidden size-5 sm:block";
  return (
    <header className="no-print border-b border-rule bg-card">
      <div className="mx-auto flex max-w-[76rem] flex-wrap items-center justify-between gap-x-6 gap-y-1 px-5 py-3 sm:px-10">
        <Link
          href={signedIn ? "/plans" : "/"}
          className="no-underline"
          aria-label="Afterword, home"
        >
          <Wordmark />
        </Link>
        <nav aria-label="Main" className="-mx-3 flex flex-wrap items-center gap-x-1 sm:mx-0">
          {signedIn ? (
            <>
              <Link href="/plans" className="nav-link">
                <BookOpen aria-hidden="true" className={icon} />
                Your plans
              </Link>
              <Link href="/settings" className="nav-link">
                <Settings aria-hidden="true" className={icon} />
                Settings
              </Link>
              <Link href="/help" className="nav-link">
                <LifeBuoy aria-hidden="true" className={icon} />
                Help
              </Link>
            </>
          ) : (
            <>
              {/* On a phone only "Sign in" fits beside the name; both pages are in the footer. */}
              <Link href="/how-it-works" className="nav-link hidden sm:inline-flex">
                How it works
              </Link>
              <Link href="/security" className="nav-link hidden sm:inline-flex">
                Keeping it safe
              </Link>
              <Link href="/signin" className="nav-link ml-1 border-2 border-line">
                Sign in
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
