import Link from "next/link";
import { Wordmark } from "./Wordmark";

export function SiteFooter() {
  return (
    <footer className="no-print mt-16 border-t border-rule bg-card">
      <div className="mx-auto grid max-w-[76rem] gap-8 px-5 py-12 sm:px-10 md:grid-cols-[1fr_auto]">
        <div className="max-w-[34rem]">
          <Wordmark />
          <p className="note mt-3">
            Afterword keeps a family's plans. It isn't a law firm and doesn't give legal, tax or
            medical advice; where you need a professional, we say so.
          </p>
        </div>
        <nav
          aria-label="About Afterword"
          className="taps grid grid-cols-2 gap-x-8 font-sans text-[1.0625rem] font-semibold sm:grid-cols-3 md:self-center"
        >
          <Link href="/how-it-works">How it works</Link>
          <Link href="/for-families">For families</Link>
          <Link href="/security">Keeping it safe</Link>
          <Link href="/assistants">Claude and ChatGPT</Link>
          <Link href="/privacy">Privacy</Link>
          <Link href="/terms">Terms</Link>
        </nav>
      </div>
    </footer>
  );
}
