import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";

export default function SignedInLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:p-4">
        Skip to the page
      </a>
      <SiteHeader signedIn />
      {children}
      <SiteFooter />
    </>
  );
}
