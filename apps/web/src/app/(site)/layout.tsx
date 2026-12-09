import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { VisitCount } from "@/components/VisitCount";
import { getViewer } from "@/server/auth/viewer";

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const viewer = await getViewer();
  return (
    <>
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:p-4">
        Skip to the page
      </a>
      <SiteHeader signedIn={!!viewer} />
      {children}
      <SiteFooter />
      <VisitCount />
    </>
  );
}
