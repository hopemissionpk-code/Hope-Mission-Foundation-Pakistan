import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import CountUp from "@/components/CountUp";
import HeroCarousel from "@/components/HeroCarousel";
import Targets from "@/components/Targets";
import { Button } from "@/components/ui";
import { cachedHeroPhotos, heroSlides } from "@/lib/hero";
import { cachedProjects } from "@/lib/projects";
import { organizationJsonLd, pageMeta } from "@/lib/seo";
import { belief, finalVision, focusAreas, impact, impactIsSample, impactPhotos, mission, org, promise, values, vision, whoWeAre } from "@/lib/content";

// One photo per focus area, in content order.
const focusPhotos = ["/impact/help.jpeg", "/impact/blood-donation.jpeg", "/impact/it-lab.jpeg", "/impact/plantation-team.jpeg", "/impact/palestine-food.jpg", "/impact/volunteers.jpeg", "/impact/young-hands.jpeg"];

const h2 = "text-[2rem] font-semibold leading-[1.12] tracking-[-0.015em] text-balance md:text-5xl";
const textLink = "font-bold text-green underline decoration-green/30 decoration-2 underline-offset-[6px] transition hover:decoration-green";

export const metadata: Metadata = pageMeta({
  description: "Hope Mission Foundation Pakistan is a welfare, non-political, non-profit organization serving people across Pakistan through education, health, relief and human rights work. Donate, volunteer or join us.",
  path: "/",
});

