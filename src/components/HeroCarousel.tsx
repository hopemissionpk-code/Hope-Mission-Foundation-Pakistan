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
};

const INTERVAL = 4000;

export default function HeroCarousel({ slides }: { slides: Slide[] }) {
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const go = (n: number) => setI((n + slides.length) % slides.length);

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

      <div className="relative wrap flex min-h-[600px] items-center pb-24 pt-16 md:min-h-[85svh] md:pb-28 md:pt-24">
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
      </div>

      <div className="absolute inset-x-0 bottom-6 flex wrap items-center gap-4">
        <button onClick={() => go(i - 1)} aria-label="Previous slide" className="flex h-9 w-9 items-center justify-center rounded-full border border-white/30 hover:border-white">‹</button>
        <div className="flex gap-2">
          {slides.map((_, n) => (
            <button
              key={n}
              onClick={() => go(n)}
              aria-label={`Show slide ${n + 1}`}
              aria-current={n === i}
              className={`h-1.5 rounded-full transition-all ${n === i ? "w-10 bg-lime" : "w-4 bg-white/35 hover:bg-white/60"}`}
            />
          ))}
        </div>
        <button onClick={() => go(i + 1)} aria-label="Next slide" className="flex h-9 w-9 items-center justify-center rounded-full border border-white/30 hover:border-white">›</button>
      </div>
    </section>
  );
}
