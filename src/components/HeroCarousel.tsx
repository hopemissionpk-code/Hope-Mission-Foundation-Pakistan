"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { Button, Eyebrow, PhotoSlot } from "@/components/ui";

export type Slide = {
  eyebrow: string;
  title: React.ReactNode;
  text: string;
  cta: { href: string; label: string };
  photo: string;
};

const INTERVAL = 4000;

export default function HeroCarousel({ slides, logoAlt }: { slides: Slide[]; logoAlt: string }) {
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
      <div className="grid wrap items-center gap-12 pb-20 pt-16 md:grid-cols-[1.25fr_1fr] md:pb-24 md:pt-24">
        {/* All slides share one grid cell, so the height never jumps between slides. */}
        <div className="grid">
          {slides.map((s, n) => (
            <div
              key={n}
              className={`col-start-1 row-start-1 transition-opacity duration-700 ${n === i ? "opacity-100" : "pointer-events-none opacity-0"}`}
              aria-hidden={n !== i}
              inert={n !== i}
              role="group"
              aria-roledescription="slide"
              aria-label={`${n + 1} of ${slides.length}`}
            >
              <Eyebrow light>{s.eyebrow}</Eyebrow>
              <h2 className="mt-6 text-5xl font-extrabold leading-[0.98] tracking-tight md:text-7xl">{s.title}</h2>
              <p className="mt-6 max-w-xl text-lg leading-relaxed text-white/75">{s.text}</p>
              <div className="mt-9 flex flex-wrap gap-3">
                <Button href={s.cta.href}>{s.cta.label}</Button>
                <Button href="/get-involved#support" variant="outline-light">Support our work</Button>
              </div>
            </div>
          ))}
        </div>

        <div className="relative mx-auto w-full max-w-sm md:max-w-none">
          <div className="grid">
            {slides.map((s, n) => (
              <PhotoSlot
                key={n}
                label={s.photo}
                className={`col-start-1 row-start-1 aspect-[4/3] transition-opacity duration-700 md:aspect-[4/5] ${n === i ? "opacity-100" : "opacity-0"}`}
              />
            ))}
          </div>
          <Image
            src="/logo.png"
            alt={logoAlt}
            width={176}
            height={176}
            priority
            className="absolute -top-6 left-4 h-28 w-28 rounded-full shadow-xl ring-8 ring-navy md:top-auto md:-bottom-6 md:-left-6 md:h-44 md:w-44"
          />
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
