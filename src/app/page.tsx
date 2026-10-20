import Image from "next/image";
import Link from "next/link";
import { Fragment } from "react";
import CountUp from "@/components/CountUp";
import HeroCarousel, { type Slide } from "@/components/HeroCarousel";
import Icon from "@/components/Icon";
import InView from "@/components/InView";
import ProjectSlider from "@/components/ProjectSlider";
import { Button, Eyebrow } from "@/components/ui";
import { belief, donateOptions, finalVision, focusAreas, impact, impactIsSample, impactPhotos, org, projectAmountsAreSample, projects, promise, whoWeAre } from "@/lib/content";

// One icon per focus area, in content order.
const focusIcons = ["home", "heart", "book", "sprout", "megaphone", "message", "flag"];
const focusPhotos = ["/impact/help.jpeg", "/impact/blood-donation.jpeg", "/impact/it-lab.jpeg", "/impact/plantation-team.jpeg", "/impact/palestine-food.jpg", "/impact/volunteers.jpeg", "/impact/young-hands.jpeg"];

// House frame colors for the impact photos, cycled from the logo palette.
const houseColors = ["bg-green", "bg-red", "bg-lime", "bg-navy"];

// Wraps each word so the text slides up line by line as it scrolls in (words on one line share a scroll position).
// Words between *stars* are highlighted, e.g. "we *protect human rights* daily".
const rise = (text: string) => {
  let on = false;
  return text.split(" ").map((w, i) => {
    const start = w.startsWith("*");
    if (start) on = true;
    const hl = on;
    if (w.includes("*", start ? 1 : 0)) on = false;
    return (
      <Fragment key={i}>
        <span className={`reveal-word inline-block${hl ? " font-semibold text-green" : ""}`}>{w.replaceAll("*", "")}</span>{" "}
      </Fragment>
    );
  });
};

const project = (slug: string) => projects.find((p) => p.slug === slug)!;

// Hero-only photos where a project's own photo doesn't suit a full-width banner.
const heroPhotos: Record<string, string> = {
  palestine: "/impact/palestine-food.jpg",
  "blood-donation": "/impact/blood-donation.jpeg",
  "water-taps": "/impact/thar-water.jpg",
  "madrasa-schooling": "/impact/madrasa-students.jpeg",
  plantation: "/impact/plant-a-tree.jpeg",
};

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
    photo: "A girl studying on a boat while a man rows",
    src: "/impact/restoring-hope.jpg",
    cause: "General Welfare",
    options: donateOptions.general,
  },
  {
    eyebrow: "Ramadan · Road Iftar",
    title: (
      <>
        No one breaks
        <br />
        <span className="text-lime">their fast alone.</span>
      </>
    ),
    text: "Our volunteers hand out water and dates by the roadside so travellers can open their fast on time.",
    cta: { href: "/get-involved", label: "Volunteer with us" },
    photo: "Volunteers handing out iftar by the road",
    src: "/impact/iftar-roadside.jpeg",
    cause: "Road Iftar",
    options: donateOptions.iftar,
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
    src: heroPhotos[slug] ?? project(slug).photo,
    cause: project(slug).title,
    options: donateOptions[slug],
  })),
];


