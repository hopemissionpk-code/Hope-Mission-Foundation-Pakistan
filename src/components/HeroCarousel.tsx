"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";

export type Slide = {
  eyebrow: string;
  title: React.ReactNode;
  text: string;
  cta: { href: string; label: string };
  photo: string;
  src?: string;
  /** Project name shown on the donation card for this slide. */
  cause: string;
  /** Ways to give for this cause. */
  options: string[];
};

const INTERVAL = 6000;
// Quick-pick amounts (PKR) under the donation card's amount field.
const AMOUNTS = [1000, 5000, 10000];

export default function HeroCarousel({ slides }: { slides: Slide[] }) {
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const [cause, setCause] = useState(slides[0].cause);
  const [option, setOption] = useState(slides[0].options[0]);
  const [amount, setAmount] = useState("");
  const go = (n: number) => setI((n + slides.length) % slides.length);

  // The card follows the slide on screen.
  useEffect(() => setCause(slides[i].cause), [i, slides]);
  const options = slides.find((s) => s.cause === cause)!.options;
  useEffect(() => setOption(options[0]), [options]);

  useEffect(() => {
    // No auto-advance for people who ask the OS for reduced motion.
    if (paused || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setTimeout(() => setI((n) => (n + 1) % slides.length), INTERVAL);
    return () => clearTimeout(t);
  }, [i, paused, slides.length]);

  return (
    <section
      className="relative isolate flex min-h-[calc(100svh-5rem)] flex-col overflow-hidden bg-navy text-white md:min-h-[calc(100svh-8.65rem)]"
      aria-roledescription="carousel"
      aria-label="Our work"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      {/* Photos cross-fade; the one on screen slowly zooms out for a little life. */}
      <div className="absolute inset-0 -z-10">
        {slides.map((s, n) => (
          <div key={n} aria-hidden className={`absolute inset-0 transition-opacity duration-1000 ease-out motion-reduce:transition-none ${n === i ? "opacity-100" : "opacity-0"}`}>
            {s.src && (
              <Image
                src={s.src}
                alt=""
                fill
                preload={n === 0}
                sizes="100vw"
                className={`object-cover transition-transform ease-out motion-reduce:transition-none ${n === i ? "scale-100 duration-[7000ms]" : "scale-110 duration-0"}`}
              />
            )}
          </div>
        ))}
        {/* Navy fades keep white text readable over any photo: bottom-up on phones, left-to-right on desktop. */}
        <div className="absolute inset-0 bg-gradient-to-t from-navy via-navy/80 to-navy/20 lg:bg-gradient-to-r lg:from-navy lg:via-navy/75 lg:to-navy/5" />
        <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-navy to-transparent" />
      </div>

      <div className="wrap flex flex-1 flex-col justify-end gap-10 pb-6 pt-24 lg:flex-row lg:items-center lg:justify-between lg:pb-32 lg:pt-20">
        {/* All slides share one grid cell, so the height never jumps between slides. */}
        <div className="grid max-w-3xl">
          {slides.map((s, n) => (
            <div
              key={n}
              className={`col-start-1 row-start-1 self-end transition duration-700 ease-out motion-reduce:transition-none lg:self-center ${n === i ? "translate-y-0 opacity-100 delay-300" : "pointer-events-none translate-y-6 opacity-0 duration-300"}`}
              aria-hidden={n !== i}
              inert={n !== i}
              role="group"
              aria-roledescription="slide"
              aria-label={`${n + 1} of ${slides.length}`}
            >
              <p className="inline-flex items-center gap-2.5 rounded-full border border-white/15 bg-white/10 py-1.5 pl-2 pr-4 text-[11px] font-bold uppercase tracking-[0.18em] text-white/90 backdrop-blur-md sm:text-xs">
                <span className="h-2 w-2 rounded-full bg-lime shadow-[0_0_12px] shadow-lime" aria-hidden />
                {s.eyebrow}
              </p>
              <h2 className="mt-6 font-display text-[2.6rem] font-semibold leading-[1.02] tracking-tight sm:text-6xl md:text-7xl xl:text-[5.5rem] [&_span]:font-normal [&_span]:italic">
                {s.title}
              </h2>
              <p className="mt-5 max-w-xl text-base leading-relaxed text-white/80 md:mt-7 md:text-lg">{s.text}</p>
              <div className="mt-8 flex flex-wrap gap-3 md:mt-10">
                <Link href={s.cta.href} className="group inline-flex items-center gap-2 rounded-full bg-red px-7 py-3.5 text-sm font-bold text-white shadow-lg shadow-red/30 transition hover:bg-red-bright hover:shadow-red/50">
                  {s.cta.label}
                  <span className="transition-transform group-hover:translate-x-1" aria-hidden>→</span>
                </Link>
                <Link href="/donate" className="inline-flex items-center rounded-full border border-white/25 bg-white/5 px-7 py-3.5 text-sm font-bold text-white backdrop-blur-md transition hover:border-white/60 hover:bg-white/15">
                  Support our work
                </Link>
              </div>
            </div>
          ))}
        </div>

        {/* Dark frosted card so it sits in the photo rather than on top of it. */}
        <form
          action="/donate#donate-form"
          className="relative hidden w-[21rem] shrink-0 overflow-hidden rounded-3xl border border-white/15 bg-navy/60 p-6 shadow-2xl shadow-black/50 backdrop-blur-2xl lg:block xl:w-[22rem]"
          aria-label="Quick donation"
        >
          <span className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-lime via-green to-lime" aria-hidden />
          <div className="flex items-center justify-between">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-lime">Make a difference</p>
              <h3 className="mt-1 font-display text-2xl font-semibold">Donate today</h3>
            </div>
            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-lime/15 text-xl text-lime" aria-hidden>♥</span>
          </div>

          <label className="mt-5 block text-[11px] font-semibold uppercase tracking-wider text-white/60">
            Project
            <span className="relative mt-1.5 block">
              <select
                name="cause"
                value={cause}
                onChange={(e) => setCause(e.target.value)}
                className="w-full cursor-pointer appearance-none rounded-xl border border-white/15 bg-white/10 py-2.5 pl-3.5 pr-10 text-sm font-semibold normal-case tracking-normal text-white outline-none transition hover:border-white/30 focus:border-lime focus:ring-2 focus:ring-lime/30"
              >
                {[...new Set(slides.map((s) => s.cause))].map((c) => <option key={c} className="text-navy">{c}</option>)}
              </select>
              <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-xs text-white/60" aria-hidden>▼</span>
            </span>
          </label>

          <fieldset className="mt-4">
            <legend className="text-[11px] font-semibold uppercase tracking-wider text-white/60">Way to give</legend>
            <div className="mt-1.5 flex gap-1 rounded-xl border border-white/10 bg-white/5 p-1">
              {options.map((o) => (
                <label key={o} className={`flex flex-1 cursor-pointer items-center justify-center rounded-lg px-2 py-2 text-center text-xs font-bold leading-tight transition has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-lime ${option === o ? "bg-lime text-navy shadow-md shadow-lime/20" : "text-white/75 hover:bg-white/10 hover:text-white"}`}>
                  <input type="radio" name="option" value={o} checked={option === o} onChange={() => setOption(o)} className="sr-only" />
                  {o}
                </label>
              ))}
            </div>
          </fieldset>

          <label className="mt-4 block text-[11px] font-semibold uppercase tracking-wider text-white/60">
            Amount
            <span className="relative mt-1.5 block">
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-bold text-white/50">PKR</span>
              <input
                type="number"
                name="amount"
                min={1}
                required
                placeholder="5,000"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="w-full rounded-xl border border-white/15 bg-white/10 py-2.5 pl-14 pr-3.5 text-sm font-semibold text-white outline-none transition placeholder:text-white/35 hover:border-white/30 focus:border-lime focus:ring-2 focus:ring-lime/30"
              />
            </span>
          </label>
          <div className="mt-2 grid grid-cols-3 gap-1.5">
            {AMOUNTS.map((a) => (
              <button key={a} type="button" onClick={() => setAmount(String(a))} aria-pressed={amount === String(a)} className={`rounded-lg border py-1.5 text-xs font-bold tabular-nums transition ${amount === String(a) ? "border-lime bg-lime/15 text-lime" : "border-white/10 text-white/70 hover:border-white/30 hover:text-white"}`}>
                {a.toLocaleString("en-PK")}
              </button>
            ))}
          </div>

          <button type="submit" className="group mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-red py-3 font-bold text-white shadow-lg shadow-red/30 transition hover:bg-red-bright">
            Donate now
            <span className="transition-transform group-hover:translate-x-1" aria-hidden>→</span>
          </button>
          <p className="mt-3 text-center text-xs text-white/55">Every rupee reaches a family in need.</p>
        </form>
      </div>

      {/* Controls: counter, one progress bar per slide, and arrows. */}
      <div className="wrap pb-8 lg:absolute lg:inset-x-0 lg:bottom-0 lg:pb-10">
        <div className="flex items-center gap-4 md:gap-6">
          <p className="shrink-0 text-sm font-bold tabular-nums text-white/90" aria-live="polite">
            {String(i + 1).padStart(2, "0")} <span className="text-white/40">/ {String(slides.length).padStart(2, "0")}</span>
          </p>
          <div className="flex flex-1 gap-1.5 lg:max-w-md">
            {slides.map((s, n) => (
              <button key={n} type="button" onClick={() => go(n)} aria-label={`Show slide ${n + 1}: ${s.cause}`} aria-current={n === i} className="group h-6 flex-1 py-2.5">
                <span className="block h-full overflow-hidden rounded-full bg-white/20 transition group-hover:bg-white/40">
                  {n < i && <span className="block h-full bg-white/70" />}
                  {n === i && (
                    <span key={`${i}-${paused}`} className={`block h-full bg-lime ${paused ? "" : "hero-fill"}`} style={{ "--d": `${INTERVAL}ms` } as React.CSSProperties} />
                  )}
                </span>
              </button>
            ))}
          </div>
          <div className="flex shrink-0 gap-2">
            <button type="button" onClick={() => go(i - 1)} aria-label="Previous slide" className="flex h-11 w-11 items-center justify-center rounded-full border border-white/25 bg-white/5 text-xl backdrop-blur-md transition hover:border-white hover:bg-white hover:text-navy">‹</button>
            <button type="button" onClick={() => go(i + 1)} aria-label="Next slide" className="flex h-11 w-11 items-center justify-center rounded-full border border-white/25 bg-white/5 text-xl backdrop-blur-md transition hover:border-white hover:bg-white hover:text-navy">›</button>
          </div>
        </div>
      </div>
    </section>
  );
}
