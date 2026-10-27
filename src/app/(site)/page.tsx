import type { Metadata } from "next";
import { Fraunces } from "next/font/google";
import Image from "next/image";
import Link from "next/link";
import { Fragment, Suspense } from "react";
import { cacheTag } from "next/cache";
import CountUp from "@/components/CountUp";
import HeroCarousel, { type Slide } from "@/components/HeroCarousel";
import Icon from "@/components/Icon";
import InView from "@/components/InView";
import ProjectSlider from "@/components/ProjectSlider";
import { Button } from "@/components/ui";
import { db } from "@/lib/db";
import { publicTargets } from "@/lib/admin/tasks";
import { organizationJsonLd, pageMeta } from "@/lib/seo";
import { belief, donateOptions, finalVision, focusAreas, impact, impactIsSample, impactPhotos, mission, org, projects, promise, values, vision, whoWeAre } from "@/lib/content";

// Serif for headlines; scoped to the home page so other routes don't download it.
const fraunces = Fraunces({ variable: "--font-fraunces", subsets: ["latin"], style: ["normal", "italic"] });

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

// Targets cards: updated from the admin task planner, which refreshes the "targets" tag on every save.
async function Targets() {
  "use cache";
  cacheTag("targets");
  const targets = await publicTargets(await db());
  if (!targets.length) return <ProjectSlider projects={projects} />;
  const goal = targets.reduce((s, t) => s + t.goal, 0);
  const raised = targets.reduce((s, t) => s + t.raised, 0);
  return (
    <>
      <p className="mb-8 text-center text-sm font-semibold text-navy">
        Total target <span className="font-extrabold">Rs {goal.toLocaleString("en-PK")}</span> · Raised <span className="font-extrabold text-green">Rs {raised.toLocaleString("en-PK")}</span>
      </p>
      <ProjectSlider projects={targets} targets />
    </>
  );
}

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
      </>
    ),
    text: belief,
    cta: { href: "/get-involved", label: "Join us" },
    photo: "A girl studying on a boat while a man rows",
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

// Shared heading for every home section. Words wrapped in <em> in the title get the italic serif accent.
function Heading({ eyebrow, title, lead, light }: { eyebrow: string; title: React.ReactNode; lead?: string; light?: boolean }) {
  return (
    <div className="reveal mx-auto max-w-3xl text-center">
      <p className={`inline-flex items-center gap-3 text-xs font-bold uppercase tracking-[0.25em] ${light ? "text-lime" : "text-green"}`}>
        <span className={`h-px w-8 ${light ? "bg-lime/60" : "bg-green/50"}`} aria-hidden />
        {eyebrow}
        <span className={`h-px w-8 ${light ? "bg-lime/60" : "bg-green/50"}`} aria-hidden />
      </p>
      <h2 className={`mt-5 font-display text-4xl font-semibold leading-[1.08] tracking-tight md:text-5xl lg:text-6xl [&_em]:font-normal [&_em]:italic ${light ? "text-white [&_em]:text-lime" : "text-navy [&_em]:text-green"}`}>
        {title}
      </h2>
      {lead && <p className={`mx-auto mt-5 max-w-2xl text-base leading-relaxed md:text-lg ${light ? "text-white/70" : "text-muted"}`}>{lead}</p>}
    </div>
  );
}

// Editorial gallery spans: a big opener and a wide panel break up the grid.
const gallerySpans = ["col-span-2 row-span-2", "", "", "", "", "col-span-2", "", ""];

export const metadata: Metadata = pageMeta({
  description: "Hope Mission Foundation Pakistan is a welfare, non-political, non-profit organization serving people across Pakistan through education, health, relief and human rights work. Donate, volunteer or join us.",
  path: "/",
});