export default function Home() {
  return (
    <>
      <h1 className="sr-only">{org.name}: {org.taglineEn}</h1>
      <HeroCarousel slides={slides} />

      {/* Who we are */}
      <section className="bg-white">
        <div className="section-left wrap py-20 text-center md:py-24">
          <h2 className="reveal text-4xl font-semibold tracking-tight text-navy md:text-5xl">Who We Are</h2>
          <div className="mt-10 space-y-8 text-base leading-[1.75] text-ink md:text-[17px]">
            <p>{rise(whoWeAre)}</p>
            <p>
              {rise(
                "Our work brings together *humanitarian service and welfare*, health and the protection of life, youth development and skills, environment and social reform, *a voice for human rights*, positive social media, and strengthening Pakistan.",
              )}
            </p>
            <p>
              {rise(
                "We are a network of *committed volunteers, donors, young people,* well-wishers and partners who work together to make a *real difference* in the lives of people and communities across Pakistan.",
              )}
            </p>
            <p>
              {rise(
                "In emergencies and disasters we *reach out quickly with relief,* and we stay with affected families as they rebuild their lives and livelihoods, so they are *stronger and better prepared* for the future.",
              )}
            </p>
            <p>{rise(promise)}</p>
          </div>
        </div>
      </section>

      {/* Mission & vision */}
      <section className="border-y border-rule bg-paper">
        <div className="section-right wrap py-24 md:py-32">
          <div className="reveal text-center">
            <p className="flex items-center justify-center gap-4 text-sm font-bold uppercase tracking-[0.2em] text-green">
              <span className="h-0.5 w-10 bg-green" aria-hidden />
              Mission &amp; Vision
              <span className="h-0.5 w-10 bg-green" aria-hidden />
            </p>
            <h2 className="mt-4 text-3xl font-extrabold tracking-tight text-navy md:text-4xl">Why we exist.</h2>
          </div>

          {/* Pill photos with upright Mission / Vision tabs between them; the middle photo sits higher. */}
          <div className="mt-16 flex items-center justify-center gap-2 sm:gap-4 md:mt-24 md:gap-5 lg:gap-6 xl:gap-8" aria-hidden>
            {[
              { tab: "Our Mission", color: "bg-green" },
              { src: "/impact/sewing.jpeg" },
              { src: "/impact/it-lab.jpeg", raised: true },
              { tab: "Our Vision", color: "bg-navy" },
              { src: "/impact/help.jpeg" },
            ].map((item, n) =>
              item.tab ? (
                <span
                  key={n}
                  className={`reveal-zoom flex h-28 w-9 shrink-0 items-center justify-center rounded-lg text-[10px] font-bold uppercase tracking-[0.2em] text-white [writing-mode:vertical-rl] sm:h-40 sm:w-16 sm:text-xs md:h-48 md:w-20 md:rounded-xl md:text-sm lg:h-56 lg:w-24 xl:h-64 xl:w-28 ${item.color}`}
                >
                  {item.tab}
                </span>
              ) : (
                <div
                  key={n}
                  className={`reveal relative h-48 w-[4.5rem] shrink-0 overflow-hidden rounded-full shadow-xl shadow-navy/15 sm:h-72 sm:w-32 md:h-80 md:w-36 lg:h-[30rem] lg:w-52 xl:h-[36rem] xl:w-64 ${item.raised ? "-translate-y-6 md:-translate-y-12" : "translate-y-3 md:translate-y-6"}`}
                >
                  <Image src={item.src!} alt="" fill sizes="(min-width: 1024px) 1080px, 640px" className="object-cover" />
                </div>
              ),
            )}
          </div>
        </div>
      </section>

      {/* Projects — card slider */}
      <section className="bg-white py-20 md:py-28">
        <div className="section-left wrap">
          <div className="reveal text-center">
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
          <div className="reveal-right mt-12">
            <ProjectSlider projects={projects} />
            {projectAmountsAreSample && (
              <p className="mt-4 text-center text-xs text-muted">Sample amounts shown for preview; to be updated with verified figures.</p>
            )}
          </div>
        </div>
      </section>

      {/* Your impact — photo houses */}
      <section className="border-t border-rule bg-paper py-20 md:py-28">
        <div className="section-right wrap">
          <div className="reveal text-center">
            <p className="flex items-center justify-center gap-4 text-sm font-bold uppercase tracking-[0.2em] text-green">
              <span className="h-0.5 w-10 bg-green" aria-hidden />
              Your Impact
              <span className="h-0.5 w-10 bg-green" aria-hidden />
            </p>
            <h2 className="mt-4 text-3xl font-extrabold tracking-tight text-navy md:text-4xl">Your support, on the ground.</h2>
          </div>
          <ul className="mt-14 grid grid-cols-2 gap-x-5 gap-y-10 md:gap-x-8 lg:grid-cols-4">
            {impactPhotos.map((p, i) => (
              <li key={p.src} className={`group text-center ${i % 2 ? "reveal-right" : "reveal-left"}`}>
                <div className={`aspect-square p-2.5 transition duration-300 [clip-path:polygon(50%_0,100%_32%,100%_100%,0_100%,0_32%)] motion-safe:group-hover:-translate-y-1 md:p-3.5 ${houseColors[i % houseColors.length]}`}>
                  <div className="relative h-full w-full overflow-hidden [clip-path:polygon(50%_0,100%_32%,100%_100%,0_100%,0_32%)]">
                    <Image src={p.src} alt={p.title} fill sizes="(min-width: 1024px) 25vw, 50vw" className="object-cover transition duration-500 motion-safe:group-hover:scale-105" />
                  </div>
                </div>
                <h3 className="mt-4 text-base font-bold text-navy md:text-xl">{p.title}</h3>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Impact numbers */}
      <section className="bg-navy text-white">
        <div className="section-left wrap py-20 md:py-24">
          <div className="reveal text-center">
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
              <li key={s.label} className="reveal group flex cursor-default items-center gap-4 transition-transform duration-300 ease-out motion-safe:hover:-translate-y-1">
                <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-green text-white shadow-lg shadow-black/0 transition duration-300 ease-out group-hover:bg-lime group-hover:text-navy group-hover:shadow-black/30 motion-safe:group-hover:scale-110">
                  <Icon name={s.icon} className="h-7 w-7 transition-transform duration-300 ease-out motion-safe:group-hover:-rotate-12" />
                </span>
                <span className="transition-transform duration-300 ease-out motion-safe:group-hover:translate-x-1">
                  <span className="block text-3xl font-extrabold tabular-nums text-lime"><CountUp value={s.value} /></span>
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
        <div className="section-right wrap py-20 md:py-28">
          <div className="reveal text-center">
            <p className="flex items-center justify-center gap-4 text-sm font-bold uppercase tracking-[0.2em] text-green">
              <span className="h-0.5 w-10 bg-green" aria-hidden />
              What We Do
              <span className="h-0.5 w-10 bg-green" aria-hidden />
            </p>
            <h2 className="mt-4 text-3xl font-extrabold tracking-tight text-navy md:text-4xl">Seven ways we serve.</h2>
          </div>

          <InView className="mt-14 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {focusAreas.map((f, i) => (
              <li
                key={f.title}
                className={`reveal group relative isolate flex min-h-80 flex-col justify-end overflow-hidden rounded-3xl bg-navy p-7 text-white shadow-lg transition duration-300 hover:shadow-2xl motion-safe:hover:-translate-y-1 ${i === 0 ? "md:col-span-2 lg:col-span-1 lg:row-span-3 lg:p-10" : ""}`}
              >
                <Image src={focusPhotos[i]} alt="" fill sizes="(min-width: 1024px) 33vw, (min-width: 768px) 50vw, 100vw" className="-z-10 object-cover transition duration-700 motion-safe:group-hover:scale-105" />
                {/* Fade from the bottom keeps the white text readable on any photo. */}
                <div className="absolute inset-0 -z-10 bg-gradient-to-t from-navy via-navy/75 to-navy/10" aria-hidden />
                <div className="absolute left-7 top-7 flex h-12 w-12 items-center justify-center rounded-xl bg-lime text-navy lg:left-auto lg:right-7">
                  <Icon name={focusIcons[i]} />
                </div>
                <p className="text-sm font-bold tabular-nums text-lime">{String(i + 1).padStart(2, "0")}</p>
                <h3 className={`mt-2 font-extrabold leading-tight ${i === 0 ? "text-3xl md:text-4xl" : "text-xl"}`}>{f.title}</h3>
                <p className={`mt-3 leading-relaxed text-white/80 ${i === 0 ? "text-lg" : "text-sm"}`}>{f.text}</p>
                <Link href="/get-involved#support" className="donate-cta mt-5 inline-flex items-center gap-2 self-start rounded-full bg-red-600 px-5 py-2 text-sm font-bold text-white transition hover:bg-red-700">
                  People need your help · Donate now <span className="transition-transform group-hover:translate-x-1" aria-hidden>→</span>
                </Link>
              </li>
            ))}
          </InView>
        </div>
      </section>

      {/* Final vision banner */}
      <section className="bg-navy text-white">
        <div className="section-left wrap py-20 text-center md:py-24">
          <p className="text-sm font-bold uppercase tracking-[0.2em] text-lime">Where we are going</p>
          <figure className="reveal-zoom mx-auto mt-6 max-w-4xl">
            <span className="block font-serif text-8xl leading-none text-lime md:text-9xl" aria-hidden>“</span>
            <blockquote className="-mt-6 text-3xl leading-tight font-extrabold tracking-tight md:-mt-10 md:text-5xl">
              <p>{finalVision}</p>
            </blockquote>
            <figcaption className="mt-8 flex items-center justify-center gap-4 text-white/80">
              <span className="h-0.5 w-10 bg-lime" aria-hidden />
              <span>
                {/* shortcut: role only, add the founder's name here once confirmed. */}
                <span className="block font-bold text-white">Founder</span>
                <span className="block text-sm">{org.name}</span>
              </span>
              <span className="h-0.5 w-10 bg-lime" aria-hidden />
            </figcaption>
          </figure>
        </div>
      </section>

      {/* Closing CTA */}
      <section className="border-t border-rule bg-mint">
        <div className="section-right grid wrap gap-10 py-20 md:grid-cols-2 md:py-24">
          <div className="reveal-left">
            <Eyebrow>Be part of it</Eyebrow>
            <h2 className="mt-5 text-3xl font-extrabold leading-tight tracking-tight md:text-5xl">
              Young people lead this work. Join them.
            </h2>
          </div>
          <div className="reveal-right flex flex-col justify-end gap-8 md:pl-10">
            <p className="text-lg leading-relaxed text-muted">
              Volunteer with your city team, or bring Hope Mission to your city by opening a chapter with five to seven
              committed people.
            </p>
            <div className="flex flex-wrap gap-3">
              <Button href="/get-involved">Become a volunteer</Button>
              <Button href="/chapters" variant="outline">Open a chapter</Button>
            </div>
            <Link
              href="/get-involved#support"
              className="group flex items-center justify-between gap-6 rounded-2xl bg-navy p-5 text-white transition hover:shadow-xl motion-safe:hover:-translate-y-0.5"
            >
              <span>
                <span className="block text-lg font-extrabold">Your gift today is someone’s hope tomorrow.</span>
                <span className="mt-1 block text-sm text-white/70">Every rupee reaches a family in need.</span>
              </span>
              <span className="flex shrink-0 items-center gap-2 rounded-full bg-red px-5 py-3 text-sm font-bold transition group-hover:bg-red-bright">
                Donate now <span className="transition-transform group-hover:translate-x-1" aria-hidden>→</span>
              </span>
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
