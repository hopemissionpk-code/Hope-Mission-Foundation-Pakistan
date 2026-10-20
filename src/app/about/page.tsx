import type { Metadata } from "next";
import { Eyebrow, PageIntro, PhotoSlot } from "@/components/ui";
import { belief, focusAreas, howWeWork, mission, promise, values, vision, whoWeAre } from "@/lib/content";

export const metadata: Metadata = { title: "About us", description: whoWeAre.replaceAll("*", "") };

export default function About() {
  return (
    <>
      <PageIntro eyebrow="Who we are" title="Service, rights and hope — for every human being." photo="Our volunteers">
        <p>{whoWeAre.replaceAll("*", "")}</p>
        <p className="mt-4">{belief}</p>
      </PageIntro>

      {/* Mission & vision */}
      <section className="grid wrap gap-px overflow-hidden py-20 md:grid-cols-2">
        <div className="border-l-4 border-green py-2 pl-6 md:pr-10">
          <Eyebrow>Our mission</Eyebrow>
          <p className="mt-5 text-2xl font-bold leading-snug md:text-3xl">{mission}</p>
        </div>
        <div className="mt-12 border-l-4 border-navy py-2 pl-6 md:mt-0">
          <Eyebrow>Our vision</Eyebrow>
          <p className="mt-5 text-2xl font-bold leading-snug md:text-3xl">{vision}</p>
        </div>
      </section>

      {/* What we do */}
      <section className="border-y border-rule bg-mint">
        <div className="wrap py-20">
          <Eyebrow>What we do</Eyebrow>
          <div className="mt-12 grid gap-x-14 gap-y-12 md:grid-cols-2">
            {focusAreas.map((f, i) => (
              <div key={f.title} className="flex gap-5">
                <span className="mt-1 text-sm font-bold tabular-nums text-green">{String(i + 1).padStart(2, "0")}</span>
                <div>
                  <h2 className="text-xl font-bold">{f.title}</h2>
                  <p className="mt-2 leading-relaxed text-muted">{f.text}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How we work + values */}
      <section className="grid wrap gap-14 py-20 md:grid-cols-[1fr_1fr]">
        <div>
          <Eyebrow>How we work</Eyebrow>
          <ul className="mt-8 space-y-5">
            {howWeWork.map((w) => (
              <li key={w} className="flex gap-4 text-lg">
                <span className="mt-2.5 h-2 w-2 shrink-0 bg-green" aria-hidden />
                {w}
              </li>
            ))}
          </ul>
        </div>
        <PhotoSlot label="Team at work" className="aspect-[4/3] md:aspect-auto md:min-h-80" />
      </section>

      <section className="bg-navy text-white">
        <div className="wrap py-20">
          <Eyebrow light>Our values</Eyebrow>
          <ul className="mt-8 flex flex-wrap gap-3">
            {values.map((v) => (
              <li key={v} className="rounded-full border border-white/25 px-5 py-2.5 text-lg font-semibold">{v}</li>
            ))}
          </ul>
          <div className="mt-16 max-w-3xl border-t border-white/15 pt-10">
            <Eyebrow light>Our promise</Eyebrow>
            <p className="mt-5 text-xl leading-relaxed text-white/85 md:text-2xl">{promise}</p>
          </div>
        </div>
      </section>
    </>
  );
}
