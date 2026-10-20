import type { Metadata } from "next";
import { Button, PageIntro, PhotoSlot } from "@/components/ui";
import { projects } from "@/lib/content";

export const metadata: Metadata = {
  title: "Projects",
  description: "Eleven projects in welfare, health, education, environment and human rights.",
};

export default function Projects() {
  return (
    <>
      <PageIntro eyebrow="Our projects" title={`${projects.length} projects. One promise of dignity.`} photo="Project work on the ground" photoSrc="/impact/plantation-ground.jpeg">
        From drinking water in Thar to schooling for madrasa students, each project answers a real need in the community.
      </PageIntro>

      <section className="wrap py-16 md:py-24">
        <ol className="space-y-16 md:space-y-24">
          {projects.map((p, i) => (
            <li key={p.slug} id={p.slug} className="grid items-center gap-8 md:grid-cols-2 md:gap-16">
              <PhotoSlot label={p.title} src={p.photo} className={`aspect-[3/2] ${i % 2 ? "md:order-2" : ""}`} />
              <div>
                <span className="text-sm font-bold tabular-nums text-green">{String(i + 1).padStart(2, "0")}</span>
                <h2 className="mt-3 text-3xl font-extrabold tracking-tight">{p.title}</h2>
                <p className="mt-4 text-lg leading-relaxed text-muted">{p.text}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section className="border-t border-rule bg-mint">
        <div className="flex wrap flex-wrap items-center justify-between gap-6 py-14">
          <p className="text-2xl font-bold">Want to support one of these projects?</p>
          <Button href="/get-involved#support">Support our work</Button>
        </div>
      </section>
    </>
  );
}
