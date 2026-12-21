import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import VisitTracker from "@/components/VisitTracker";
import { donationCauses, footerProjects } from "@/lib/content";
import { cachedProjects } from "@/lib/projects";

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const projects = await cachedProjects();
  return (
    <>
      <SiteHeader />
      {/* Clip here: side-sliding reveals start off-screen, and mobile Chrome ignores body clipping when sizing the page. */}
      <main className="flex-1 overflow-x-clip">{children}</main>
      <SiteFooter causes={[...donationCauses, ...projects.filter((p) => footerProjects.includes(p.slug))]} />
      <VisitTracker />
    </>
  );
}
