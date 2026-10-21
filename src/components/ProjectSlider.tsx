"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { PhotoSlot } from "@/components/ui";

type Project = { slug: string; title: string; text: string; photo?: string; goal: number; raised: number };

const pkr = (n: number) => `Rs ${n.toLocaleString("en-PK")}`;

export default function ProjectSlider({ projects }: { projects: Project[] }) {
  const track = useRef<HTMLUListElement>(null);
  // Scroll by one card width (card + gap).
  const scroll = (dir: 1 | -1) => {
    const el = track.current;
    const card = el?.querySelector("li");
    if (el && card) el.scrollBy({ left: dir * (card.offsetWidth + 24), behavior: "smooth" });
  };

  // Page scroll nudges the cards left: moving the slider through the viewport sweeps the track once.
  // Applied as a delta so arrow clicks and swipes keep their position.
  useEffect(() => {
    const el = track.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const progress = () => {
      const r = el.getBoundingClientRect();
      return Math.min(1, Math.max(0, (innerHeight - r.top) / (innerHeight + r.height)));
    };
    let last = progress();
    let frame = 0;
    const onScroll = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const p = progress();
        el.scrollLeft += (p - last) * (el.scrollWidth - el.clientWidth);
        last = p;
      });
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <div className="relative">
      <ul
        ref={track}
        className="-mx-5 flex gap-6 overflow-x-auto px-5 pb-10 pt-2 [scrollbar-width:none] md:mx-0 md:px-0 [&::-webkit-scrollbar]:hidden"
      >
        {projects.map((p) => {
          const pct = Math.round((p.raised / p.goal) * 100);
          return (
            <li key={p.slug} className="w-[82%] shrink-0 sm:w-[calc(50%-12px)] lg:w-[calc(33.333%-16px)] xl:w-[calc(25%-18px)]">
              <article className="group flex h-full flex-col overflow-hidden rounded-3xl bg-white shadow-[0_1px_2px_rgb(0_0_0/0.04),0_12px_32px_-12px_rgb(36_46_56/0.18)] ring-1 ring-navy/5 transition duration-300 hover:shadow-[0_2px_4px_rgb(0_0_0/0.04),0_28px_48px_-16px_rgb(36_46_56/0.3)] motion-safe:hover:-translate-y-1.5">
                <div className="relative aspect-[4/3] overflow-hidden">
                  <PhotoSlot label={p.title} src={p.photo} sizes="(min-width: 1280px) 25vw, (min-width: 640px) 50vw, 85vw" className="h-full rounded-none! transition duration-700 motion-safe:group-hover:scale-105" />
                  <div className="absolute inset-0 bg-gradient-to-t from-navy/50 to-transparent to-50%" aria-hidden />
                  <span className="absolute right-4 top-4 rounded-full bg-white/90 px-3 py-1 text-xs font-extrabold tabular-nums text-green shadow-sm backdrop-blur">{pct}% funded</span>
                </div>
                <div className="flex flex-1 flex-col p-6 md:p-7">
                  <h3 className="font-display text-2xl font-semibold leading-snug text-navy">{p.title}</h3>
                  <p className="mt-3 text-sm leading-relaxed text-muted">
                    {p.text}{" "}
                    <Link href={`/projects#${p.slug}`} className="font-semibold text-green underline decoration-green/30 underline-offset-4 hover:decoration-green">
                      Learn more
                    </Link>
                  </p>

                  <div className="mt-auto pt-7">
                    <div className="h-2 overflow-hidden rounded-full bg-mint" role="progressbar" aria-valuemin={0} aria-valuemax={p.goal} aria-valuenow={p.raised} aria-label={`${p.title} funding`}>
                      <div className="h-full rounded-full bg-gradient-to-r from-green to-lime" style={{ width: `${Math.min(100, pct)}%` }} />
                    </div>
                    <div className="mt-3 flex items-baseline justify-between gap-3 text-sm">
                      <span><span className="block font-extrabold text-navy">{pkr(p.raised)}</span><span className="text-xs text-muted">raised</span></span>
                      <span className="text-right"><span className="block font-bold text-navy/70">{pkr(p.goal)}</span><span className="text-xs text-muted">goal</span></span>
                    </div>
                    <Link
                      href={`/donate?project=${p.slug}#donate-form`}
                      className="mt-6 flex items-center justify-center gap-2 rounded-full bg-navy px-5 py-3 text-sm font-bold text-white transition hover:bg-red"
                    >
                      Support this project <span className="transition-transform group-hover:translate-x-1" aria-hidden>→</span>
                    </Link>
                  </div>
                </div>
              </article>
            </li>
          );
        })}
      </ul>

      <button
        onClick={() => scroll(-1)}
        aria-label="Previous projects"
        className="absolute -left-5 top-[28%] hidden h-12 w-12 items-center justify-center rounded-full bg-white text-xl text-navy shadow-xl ring-1 ring-navy/5 transition hover:bg-navy hover:text-white md:flex"
      >
        ‹
      </button>
      <button
        onClick={() => scroll(1)}
        aria-label="Next projects"
        className="absolute -right-5 top-[28%] hidden h-12 w-12 items-center justify-center rounded-full bg-white text-xl text-navy shadow-xl ring-1 ring-navy/5 transition hover:bg-navy hover:text-white md:flex"
      >
        ›
      </button>
    </div>
  );
}
