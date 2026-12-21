"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useEffectEvent, useState } from "react";

export type Slide = {
  eyebrow: string;
  title: React.ReactNode;
  text: string;
  cta: { href: string; label: string };
  photo: string;
  src?: string;
};

const INTERVAL = 3000;

export default function HeroCarousel({ slides }: { slides: Slide[] }) {
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const show = (n: number) => setI((n + slides.length) % slides.length);
  const advance = useEffectEvent(() => show(i + 1));

  useEffect(() => {
    // No auto-advance for people who ask the OS for reduced motion.
    if (paused || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setTimeout(advance, INTERVAL);
    return () => clearTimeout(t);
  }, [i, paused, slides.length]);

  return (
    <section
      className="flex flex-col bg-white lg:min-h-[min(calc(100svh-8.65rem),54rem)]"
      aria-roledescription="carousel"
      aria-label="Our work"
      // Keyboard focus pauses the slides; a mouse click on an arrow does not.
      onFocus={(e) => setPaused(e.target.matches(":focus-visible"))}
      onBlur={() => setPaused(false)}
    >
      <div className="flex flex-1 flex-col-reverse lg:grid lg:grid-cols-[5fr_6fr]">
        {/* Left edge lines up with .wrap. All slides share one grid cell, so the height never jumps between slides. */}
        <div className="grid px-5 py-10 md:px-10 md:py-14 lg:pr-12 xl:pl-[max(4rem,calc((100vw-96rem)/2+4rem))]">
          {slides.map((s, n) => (
            <div
              key={n}
              className={`col-start-1 row-start-1 min-w-0 transition-opacity duration-500 motion-reduce:transition-none lg:self-center ${n === i ? "opacity-100 delay-200" : "pointer-events-none opacity-0"}`}
              aria-hidden={n !== i}
              inert={n !== i}
              role="group"
              aria-roledescription="slide"
              aria-label={`${n + 1} of ${slides.length}`}
            >
              <p className="font-bold text-green">{s.eyebrow}</p>
              <h2 className="mt-4 text-[2.6rem] font-semibold leading-[1.04] tracking-[-0.02em] text-navy sm:text-6xl lg:text-[3.4rem] xl:text-[4rem] 2xl:text-7xl">
                {s.title}
              </h2>
              <p className="mt-6 max-w-md text-lg leading-relaxed text-muted">{s.text}</p>
              <div className="mt-8 flex flex-wrap items-center gap-x-7 gap-y-4">
                <Link href={s.cta.href} className="inline-flex items-center rounded-md bg-green px-7 py-3.5 font-bold text-white transition hover:bg-green-dark">
                  {s.cta.label}
                </Link>
                <Link href="/donate" className="font-bold text-navy underline decoration-navy/25 decoration-2 underline-offset-[6px] transition hover:decoration-navy">
                  Support our work
                </Link>
              </div>
            </div>
          ))}
        </div>

        <div className="relative aspect-[4/3] overflow-hidden bg-mint sm:aspect-[16/9] lg:aspect-auto">
          {slides.map((s, n) => s.src && (
            <Image
              key={n}
              src={s.src}
              alt={s.photo}
              aria-hidden={n !== i}
              fill
              preload={n === 0}
              sizes="(min-width: 1024px) 55vw, 100vw"
              className={`object-cover transition-opacity duration-1000 motion-reduce:transition-none ${n === i ? "opacity-100" : "opacity-0"}`}
            />
          ))}
          <div className="absolute bottom-0 left-0 flex items-center bg-white text-navy">
            <button type="button" onClick={() => show(i - 1)} aria-label="Previous slide" className="flex h-12 w-12 items-center justify-center text-lg transition hover:bg-green hover:text-white">←</button>
            <span className="min-w-12 text-center text-sm font-bold tabular-nums" aria-hidden>{i + 1} / {slides.length}</span>
            <button type="button" onClick={() => show(i + 1)} aria-label="Next slide" className="flex h-12 w-12 items-center justify-center text-lg transition hover:bg-green hover:text-white">→</button>
          </div>
        </div>
      </div>
    </section>
  );
}
