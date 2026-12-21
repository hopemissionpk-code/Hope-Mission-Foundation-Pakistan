import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { Button, PageIntro, PhotoSlot } from "@/components/ui";
import { cachedProjects } from "@/lib/projects";

export const metadata: Metadata = pageMeta({
  title: "Projects",
  description: "Hope Mission projects across Pakistan in welfare, health, education, environment and human rights. See what we do and support a cause.",
  path: "/projects",
});

export default async function Projects() {
  const projects = await cachedProjects();
  return (
    <>
      <PageIntro eyebrow="Our projects" title={`${projects.length ? `${projects.length} project${projects.length === 1 ? "" : "s"}. ` : ""}One promise of dignity.`} photo="Project work on the ground" photoSrc="/impact/plantation-ground.jpeg">
        From drinking water in Thar to schooling for madrasa students, each project answers a real need in the community.
      </PageIntro>

      <section className="wrap py-16 md:py-24">
        <ol className="space-y-16 md:space-y-24">
          {projects.map((p, i) => (
            <li key={p.slug} id={p.slug} className="grid items-center gap-8 md:grid-cols-2 md:gap-16">
              <PhotoSlot label={p.title} src={p.photo} className={`aspect-[3/2] ${i % 2 ? "reveal-right md:order-2" : "reveal-left"}`} />
              {/* Text slides in from the side opposite its photo. */}
              <div className={i % 2 ? "reveal-left" : "reveal-right"}>
                <span className="text-sm font-bold tabular-nums text-green">{String(i + 1).padStart(2, "0")}</span>
                <h2 className="mt-3 text-3xl font-extrabold tracking-tight">{p.title}</h2>
                {(p.location || p.status !== "ongoing") && <p className="mt-2 text-sm font-semibold capitalize text-muted">{[p.location, p.status !== "ongoing" && p.status].filter(Boolean).join(" · ")}</p>}
                <p className="mt-4 text-lg font-semibold leading-relaxed text-ink">{p.text}</p>
                {p.details.slice(0, 2).map((d, k) => <p key={k} className="mt-4 leading-relaxed text-muted">{d}</p>)}
                {p.details.length > 2 && <details className="group mt-4 leading-relaxed text-muted">
                  <summary className="inline-block cursor-pointer list-none font-semibold text-red hover:underline [&::-webkit-details-marker]:hidden">
                    <span className="group-open:hidden">Read more</span>
                    <span className="hidden group-open:inline">Read less</span>
                  </summary>
                  {p.details.slice(2).map((d, k) => <p key={k} className="mt-4">{d}</p>)}
                </details>}
                <div className="mt-6 flex flex-wrap gap-3">
                  <Button href={`/donate?project=${p.slug}#donate-form`}>People need you – Donate now →</Button>
                  {p.slug === "blood-donation" && <Button href="/blood-donation" variant="outline">Donate blood or find a donor →</Button>}
                </div>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section className="border-t border-rule bg-mint">
        <div className="flex wrap flex-wrap items-center justify-between gap-6 py-14">
          <p className="reveal-left text-2xl font-bold">Want to support one of these projects?</p>
          <div className="reveal-right"><Button href="/donate">Support our work</Button></div>
        </div>
      </section>
    </>
  );
}
