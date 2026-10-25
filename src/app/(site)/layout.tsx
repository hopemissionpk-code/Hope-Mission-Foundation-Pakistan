import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import VisitTracker from "@/components/VisitTracker";

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <SiteHeader />
      {/* Clip here: side-sliding reveals start off-screen, and mobile Chrome ignores body clipping when sizing the page. */}
      <main className="flex-1 overflow-x-clip">{children}</main>
      <SiteFooter />
      <VisitTracker />
    </>
  );
}
