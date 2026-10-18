import Link from "next/link";
import HeroCarousel, { type Slide } from "@/components/HeroCarousel";
import Icon from "@/components/Icon";
import ProjectSlider from "@/components/ProjectSlider";
import { Button, Eyebrow } from "@/components/ui";
import { belief, focusAreas, impact, impactIsSample, mission, org, projects, promise, vision, whoWeAre } from "@/lib/content";

// One icon per focus area, in content order.
const focusIcons = ["home", "heart", "book", "sprout", "megaphone", "message", "flag"];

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

      {/* Mission & vision */}
      <section className="border-y border-rule bg-paper">
        <div className="wrap grid gap-12 py-20 text-center md:grid-cols-2 md:gap-0 md:py-24">
          <div className="md:border-r md:border-rule md:px-12">
            <h2 className="text-4xl font-semibold tracking-tight text-navy md:text-5xl">Our Mission</h2>
            <span className="mx-auto mt-5 block h-1 w-14 rounded-full bg-green" aria-hidden />
            <p className="mx-auto mt-6 max-w-md text-xl leading-relaxed text-muted md:text-2xl">{mission}</p>
          </div>
          <div className="md:px-12">
            <h2 className="text-4xl font-semibold tracking-tight text-navy md:text-5xl">Our Vision</h2>
            <span className="mx-auto mt-5 block h-1 w-14 rounded-full bg-navy" aria-hidden />
            <p className="mx-auto mt-6 max-w-md text-xl leading-relaxed text-muted md:text-2xl">{vision}</p>
          </div>
        </div>
      </section>

      {/* Projects — card slider */}
      <section className="bg-white py-20 md:py-28">
        <div className="wrap">
          <div className="text-center">
            <p className="flex items-center justify-center gap-4 text-sm font-bold uppercase tracking-[0.2em] text-green">
              <span className="h-0.5 w-10 bg-green" aria-hidden />
              Our Projects
              <span className="h-0.5 w-10 bg-green" aria-hidden />
            </p>
            <h2 className="mt-4 text-3xl font-extrabold tracking-tight text-navy md:text-4xl">Every project answers a real need.</h2>
            <Link href="/projects" className="mt-5 inline-block rounded-full bg-mint px-5 py-2 text-sm font-bold text-green hover:bg-green hover:text-white">
              See all {projects.length} projects ›
            </Link>
          </div>
          <div className="mt-12">
            <ProjectSlider projects={projects} />
          </div>
        </div>
      </section>

      {/* Impact numbers */}
      <section className="bg-navy text-white">
        <div className="wrap py-20 md:py-24">
          <div className="text-center">
            <p className="flex items-center justify-center gap-4 text-sm font-bold uppercase tracking-[0.2em] text-lime">
              <span className="h-0.5 w-10 bg-lime" aria-hidden />
              Our Impact
              <span className="h-0.5 w-10 bg-lime" aria-hidden />
            </p>
            <h2 className="mt-4 text-3xl font-extrabold tracking-tight md:text-4xl">Hope, counted in lives touched.</h2>
            <p className="mx-auto mt-4 max-w-2xl text-white/70">
              Every number below is a family, a student or a neighbour reached through your support.
            </p>
          </div>
          <ul className="mt-14 grid grid-cols-1 gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
            {impact.map((s) => (
              <li key={s.label} className="group flex cursor-default items-center gap-4 transition-transform duration-300 ease-out motion-safe:hover:-translate-y-1">
                <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-green text-white shadow-lg shadow-black/0 transition duration-300 ease-out group-hover:bg-lime group-hover:text-navy group-hover:shadow-black/30 motion-safe:group-hover:scale-110">
                  <Icon name={s.icon} className="h-7 w-7 transition-transform duration-300 ease-out motion-safe:group-hover:-rotate-12" />
                </span>
                <span className="transition-transform duration-300 ease-out motion-safe:group-hover:translate-x-1">
                  <span className="block text-3xl font-extrabold tabular-nums text-lime">{s.value}</span>
                  <span className="block font-semibold text-white/90">{s.label}</span>
                </span>
              </li>
            ))}
          </ul>
          {impactIsSample && (
            <p className="mt-12 text-center text-xs text-white/40">Sample figures shown for preview; to be updated with verified numbers.</p>
          )}
        </div>
      </section>

      {/* Focus areas — bento cards */}
      <section id="what-we-do" className="scroll-mt-24 border-y border-rule bg-mint">
        <div className="wrap py-20 md:py-28">
          <div className="text-center">
            <p className="flex items-center justify-center gap-4 text-sm font-bold uppercase tracking-[0.2em] text-green">
              <span className="h-0.5 w-10 bg-green" aria-hidden />
              What We Do
              <span className="h-0.5 w-10 bg-green" aria-hidden />
            </p>
            <h2 className="mt-4 text-3xl font-extrabold tracking-tight text-navy md:text-4xl">Seven ways we serve.</h2>
          </div>

          <ol className="mt-14 grid gap-5 md:grid-cols-2 lg:grid-cols-4">
            {focusAreas.map((f, i) =>
              i === 0 ? (
                <li key={f.title} className="group flex flex-col justify-between rounded-3xl bg-navy p-8 text-white transition duration-300 motion-safe:hover:-translate-y-1 hover:shadow-2xl md:col-span-2 lg:row-span-2 lg:p-10">
                  <div>
                    <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-lime text-navy transition duration-300 motion-safe:group-hover:-rotate-6">
                      <Icon name={focusIcons[i]} className="h-8 w-8" />
                    </span>
                    <p className="mt-8 text-sm font-bold tabular-nums text-lime">01</p>
                    <h3 className="mt-2 text-3xl font-extrabold leading-tight md:text-4xl">{f.title}</h3>
                    <p className="mt-5 max-w-lg text-lg leading-relaxed text-white/75">{f.text}</p>
                  </div>
                  <Link href="/get-involved" className="mt-10 inline-flex items-center gap-2 self-start font-bold text-lime">
                    Join this work <span className="transition-transform group-hover:translate-x-1" aria-hidden>→</span>
                  </Link>
                </li>
              ) : (
                <li
                  key={f.title}
                  className={`group rounded-3xl border border-transparent bg-white p-7 transition duration-300 hover:border-green/30 hover:shadow-xl motion-safe:hover:-translate-y-1 ${i >= 5 ? "lg:col-span-2" : ""}`}
                >
                  <div className="flex items-start justify-between">
                    <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-mint text-green transition duration-300 group-hover:bg-green group-hover:text-white">
                      <Icon name={focusIcons[i]} />
                    </span>
                    <span className="text-sm font-bold tabular-nums text-rule transition group-hover:text-green">{String(i + 1).padStart(2, "0")}</span>
                  </div>
                  <h3 className="mt-6 text-xl font-bold text-navy">{f.title}</h3>
                  <p className="mt-3 text-sm leading-relaxed text-muted">{f.text}</p>
                </li>
              ),
            )}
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
