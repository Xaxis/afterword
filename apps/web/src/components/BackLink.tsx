import Link from "next/link";

/** A back link at the top: some people don't trust the browser's back button with a form. */
export function BackLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <p className="no-print mb-8">
      <Link href={href} className="font-sans text-[1.125rem] font-semibold">
        <span aria-hidden="true">← </span>
        {children}
      </Link>
    </p>
  );
}