export default async function Home() {
  const slides = heroSlides(...(await Promise.all([cachedProjects(), cachedHeroPhotos()])));
  return (
    <div className="bg-white">
      {/* "<" escaped so the data can never close the script tag early. */}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationJsonLd).replace(/</g, "\\u003c") }} />
      <h1 className="sr-only">{org.name}: {org.taglineEn}</h1>
      <HeroCarousel slides={slides} />

      {/* Who we are */}
      <section className="wrap py-20 md:py-32">
        <div className="grid gap-10 lg:grid-cols-12 lg:gap-8">
          <h2 className={`${h2} text-navy lg:col-span-5`}>A movement of service, rights and hope.</h2>
          <div className="space-y-6 text-lg leading-relaxed text-ink/85 lg:col-span-6 lg:col-start-7">
            <p className="text-xl leading-relaxed text-navy md:text-2xl md:leading-normal">{whoWeAre.replaceAll("*", "")}</p>
            <p>
              We are a network of committed volunteers, donors, young people, well-wishers and partners who work together
              to make a real difference in the lives of people and communities across Pakistan.
            </p>
            <details className="group">
              <summary className={`${textLink} cursor-pointer list-none [&::-webkit-details-marker]:hidden`}>
                <span className="group-open:hidden">Read more</span>
                <span className="hidden group-open:inline">Read less</span>
              </summary>
              <div className="mt-6 space-y-6">
                <p>
                  Our work brings together humanitarian service and welfare, health and the protection of life, youth
                  development and skills, environment and social reform, a voice for human rights, positive social media,
                  and strengthening Pakistan.
                </p>
                <p>
                  In emergencies and disasters we reach out quickly with relief, and we stay with affected families as they
                  rebuild their lives and livelihoods, so they are stronger and better prepared for the future.
                </p>
                <p>{promise}</p>
                <p><Link href="/about" className={textLink}>Read our story</Link></p>
              </div>
            </details>
          </div>
        </div>

        <figure className="mt-14 md:mt-24">
          <div className="relative aspect-[4/3] overflow-hidden md:aspect-[21/9]">
            <Image src="/impact/volunteers.jpeg" alt="Hope Mission volunteers standing together at a Ramadan iftar programme" fill sizes="(min-width: 1536px) 1408px, 100vw" className="object-cover object-[50%_60%]" />
          </div>
          <figcaption className="mt-3 text-sm text-muted">Hope Mission volunteers at a Ramadan iftar programme.</figcaption>
        </figure>

        <div className="mt-14 grid gap-10 md:mt-20 md:grid-cols-3 md:gap-8">
          {[["Our mission", mission], ["Our vision", vision]].map(([label, text]) => (
            <div key={label} className="border-t-2 border-green pt-5">
              <h3 className="font-bold text-green">{label}</h3>
              <p className="mt-3 max-w-sm text-2xl leading-snug text-navy">{text}</p>
            </div>
          ))}
          <div className="border-t-2 border-green pt-5">
            <h3 className="font-bold text-green">Our values</h3>
            <ul className="mt-3 space-y-1.5 text-lg text-navy">{values.map((v) => <li key={v}>{v}</li>)}</ul>
          </div>
        </div>
      </section>

      {/* This month's targets */}
      <section className="bg-paper py-20 md:py-28">
        <div className="wrap">
          <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
            <div className="max-w-2xl">
              <p className="font-bold text-green">This month&apos;s targets</p>
              <h2 className={`${h2} mt-3 text-navy`}>Be a reason for someone&apos;s hope.</h2>
              <p className="mt-5 text-lg leading-relaxed text-muted">Your contribution, no matter how small, can bring hope, dignity and relief to families in need.</p>
            </div>
            <Link href="/ongoing-projects" className={`${textLink} shrink-0 self-start md:self-auto`}>See all ongoing projects</Link>
          </div>
          <div className="mt-12">
            <Suspense fallback={<div className="h-[34rem]" />}>
              <Targets />
            </Suspense>
          </div>
        </div>
      </section>

      {/* Focus areas: a plain list beside a heading that stays in view on desktop */}
      <section id="what-we-do" className="wrap scroll-mt-24 py-20 md:py-32">
        <div className="grid gap-12 lg:grid-cols-12 lg:gap-8">
          <div className="lg:sticky lg:top-48 lg:col-span-4 lg:self-start">
            <h2 className={`${h2} text-navy`}>What we do</h2>
            <p className="mt-5 max-w-sm text-lg leading-relaxed text-muted">{belief}</p>
            <div className="mt-8"><Button href="/donate">Donate now</Button></div>
          </div>
          <ul className="border-b border-rule lg:col-span-8">
            {focusAreas.map((f, i) => (
              <li key={f.title} className="grid grid-cols-[6.5rem_1fr] gap-x-5 border-t border-rule py-7 sm:grid-cols-[13rem_1fr] sm:gap-x-8 md:py-8">
                <div className="relative aspect-square self-start overflow-hidden bg-mint sm:aspect-[4/3]">
                  <Image src={focusPhotos[i]} alt="" fill sizes="(min-width: 640px) 208px, 104px" className="object-cover" />
                </div>
                <div>
                  <h3 className="text-xl font-semibold leading-snug text-navy md:text-[1.7rem]">{f.title}</h3>
                  <p className="mt-2 max-w-xl leading-relaxed text-muted md:mt-3">{f.text}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Impact numbers: the first four lead, the rest sit in a compact table */}
      <section className="bg-green-dark text-white">
        <div className="wrap py-20 md:py-28">
          <h2 className={`${h2} max-w-2xl`}>Hope, counted in lives touched.</h2>
          <dl className="mt-12 grid grid-cols-2 gap-x-6 gap-y-10 md:mt-16 lg:grid-cols-4 lg:gap-x-8">
            {impact.slice(0, 4).map((s) => (
              <div key={s.label} className="flex flex-col-reverse justify-end">
                <dt className="mt-2 text-white/80 md:text-lg">{s.label}</dt>
                <dd className="text-[2.6rem] font-semibold leading-none tracking-tight tabular-nums md:text-7xl"><CountUp value={s.value} /></dd>
              </div>
            ))}
          </dl>
          <dl className="mt-14 grid gap-x-8 border-t border-white/25 md:mt-20 md:grid-cols-2">
            {impact.slice(4).map((s) => (
              <div key={s.label} className="flex items-baseline justify-between gap-6 border-b border-white/15 py-4">
                <dt className="text-white/80">{s.label}</dt>
                <dd className="text-2xl font-semibold tabular-nums">{s.value}</dd>
              </div>
            ))}
          </dl>
          {impactIsSample && (
            <p className="mt-8 text-sm text-white/70">Sample figures shown for preview; to be updated with verified numbers.</p>
          )}
        </div>
      </section>

      {/* Photos from the field, uncropped: each row's widths follow the photos' own proportions, so heights line up */}
      <section className="wrap py-20 md:py-32">
        <h2 className={`${h2} max-w-2xl text-navy`}>Your support, on the ground.</h2>
        <div className="mt-10 columns-2 gap-3 md:mt-14 md:columns-auto md:space-y-8">
          {[impactPhotos.slice(0, 4), impactPhotos.slice(4)].map((row, r) => (
            <ul key={r} className="md:flex md:gap-5">
              {row.map((p) => (
                <li key={p.src} style={{ flex: `${p.ratio} 1 0` }} className="mb-5 min-w-0 break-inside-avoid md:mb-0">
                  <div className="relative overflow-hidden bg-mint" style={{ aspectRatio: p.ratio }}>
                    <Image src={p.src} alt="" fill sizes="(min-width: 768px) 45vw, 50vw" className="object-cover" />
                  </div>
                  <p className="mt-2.5 text-sm font-semibold text-navy">{p.title}</p>
                </li>
              ))}
            </ul>
          ))}
        </div>
      </section>

      {/* President's words */}
      <section className="bg-paper">
        <figure className="wrap grid items-center gap-10 py-20 md:grid-cols-12 md:gap-8 md:py-28">
          <div className="relative aspect-[4/5] w-full max-w-xs overflow-hidden bg-mint md:col-span-4 md:max-w-none lg:col-span-3">
            <Image src="/team/ayesha-tufail.jpeg" alt="Ayesha Tufail" fill sizes="(min-width: 768px) 33vw, 320px" className="object-cover object-top" />
          </div>
          <div className="md:col-span-8 lg:col-start-5">
            <blockquote className="text-[1.75rem] leading-[1.25] tracking-[-0.01em] text-navy text-pretty md:text-4xl lg:text-5xl lg:leading-[1.18]">
              <p>“{finalVision}”</p>
            </blockquote>
            <figcaption className="mt-8 leading-snug">
              <span className="block font-bold text-navy">Ayesha Tufail</span>
              <span className="block text-muted">Founder &amp; President, {org.short}</span>
            </figcaption>
          </div>
        </figure>
      </section>

      {/* Join us */}
      <section className="grid lg:grid-cols-2">
        <div className="relative aspect-[4/3] lg:aspect-auto lg:min-h-[38rem]">
          <Image src="/impact/team-road-iftar.jpeg" alt="Hope Mission team at a road iftar" fill sizes="(min-width: 1024px) 50vw, 100vw" className="object-cover" />
        </div>
        <div className="flex flex-col justify-center px-5 py-16 md:px-10 md:py-24 lg:px-16 xl:px-24">
          <h2 className={`${h2} max-w-xl text-navy`}>Young people lead this work. Join them.</h2>
          <p className="mt-6 max-w-lg text-lg leading-relaxed text-muted">
            Volunteer with your city team, or bring Hope Mission to your city by opening a chapter with five to seven
            committed people.
          </p>
          <div className="mt-9 flex flex-wrap items-center gap-x-8 gap-y-5">
            <Button href={org.membershipForm}>Become a member</Button>
            <Link href={org.groundTeamForm} className={textLink}>Join the ground team</Link>
            <Link href="/chapters" className={textLink}>Open a chapter</Link>
          </div>
        </div>
      </section>
    </div>
  );
}
