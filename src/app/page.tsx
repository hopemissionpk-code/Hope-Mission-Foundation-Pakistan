import Link from "next/link";
import HeroCarousel, { type Slide } from "@/components/HeroCarousel";
import { Button, Eyebrow, PhotoSlot } from "@/components/ui";
import { belief, focusAreas, org, projects, promise, whoWeAre } from "@/lib/content";

const project = (slug: string) => projects.find((p) => p.slug === slug)!;

// Each slide is one topic; project text comes straight from content.ts.
const slides: Slide[] = [
  {
    eyebrow: "Welfare · Non-political · Non-profit",
    title: (
      <>
        Protecting Rights,
        <br />
        <span className="text-lime">Restoring Hope.</span>
        <span className="mt-4 block font-urdu text-2xl font-normal tracking-normal text-lime md:text-3xl" lang="ur">{org.taglineUr}</span>
      </>
    ),
    text: belief,
    cta: { href: "/get-involved", label: "Join us" },
    photo: "Volunteers at a medical camp",
  },
  ...[
    ["palestine", "Stand with", "Palestine."],
    ["blood-donation", "Give blood.", "Save a life."],
    ["water-taps", "Clean water", "for Thar."],
    ["madrasa-schooling", "Schooling for", "madrasa students."],
    ["plantation", "Plant a tree.", "Grow hope."],
  ].map(([slug, a, b]) => ({
    eyebrow: `Project · ${project(slug).title}`,
    title: (
      <>
        {a}
        <br />
        <span className="text-lime">{b}</span>
      </>
    ),
    text: project(slug).text,
    cta: { href: `/projects#${slug}`, label: "See the project" },
    photo: project(slug).title,
  })),
];

// Arch frames cycle through brand colors (red stays reserved for action buttons).
const archColors = ["bg-green", "bg-navy", "bg-green-dark"];

export default function Home() {
  return (
    <>
      <h1 className="sr-only">{org.name}: {org.taglineEn}</h1>
      <HeroCarousel slides={slides} logoAlt={`${org.name} logo`} />

      {/* Who we are */}
      <section className="bg-white">
        <div className="wrap py-20 text-center md:py-24">
          <h2 className="text-4xl font-semibold tracking-tight text-navy md:text-5xl">Who We Are</h2>
          <div className="mx-auto mt-10 max-w-5xl space-y-7 text-lg leading-relaxed text-muted">
            <p>{whoWeAre}</p>
            <p>{belief}</p>
            <p>
              Our work brings together humanitarian service and welfare, health and the protection of life, youth
              development and skills, environment and social reform, a voice for human rights, positive social media, and
              strengthening Pakistan.
            </p>
            <p>{promise}</p>
          </div>
        </div>
      </section>

      {/* Projects — arch cards */}
      <section className="bg-white pb-20 md:pb-28">
        <div className="wrap">
          <ul className="flex flex-wrap justify-center gap-x-8 gap-y-12">
            {projects.map((p, i) => (
              <li key={p.slug} className="w-[calc(50%-1rem)] md:w-[calc(33.333%-1.5rem)] lg:w-[calc(25%-1.5rem)]">
                <Link href={`/projects#${p.slug}`} className="group block text-center">
                  <div className={`rounded-t-full rounded-b-2xl p-2 transition duration-300 group-hover:-translate-y-1.5 group-hover:shadow-xl md:p-2.5 ${archColors[i % archColors.length]}`}>
                    <div className="overflow-hidden rounded-t-full rounded-b-xl">
                      <PhotoSlot label={p.title} className="aspect-[4/5] rounded-none" />
                    </div>
                  </div>
                  <h3 className="mt-5 text-lg font-bold text-navy transition group-hover:text-green md:text-xl">{p.title}</h3>
                </Link>
              </li>
            ))}
          </ul>
          <div className="mt-14 text-center">
            <Link href="/projects" className="font-bold text-green underline decoration-green decoration-2 underline-offset-8">
              See all {projects.length} projects
            </Link>
          </div>
        </div>
      </section>

      {/* Focus areas — editorial list */}
      <section id="what-we-do" className="scroll-mt-24 border-y border-rule bg-mint">
        <div className="wrap py-20 md:py-28">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <div>
              <Eyebrow>What we do</Eyebrow>
              <h2 className="mt-5 text-3xl font-extrabold tracking-tight md:text-5xl">Seven ways we serve.</h2>
            </div>
          </div>
          <ol className="mt-14 divide-y divide-rule border-y border-rule">
            {focusAreas.map((f, i) => (
              <li key={f.title} className="grid gap-3 py-8 md:grid-cols-[5rem_1fr_1.4fr] md:gap-10">
                <span className="text-sm font-bold tabular-nums text-green">{String(i + 1).padStart(2, "0")}</span>
                <h3 className="text-xl font-bold md:text-2xl">{f.title}</h3>
                <p className="leading-relaxed text-muted">{f.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Closing CTA */}
      <section className="border-t border-rule bg-mint">
        <div className="grid wrap gap-10 py-20 md:grid-cols-2 md:py-24">
          <div>
            <Eyebrow>Be part of it</Eyebrow>
            <h2 className="mt-5 text-3xl font-extrabold leading-tight tracking-tight md:text-5xl">
              Young people lead this work. Join them.
            </h2>
          </div>
          <div className="flex flex-col justify-end gap-8 md:pl-10">
            <p className="text-lg leading-relaxed text-muted">
              Volunteer with your city team, or bring Hope Mission to your city by opening a chapter with five to seven
              committed people.
            </p>
            <div className="flex flex-wrap gap-3">
              <Button href="/get-involved">Become a volunteer</Button>
              <Button href="/chapters" variant="outline">Open a chapter</Button>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