export default function Home() {
  return (
    <div className={fraunces.variable}>
      {/* "<" escaped so the data can never close the script tag early. */}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationJsonLd).replace(/</g, "\\u003c") }} />
      <h1 className="sr-only">{org.name}: {org.taglineEn}</h1>
      <HeroCarousel slides={slides} />

      {/* Values ticker */}
      <div className="overflow-hidden border-y border-green-dark bg-green py-4 text-white" aria-label="Our values">
        <ul className="marquee flex w-max">
          {[0, 1].map((copy) =>
            [...new Set([...values, ...focusAreas.map((f) => f.title)])].map((v) => (
              <li key={`${copy}-${v}`} aria-hidden={copy === 1} className="flex items-center gap-8 pr-8 font-display text-lg italic md:text-xl">
                {v}
                <span className="not-italic text-lime" aria-hidden>✦</span>
              </li>
            )),
          )}
        </ul>
      </div>

      {/* Who we are */}
      <section className="bg-white">
        <div className="section-left wrap py-24 md:py-32">
          <div className="reveal text-center">
            <p className="inline-flex items-center gap-3 text-xs font-bold uppercase tracking-[0.25em] text-green">
              <span className="h-px w-8 bg-green/50" aria-hidden />
              Who We Are
              <span className="h-px w-8 bg-green/50" aria-hidden />
            </p>
            <h2 className="mt-5 font-display text-4xl font-semibold leading-[1.08] tracking-tight text-navy md:text-5xl lg:text-6xl">
              A movement of <em className="font-normal italic text-green">service, rights</em> and hope.
            </h2>
          </div>
          <div className="mt-16 grid gap-14 md:mt-24 lg:grid-cols-[5fr_6fr] lg:gap-20 xl:gap-28">
          <div className="lg:sticky lg:top-40 lg:self-start">
            {/* Photo collage: main photo, an inset photo and a floating badge. */}
            <div className="reveal relative mr-6 md:mr-12">
              <div className="relative aspect-[4/3] overflow-hidden rounded-[2rem] shadow-2xl shadow-navy/20 lg:aspect-[5/4]">
                <Image src="/impact/volunteers.jpeg" alt="Hope Mission volunteers at a Ramadan iftar programme" fill sizes="(min-width: 1024px) 40vw, 100vw" className="object-cover" />
              </div>
              <div className="absolute -bottom-8 -right-6 aspect-square w-[38%] overflow-hidden rounded-3xl shadow-xl ring-8 ring-white md:-right-12">
                <Image src="/impact/children-meal.jpeg" alt="" fill sizes="(min-width: 1024px) 15vw, 40vw" className="object-cover" />
              </div>
              <div className="absolute -left-3 top-6 flex items-center gap-3 rounded-2xl bg-white/95 py-3 pl-3 pr-5 shadow-xl backdrop-blur md:-left-6">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-mint text-green"><Icon name="heart" className="h-5 w-5" /></span>
                <span className="leading-tight">
                  <span className="block text-sm font-extrabold text-navy">Non-political</span>
                  <span className="block text-xs font-semibold text-muted">Non-profit · Welfare</span>
                </span>
              </div>
            </div>
          </div>

          <div className="space-y-7 text-base leading-[1.8] text-ink md:text-[17px]">
            <p className="font-display text-2xl leading-snug text-navy md:text-[1.75rem]">{rise(whoWeAre)}</p>
            <p>
              {rise(
                "Our work brings together *humanitarian service and welfare*, health and the protection of life, youth development and skills, environment and social reform, *a voice for human rights*, positive social media, and strengthening Pakistan.",
              )}
            </p>
            {/* Extra text sits outside <details> so both buttons share one row; it shows when the details is open. */}
            <div className="group/more space-y-7">
              <div className="hidden space-y-7 group-has-[details[open]]/more:block">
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
                <blockquote className="rounded-3xl border-l-4 border-green bg-paper p-6 text-muted md:p-8">
                  {rise(promise)}
                </blockquote>
              </div>
              <div className="flex flex-wrap items-center gap-x-8 gap-y-4 border-t border-navy/10 pt-7">
                <details className="group">
                  <summary className="inline-flex cursor-pointer list-none items-center gap-2 rounded-full bg-green px-6 py-2.5 text-sm font-bold text-white shadow-lg shadow-green/20 transition hover:-translate-y-0.5 hover:bg-navy [&::-webkit-details-marker]:hidden">
                    <span className="group-open:hidden">Read more</span>
                    <span className="hidden group-open:inline">Read less</span>
                    <span className="transition group-open:rotate-180" aria-hidden>↓</span>
                  </summary>
                </details>
                <Link href="/about" className="group inline-flex items-center gap-3 font-bold text-navy">
                  <span className="border-b-2 border-green pb-0.5">Read our story</span>
                  <span className="flex h-9 w-9 items-center justify-center rounded-full bg-mint text-green transition group-hover:bg-green group-hover:text-white" aria-hidden>→</span>
                </Link>
              </div>
            </div>
          </div>
          </div>
        </div>
      </section>

      {/* Mission & vision */}
      <section className="relative overflow-hidden bg-paper">
        <div className="pointer-events-none absolute -top-40 left-1/2 h-96 w-[60rem] -translate-x-1/2 rounded-full bg-mint blur-3xl" aria-hidden />
        <div className="section-right wrap relative py-24 md:py-32">
          <Heading eyebrow="Mission & Vision" title={<>Why we <em>exist.</em></>} />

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
                  className={`reveal-zoom flex h-28 w-9 shrink-0 items-center justify-center rounded-full text-[10px] font-bold uppercase tracking-[0.25em] text-white shadow-lg [writing-mode:vertical-rl] sm:h-40 sm:w-14 sm:text-xs md:h-48 md:w-16 md:text-sm lg:h-56 lg:w-20 xl:h-64 xl:w-24 ${item.color}`}
                >
                  {item.tab}
                </span>
              ) : (
                <div
                  key={n}
                  className={`reveal relative h-48 w-[4.5rem] shrink-0 overflow-hidden rounded-full shadow-2xl shadow-navy/20 ring-4 ring-white sm:h-72 sm:w-32 md:h-80 md:w-36 md:ring-8 lg:h-[30rem] lg:w-52 xl:h-[36rem] xl:w-64 ${item.raised ? "-translate-y-6 md:-translate-y-12" : "translate-y-3 md:translate-y-6"}`}
                >
                  <Image src={item.src!} alt="" fill sizes="(min-width: 1024px) 1080px, 640px" className="object-cover" />
                </div>
              ),
            )}
          </div>

          <div className="mx-auto mt-16 grid max-w-5xl gap-5 md:mt-24 md:grid-cols-2 md:gap-6">
            {[
              { label: "Our Mission", text: mission, icon: "flag", tone: "bg-green" },
              { label: "Our Vision", text: vision, icon: "sprout", tone: "bg-navy" },
            ].map((c, n) => (
              <div key={c.label} className={`${n ? "reveal-right" : "reveal-left"} rounded-3xl bg-white p-8 shadow-[0_20px_50px_-20px_rgb(36_46_56/0.2)] ring-1 ring-navy/5 md:p-10`}>
                <span className={`flex h-12 w-12 items-center justify-center rounded-2xl text-white ${c.tone}`}><Icon name={c.icon} /></span>
                <p className="mt-6 text-xs font-bold uppercase tracking-[0.25em] text-green">{c.label}</p>
                <p className="mt-3 font-display text-2xl leading-snug text-navy md:text-[1.75rem]">{c.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Projects — card slider */}
      <section className="bg-white py-24 md:py-32">
        <div className="section-left wrap">
          <Heading eyebrow="This Month's Targets" title={<>Be a reason for someone&apos;s <em>hope.</em></>} lead="Your contribution, no matter how small, can bring hope, dignity and relief to families in need." />
          <div className="reveal mt-6 text-center">
            <Link href="/projects" className="group inline-flex items-center gap-2 rounded-full border border-green/20 bg-mint px-5 py-2.5 text-sm font-bold text-green transition hover:bg-green hover:text-white">
              See all {projects.length} projects <span className="transition-transform group-hover:translate-x-1" aria-hidden>→</span>
            </Link>
          </div>
          <div className="reveal-right mt-14">
            <Suspense fallback={<div className="h-[34rem]" />}>
              <Targets />
            </Suspense>
          </div>
        </div>
      </section>

      {/* Your impact — editorial photo gallery */}
      <section className="bg-paper py-24 md:py-32">
        <div className="section-right wrap">
          <Heading eyebrow="Your Impact" title={<>Your support, <em>on the ground.</em></>} />
          <ul className="mt-14 grid auto-rows-[9.5rem] grid-cols-2 gap-3 sm:auto-rows-[13rem] md:mt-16 md:gap-5 lg:auto-rows-[15rem] lg:grid-cols-4">
            {impactPhotos.map((p, i) => (
              <li key={p.src} className={`group relative overflow-hidden rounded-2xl bg-navy md:rounded-3xl ${gallerySpans[i] ?? ""} ${i % 2 ? "reveal-right" : "reveal-left"}`}>
                <Image src={p.src} alt={p.title} fill sizes={gallerySpans[i] ? "(min-width: 1024px) 50vw, 100vw" : "(min-width: 1024px) 25vw, 50vw"} className="object-cover transition duration-700 motion-safe:group-hover:scale-105" />
                <div className="absolute inset-0 bg-gradient-to-t from-navy/85 via-navy/10 to-transparent" aria-hidden />
                <h3 className={`absolute inset-x-0 bottom-0 flex items-center gap-2.5 p-3.5 font-bold text-white md:p-5 ${i === 0 ? "text-lg md:text-2xl" : "text-sm md:text-base"}`}>
                  <span className={`h-2 w-2 shrink-0 rounded-full ring-2 ring-white/70 ${houseColors[i % houseColors.length]}`} aria-hidden />
                  {p.title}
                </h3>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Impact numbers */}
      <section className="relative isolate overflow-hidden bg-navy text-white">
        <div className="dots absolute inset-0 -z-10" aria-hidden />
        <div className="absolute -left-40 top-0 -z-10 h-[30rem] w-[30rem] rounded-full bg-green/40 blur-[120px]" aria-hidden />
        <div className="absolute -right-40 bottom-0 -z-10 h-[26rem] w-[26rem] rounded-full bg-lime/15 blur-[120px]" aria-hidden />
        <div className="section-left wrap py-24 md:py-32">
          <Heading light eyebrow="Our Impact" title={<>Hope, counted in <em>lives touched.</em></>} lead="Every number below is a family, a student or a neighbour reached through your support." />
          <ul className="mt-14 grid grid-cols-2 overflow-hidden rounded-3xl border border-white/10 bg-white/[0.03] backdrop-blur-sm md:mt-20 lg:grid-cols-4">
            {impact.map((s) => (
              <li key={s.label} className="reveal group -mb-px -mr-px cursor-default border-b border-r border-white/10 p-5 transition duration-300 hover:bg-white/[0.06] sm:p-7 lg:p-8">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10 text-lime transition duration-300 group-hover:bg-lime group-hover:text-navy md:h-12 md:w-12">
                  <Icon name={s.icon} className="h-5 w-5 md:h-6 md:w-6" />
                </span>
                <span className="mt-5 block font-display text-3xl font-semibold tabular-nums text-white sm:text-4xl lg:text-5xl"><CountUp value={s.value} /></span>
                <span className="mt-1.5 block text-xs font-semibold leading-snug text-white/60 sm:text-sm">{s.label}</span>
              </li>
            ))}
          </ul>
          {impactIsSample && (
            <p className="mt-8 text-center text-xs text-white/40">Sample figures shown for preview; to be updated with verified numbers.</p>
          )}
        </div>
      </section>

      {/* Focus areas — bento cards; a swipeable row on phones */}
      <section id="what-we-do" className="scroll-mt-24 bg-mint">
        <div className="section-right wrap py-24 md:py-32">
          <Heading eyebrow="What We Do" title={<>Seven ways <em>we serve.</em></>} />

          <InView className="-mx-5 mt-14 flex snap-x snap-mandatory gap-4 overflow-x-auto px-5 pb-4 [scrollbar-width:none] md:mx-0 md:mt-16 md:grid md:grid-cols-2 md:gap-5 md:overflow-visible md:px-0 md:pb-0 lg:grid-cols-3 [&::-webkit-scrollbar]:hidden">
            {focusAreas.map((f, i) => (
              <li
                key={f.title}
                className={`reveal group relative isolate flex min-h-[28rem] w-[84%] shrink-0 snap-center flex-col justify-end overflow-hidden rounded-3xl bg-navy p-7 text-white shadow-xl shadow-navy/20 transition duration-300 hover:shadow-2xl motion-safe:hover:-translate-y-1 md:min-h-80 md:w-auto ${i === 0 ? "md:col-span-2 lg:col-span-1 lg:row-span-3 lg:p-10" : ""}`}
              >
                <Image src={focusPhotos[i]} alt="" fill sizes="(min-width: 1024px) 33vw, (min-width: 768px) 50vw, 85vw" className="-z-10 object-cover transition duration-700 motion-safe:group-hover:scale-105" />
                {/* Fade from the bottom keeps the white text readable on any photo. */}
                <div className="absolute inset-0 -z-10 bg-gradient-to-t from-navy via-navy/80 to-navy/5" aria-hidden />
                <div className="absolute left-7 top-7 flex h-12 w-12 items-center justify-center rounded-2xl border border-white/20 bg-white/10 text-lime backdrop-blur-md transition group-hover:bg-lime group-hover:text-navy lg:left-auto lg:right-7">
                  <Icon name={focusIcons[i]} />
                </div>
                <p className="font-display text-sm italic tabular-nums text-lime">{String(i + 1).padStart(2, "0")} / {String(focusAreas.length).padStart(2, "0")}</p>
                <h3 className={`mt-2 font-display font-semibold leading-tight ${i === 0 ? "text-3xl md:text-4xl" : "text-2xl"}`}>{f.title}</h3>
                <p className={`mt-3 leading-relaxed text-white/75 ${i === 0 ? "text-lg" : "text-sm"}`}>{f.text}</p>
                <Link href="/donate" className="donate-cta mt-6 inline-flex items-center gap-2 self-start rounded-full bg-red px-5 py-2.5 text-sm font-bold text-white shadow-lg shadow-red/30 transition hover:bg-red-bright">
                  People need your help · Donate now <span className="transition-transform group-hover:translate-x-1" aria-hidden>→</span>
                </Link>
              </li>
            ))}
          </InView>
          <p className="mt-4 text-center text-xs font-semibold text-muted md:hidden" aria-hidden>Swipe to see all seven →</p>
        </div>
      </section>

      {/* Final vision banner */}
      <section className="relative isolate overflow-hidden bg-navy text-white">
        <Image src="/impact/young-hands.jpeg" alt="" fill sizes="100vw" className="-z-20 object-cover" />
        <div className="absolute inset-0 -z-10 bg-navy/85" aria-hidden />
        <div className="section-left wrap py-28 text-center md:py-40">
          <p className="text-xs font-bold uppercase tracking-[0.25em] text-lime">Where we are going</p>
          <figure className="reveal-zoom mx-auto mt-6 max-w-4xl">
            <span className="block font-display text-8xl leading-none text-lime md:text-[10rem]" aria-hidden>“</span>
            <blockquote className="-mt-8 font-display text-3xl font-medium leading-[1.2] tracking-tight md:-mt-16 md:text-5xl lg:text-6xl">
              <p>{finalVision}</p>
            </blockquote>
            <figcaption className="mt-10 inline-flex items-center gap-4 rounded-full border border-white/15 bg-white/5 py-2 pl-2 pr-6 text-left backdrop-blur-md">
              <span className="relative h-12 w-12 shrink-0 overflow-hidden rounded-full ring-2 ring-lime">
                <Image src="/team/ayesha-tufail.jpeg" alt="" fill sizes="48px" className="object-cover" />
              </span>
              <span className="leading-tight">
                <span className="block font-bold text-white">Ayesha Tufail</span>
                <span className="block text-sm text-white/70">Founder &amp; President, {org.short}</span>
              </span>
            </figcaption>
          </figure>
        </div>
      </section>

      {/* Closing CTA */}
      <section className="bg-paper py-16 md:py-24">
        <div className="section-right wrap">
          <div className="relative isolate grid overflow-hidden rounded-[2rem] bg-green text-white shadow-2xl shadow-green/20 md:rounded-[2.5rem] lg:grid-cols-2">
            <div className="dots absolute inset-0 -z-10" aria-hidden />
            <div className="p-8 sm:p-12 lg:p-16">
              <p className="text-xs font-bold uppercase tracking-[0.25em] text-lime">Be part of it</p>
              <h2 className="mt-5 font-display text-4xl font-semibold leading-[1.08] tracking-tight md:text-5xl">
                Young people lead this work. <em className="font-normal italic text-lime">Join them.</em>
              </h2>
              <p className="mt-6 text-lg leading-relaxed text-white/80">
                Volunteer with your city team, or bring Hope Mission to your city by opening a chapter with five to seven
                committed people.
              </p>
              <div className="mt-9 flex flex-wrap gap-3">
                <Button href={org.membershipForm}>Become a member</Button>
                <Button href={org.groundTeamForm} variant="outline-light">Join the ground team</Button>
                <Button href="/chapters" variant="outline-light">Open a chapter</Button>
              </div>
            </div>
            <div className="relative min-h-80 lg:min-h-full">
              <Image src="/impact/team-road-iftar.jpeg" alt="Hope Mission team at a road iftar" fill sizes="(min-width: 1024px) 50vw, 100vw" className="object-cover" />
              <div className="absolute inset-0 bg-gradient-to-b from-green via-green/10 to-transparent lg:bg-gradient-to-r lg:via-transparent" aria-hidden />
              <Link
                href="/donate"
                className="group absolute inset-x-5 bottom-5 flex items-center justify-between gap-4 rounded-2xl border border-white/20 bg-navy/80 p-4 text-white backdrop-blur-xl transition hover:bg-navy sm:inset-x-8 sm:bottom-8 sm:p-5"
              >
                <span>
                  <span className="block font-display text-lg font-semibold leading-snug sm:text-xl">Your gift today is someone’s hope tomorrow.</span>
                  <span className="mt-1 block text-sm text-white/70">Every rupee reaches a family in need.</span>
                </span>
                <span className="flex shrink-0 items-center gap-2 rounded-full bg-red px-4 py-3 text-sm font-bold shadow-lg shadow-red/30 transition group-hover:bg-red-bright sm:px-5">
                  Donate <span className="transition-transform group-hover:translate-x-1" aria-hidden>→</span>
                </span>
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
