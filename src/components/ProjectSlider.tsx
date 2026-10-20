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
        className="-mx-5 flex gap-6 overflow-x-auto px-5 pb-6 [scrollbar-width:none] md:mx-0 md:px-0 [&::-webkit-scrollbar]:hidden"
      >
        {projects.map((p) => (
          <li key={p.slug} className="w-[85%] shrink-0 sm:w-[calc(50%-12px)] lg:w-[calc(33.333%-16px)] xl:w-[calc(25%-18px)]">
            <article className="flex h-full flex-col overflow-hidden rounded-2xl border border-rule bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-lg">
              <PhotoSlot label={p.title} src={p.photo} sizes="(min-width: 1280px) 25vw, (min-width: 640px) 50vw, 85vw" className="aspect-[16/10] rounded-none" />
              <div className="flex flex-1 flex-col p-6">
                <h3 className="text-xl font-bold leading-snug text-navy">{p.title}</h3>
                <p className="mt-3 text-sm leading-relaxed text-muted">
                  {p.text}{" "}
                  <Link href={`/projects#${p.slug}`} className="font-semibold text-green underline underline-offset-2">
                    Learn more
                  </Link>
                </p>

                <div className="mt-auto pt-6">
                  <div className="flex items-baseline justify-between text-sm">
                    <span className="font-bold text-navy">{pkr(p.raised)} <span className="font-normal text-muted">raised</span></span>
                    <span className="font-bold text-green">{Math.round((p.raised / p.goal) * 100)}%</span>
                  </div>
                  <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-mint" role="progressbar" aria-valuemin={0} aria-valuemax={p.goal} aria-valuenow={p.raised} aria-label={`${p.title} funding`}>
                    <div className="h-full rounded-full bg-green" style={{ width: `${Math.min(100, (p.raised / p.goal) * 100)}%` }} />
                  </div>
                  <p className="mt-2 text-xs text-muted">Goal: {pkr(p.goal)}</p>
                  <Link
                    href="/get-involved#support"
                    className="mt-5 block rounded-full bg-red px-5 py-3 text-center text-sm font-bold text-white transition hover:bg-red-bright"
                  >
                    Support this project
                  </Link>
                </div>
              </div>
            </article>
          </li>
        ))}
      </ul>

      <button
        onClick={() => scroll(-1)}
        aria-label="Previous projects"
        className="absolute -left-5 top-[30%] hidden h-11 w-11 items-center justify-center rounded-full border border-rule bg-white text-xl shadow-md hover:text-green md:flex"
      >
        ‹
      </button>
      <button
        onClick={() => scroll(1)}
        aria-label="Next projects"
        className="absolute -right-5 top-[30%] hidden h-11 w-11 items-center justify-center rounded-full border border-rule bg-white text-xl shadow-md hover:text-green md:flex"
      >
        ›
      </button>
    </div>
  );
}
