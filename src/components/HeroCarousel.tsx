"use client";

import { useEffect, useState } from "react";
import { Button, Eyebrow, PhotoSlot } from "@/components/ui";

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

const INTERVAL = 4000;

export default function HeroCarousel({ slides }: { slides: Slide[] }) {
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const [cause, setCause] = useState(slides[0].cause);
  const [option, setOption] = useState(slides[0].options[0]);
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
      className="relative overflow-hidden bg-navy text-white"
      aria-roledescription="carousel"
      aria-label="Our work"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      {/* Full-bleed photos sit side by side on one track that slides right to left. */}
      <div className="absolute inset-0">
        <div
          className="flex h-full transition-transform duration-700 ease-[cubic-bezier(0.65,0,0.35,1)] motion-reduce:transition-none"
          style={{ transform: `translateX(-${i * 100}%)` }}
        >
          {slides.map((s, n) => (
            <div key={n} className="h-full w-full shrink-0" aria-hidden={n !== i}>
              <PhotoSlot label={s.photo} src={s.src} preload={n === 0} sizes="100vw" className="h-full rounded-none!" />
            </div>
          ))}
        </div>
        {/* Navy fade keeps white text readable over any photo. */}
        <div className="absolute inset-0 bg-gradient-to-t from-navy via-navy/75 to-navy/30 md:bg-gradient-to-r md:from-navy/95 md:via-navy/70 md:to-navy/10" />
      </div>

      <div className="relative wrap flex min-h-[600px] items-center justify-between gap-10 pb-24 pt-16 md:min-h-[85svh] md:pb-28 md:pt-24">
        {/* All slides share one grid cell, so the height never jumps between slides. */}
        <div className="grid max-w-3xl">
          {slides.map((s, n) => (
            <div
              key={n}
              className={`col-start-1 row-start-1 transition duration-700 ease-out motion-reduce:transition-none ${n === i ? "translate-y-0 opacity-100 delay-150" : "pointer-events-none translate-y-4 opacity-0"}`}
              aria-hidden={n !== i}
              inert={n !== i}
              role="group"
              aria-roledescription="slide"
              aria-label={`${n + 1} of ${slides.length}`}
            >
              <Eyebrow light>{s.eyebrow}</Eyebrow>
              <h2 className="mt-6 text-5xl font-extrabold leading-[0.98] tracking-tight md:text-7xl">{s.title}</h2>
              <p className="mt-6 max-w-xl text-lg leading-relaxed text-white/85">{s.text}</p>
              <div className="mt-9 flex flex-wrap gap-3">
                <Button href={s.cta.href}>{s.cta.label}</Button>
                <Button href="/get-involved#support" variant="outline-light">Support our work</Button>
              </div>
            </div>
          ))}
        </div>

        <form
          action="/get-involved#support"
          className="hidden w-80 shrink-0 rounded-2xl bg-white p-6 text-navy shadow-2xl lg:block"
          aria-label="Quick donation"
        >
          <h3 className="text-center text-3xl font-extrabold">Donate</h3>
          <label className="mt-5 block text-sm text-muted">
            Select the project
            <select
              name="cause"
              value={cause}
              onChange={(e) => setCause(e.target.value)}
              className="mt-2 w-full rounded-lg border border-rule bg-white px-3 py-3 text-navy"
            >
              {[...new Set(slides.map((s) => s.cause))].map((c) => <option key={c}>{c}</option>)}
            </select>
          </label>
          <fieldset className="mt-4">
            <legend className="text-sm text-muted">Choose a way to give</legend>
            <div className="mt-2 grid grid-cols-3 gap-2">
              {options.map((o) => (
                <label key={o} className={`flex cursor-pointer items-center justify-center rounded-lg border px-2 py-2.5 text-center text-xs font-semibold leading-tight transition has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-green ${option === o ? "border-green bg-green text-white" : "border-rule hover:border-green"}`}>
                  <input type="radio" name="option" value={o} checked={option === o} onChange={() => setOption(o)} className="sr-only" />
                  {o}
                </label>
              ))}
            </div>
          </fieldset>
          <label className="mt-4 block text-sm text-muted">
            Donation amount (PKR)
            <input type="number" name="amount" min={1} required placeholder="Enter your amount" className="mt-2 w-full rounded-lg border border-rule px-3 py-3 text-navy" />
          </label>
          <button type="submit" className="mt-6 w-full rounded-lg bg-red-600 py-3 font-bold text-white transition hover:bg-red-700">
            Donate Now
          </button>
        </form>
      </div>

      <button onClick={() => go(i - 1)} aria-label="Previous slide" className="absolute left-3 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-white/30 bg-navy/30 text-xl hover:border-white md:left-6">‹</button>
      <button onClick={() => go(i + 1)} aria-label="Next slide" className="absolute right-3 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-white/30 bg-navy/30 text-xl hover:border-white md:right-6">›</button>
    </section>
  );
}
