import { ArrowLeft } from "lucide-react";
import Link from "next/link";

/** A back link at the top: some people don't trust the browser's back button with a form. */
export function BackLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <p className="no-print mb-5 -ml-4">
      <Link href={href} className="button-quiet">
        <ArrowLeft aria-hidden="true" className="size-5" strokeWidth={2.25} />
        {children}
      </Link>
    </p>
  );
}
