import type { Metadata } from "next";
import { Button, Eyebrow, PageIntro } from "@/components/ui";
import { chapter as c } from "@/lib/content";

export const metadata: Metadata = {
  title: "City chapters",
  description: "Open a Hope Mission chapter in your city: the team, the 30-day launch plan and the checklist.",
};

export default function Chapters() {
  return (
    <>
      <PageIntro eyebrow="City chapters" title="Bring Hope Mission to your city." photo="A city team meeting">
        Every chapter is a strong, organized and active team of committed people. Here is exactly how one starts.
      </PageIntro>

      {/* Team */}
      <section className="grid wrap gap-14 py-20 md:grid-cols-2">
        <div>
          <Eyebrow>The core team</Eyebrow>
          <p className="mt-5 text-3xl font-extrabold tracking-tight">{c.teamSize}</p>
          <ul className="mt-8 grid grid-cols-2 gap-3">
            {c.team.map((t) => <li key={t} className="rounded-xl border border-rule bg-white px-4 py-3 font-semibold">{t}</li>)}
          </ul>
        </div>
        <div>
          <Eyebrow>Departments in every city</Eyebrow>
          <ul className="mt-8 space-y-3">
            {c.departments.map((d) => (
              <li key={d} className="flex items-center gap-4 border-b border-rule pb-3 text-lg font-semibold">
                <span className="h-2 w-2 bg-green" aria-hidden />{d}
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* 30-day plan */}
      <section className="bg-navy text-white">
        <div className="wrap py-20 md:py-24">
          <Eyebrow light>The first month</Eyebrow>
          <h2 className="mt-5 text-3xl font-extrabold tracking-tight md:text-5xl">30-day launch plan</h2>
          <ol className="mt-14 grid gap-px overflow-hidden rounded-2xl bg-white/10 md:grid-cols-4">
            {c.plan.map((w) => (
              <li key={w.week} className="bg-navy p-7">
                <p className="text-sm font-bold text-lime">{w.week}</p>
                <h3 className="mt-2 text-xl font-bold">{w.title}</h3>
                <ul className="mt-5 space-y-2 text-white/75">
                  {w.items.map((i) => <li key={i}>{i}</li>)}
                </ul>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Checklist + monthly */}
      <section className="grid wrap gap-14 py-20 md:grid-cols-2">
        <div>
          <Eyebrow>Launch checklist</Eyebrow>
          <ul className="mt-8 space-y-3">
            {c.checklist.map((i) => (
              <li key={i} className="flex items-center gap-4 text-lg">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded border-2 border-green text-green" aria-hidden>✓</span>
                {i}
              </li>
            ))}
          </ul>
        </div>
        <div className="rounded-2xl bg-mint p-8">
          <Eyebrow>Every month, at minimum</Eyebrow>
          <ul className="mt-6 space-y-3 text-xl font-bold">
            {c.monthly.map((m) => <li key={m}>{m}</li>)}
          </ul>
        </div>
      </section>

      <section id="apply" className="border-t border-rule bg-mint">
        <div className="flex wrap flex-wrap items-center justify-between gap-6 py-14">
          <div>
            <p className="text-2xl font-bold">Ready to lead in your city?</p>
            {/* shortcut: application form needs the database stage; contact route until then */}
            <p className="mt-1 text-muted">The online application form is coming soon. Until then, reach out directly.</p>
          </div>
          <Button href="/contact">Apply to open a chapter</Button>
        </div>
      </section>
    </>
  );
}
