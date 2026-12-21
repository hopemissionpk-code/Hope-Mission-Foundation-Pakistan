"use client";

import Link from "next/link";
import { useRef } from "react";
import { PhotoSlot } from "@/components/ui";
import { projectHref } from "@/lib/content";

type Project = { slug: string; title: string; text: string; photo?: string; goal: number; raised: number };

const pkr = (n: number) => `Rs ${n.toLocaleString("en-PK")}`;

// targets: fundraising targets from the task planner, which have no project page to link to.
// grid: wrap the cards into rows instead of one scrolling row.
export default function ProjectSlider({ projects, targets, grid }: { projects: Project[]; targets?: boolean; grid?: boolean }) {
  const track = useRef<HTMLUListElement>(null);
  // Scroll by one card width (card + gap).
  const scroll = (dir: 1 | -1) => {
    const el = track.current;
    const card = el?.querySelector("li");
    if (el && card) el.scrollBy({ left: dir * (card.offsetWidth + 24), behavior: "smooth" });
  };

  // Few cards share the row instead of leaving a gap; the arrows show only where cards run past the edge.
  const width = projects.length <= 2 ? "sm:w-[calc(50%-12px)]" : projects.length === 3 ? "sm:w-[calc(50%-12px)] lg:w-[calc(33.333%-16px)]" : "sm:w-[calc(50%-12px)] lg:w-[calc(33.333%-16px)] xl:w-[calc(25%-18px)]";
  const arrows = projects.length <= 2 ? "hidden" : projects.length === 3 ? "hidden md:flex lg:hidden" : "hidden md:flex";

  return (
    <div>
      <ul
        ref={track}
        className={grid ? "grid gap-6 sm:grid-cols-2 lg:grid-cols-3" : "-mx-5 flex snap-x snap-mandatory scroll-px-5 gap-6 overflow-x-auto px-5 [scrollbar-width:none] md:mx-0 md:scroll-px-0 md:px-0 [&::-webkit-scrollbar]:hidden"}
      >
        {projects.map((p) => {
          // Task-planner targets have no project page; a real project slug (blood donation) keeps its links.
          const target = targets && p.slug !== "blood-donation";
          const pct = p.goal ? Math.round((p.raised / p.goal) * 100) : 0;
          return (
            <li key={p.slug} className={grid ? "" : `w-[82%] shrink-0 snap-start ${width}`}>
              <article className="flex h-full flex-col overflow-hidden rounded-md border border-rule bg-white">
                <div className="relative aspect-[3/2] overflow-hidden">
                  <PhotoSlot label={p.title} src={p.photo} sizes="(min-width: 1280px) 25vw, (min-width: 640px) 50vw, 85vw" className="h-full rounded-none!" />
                </div>
                <div className="flex flex-1 flex-col p-6 md:p-7">
                  <h3 className="text-2xl font-semibold leading-snug text-navy">{p.title}</h3>
                  <p className="mt-3 leading-relaxed text-muted">
                    {p.text}{" "}
                    {!target && <Link href={projectHref(p.slug)} className="font-semibold text-green underline decoration-green/30 underline-offset-4 hover:decoration-green">
                      Learn more
                    </Link>}
                  </p>

                  <div className="mt-auto pt-7">
                    {p.goal > 0 && <>
                    <div className="h-1.5 overflow-hidden bg-mint" role="progressbar" aria-valuemin={0} aria-valuemax={p.goal} aria-valuenow={p.raised} aria-label={`${p.title} funding`}>
                      <div className="h-full bg-green" style={{ width: `${Math.min(100, pct)}%` }} />
                    </div>
                    <div className="mt-3 flex items-baseline justify-between gap-3 text-sm tabular-nums text-muted">
                      <span><span className="text-base font-extrabold text-navy">{pkr(p.raised)}</span> raised of {pkr(p.goal)}</span>
                      <span className="shrink-0 font-bold text-green">{pct}% funded</span>
                    </div>
                    </>}
                    <Link
                      href={`/donate?project=${p.slug}#donate-form`}
                      className="mt-6 flex items-center justify-center rounded-md bg-red px-5 py-3 text-sm font-bold text-white transition hover:bg-red-bright"
                    >
                      {target ? "Support this target" : "Support this project"}
                    </Link>
                    {p.slug === "blood-donation" && (
                      <Link href="/blood-donation" className="mt-3 flex items-center justify-center rounded-md border border-navy/25 px-5 py-3 text-sm font-bold text-navy transition hover:border-navy hover:bg-navy hover:text-white">
                        Donate blood
                      </Link>
                    )}
                  </div>
                </div>
              </article>
            </li>
          );
        })}
      </ul>

      {!grid && (
        <div className={`mt-6 justify-end gap-2 ${arrows}`}>
          {([[-1, "Previous projects", "←"], [1, "Next projects", "→"]] as const).map(([dir, label, arrow]) => (
            <button key={label} type="button" onClick={() => scroll(dir)} aria-label={label} className="flex h-12 w-12 items-center justify-center rounded-md border border-navy/25 text-lg text-navy transition hover:bg-navy hover:text-white">
              {arrow}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
