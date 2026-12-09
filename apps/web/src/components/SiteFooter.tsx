import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="no-print mt-24 border-t border-rule">
      <div className="mx-auto flex max-w-[64rem] flex-col gap-4 px-6 py-10 sm:px-12">
        <nav
          aria-label="About Afterword"
          className="flex flex-wrap gap-x-6 gap-y-2 text-[1.0625rem] font-semibold"
        >
          <Link href="/how-it-works">How it works</Link>
          <Link href="/for-families">For families</Link>
          <Link href="/security">Keeping it safe</Link>
          <Link href="/assistants">Claude and ChatGPT</Link>
          <Link href="/privacy">Privacy</Link>
          <Link href="/terms">Terms</Link>
        </nav>
        <p className="note">
          Afterword keeps your plan. It isn't a law firm and doesn't give legal, tax or medical
          advice; where you need a professional, we say so.
        </p>
        <p className="note">Set in Literata and Atkinson Hyperlegible.</p>
      </div>
    </footer>
  );
}
