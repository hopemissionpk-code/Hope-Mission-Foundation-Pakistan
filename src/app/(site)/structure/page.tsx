import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { Button, Eyebrow, PageIntro, PhotoSlot } from "@/components/ui";
import Icon from "@/components/Icon";
import PresidentMessage, { CoFounderMessage } from "@/components/PresidentMessage";
import { structure as s, team } from "@/lib/content";

export const metadata: Metadata = pageMeta({
  title: "Our structure",
  description: "How Hope Mission Foundation Pakistan is organized, makes decisions and reports: central leadership, departments and city chapters.",
  path: "/structure",
});

const reportIcons = ["users", "message", "flag", "book"];

export default function Structure() {
  return (
    <>
      <PageIntro eyebrow="Our structure" title="Clear roles. Shared responsibility." photo="Hope Mission Foundation Pakistan logo" photoSrc="/logo.png" contain>
        Leadership sets the vision, policy bodies give direction, and departments carry the work into every city.
      </PageIntro>

      {/* Team members */}
      <section className="bg-white">
      <div className="wrap py-20 md:py-24">
        <div className="rise text-center">
          <Eyebrow>Meet our team</Eyebrow>
          <h2 className="mt-4 text-3xl font-extrabold md:text-4xl">The people behind the mission</h2>
        </div>
        <PresidentMessage className="mt-6 !px-0" />
        <CoFounderMessage className="!px-0" />
        <div className="mt-14">
          {[1, 2, 3, 4].map((tier) => (
            <ul key={tier} className="flex flex-wrap justify-center gap-x-8 gap-y-10 border-t border-rule py-10 first:border-t-0">
              {team.filter((m) => m.tier === tier).map((m) => (
                <li key={m.name} className="rise w-full max-w-96 text-center">
                  <div className="relative ml-2 mt-2">
                    <span className="absolute -left-2 -top-2 h-full w-full rounded-md border-2 border-green" aria-hidden />
                    <PhotoSlot label={m.name} src={m.photo} className="aspect-[5/7] rounded-md" sizes="384px" />
                  </div>
                  <p className="mt-4 font-bold">{m.name}</p>
                  <p className="text-sm font-semibold text-green">{m.role}</p>
                  <p className="mt-2 text-sm italic leading-relaxed text-muted">&ldquo;{m.message}&rdquo;</p>
                </li>
              ))}
            </ul>
          ))}
        </div>
      </div>
      </section>

      {/* Decision flow as a timeline: one line through every step */}
      <section className="relative overflow-hidden bg-green-dark text-white">
        <div className="absolute -left-32 -top-32 h-96 w-96 rounded-full bg-lime/10 blur-3xl" aria-hidden />
        <div className="absolute -bottom-32 -right-32 h-96 w-96 rounded-full bg-lime/10 blur-3xl" aria-hidden />
        <div className="wrap relative py-20 md:py-28">
          <div className="reveal flex flex-col items-center text-center">
            <Eyebrow light>How decisions are made</Eyebrow>
            <h2 className="mt-4 text-3xl font-extrabold md:text-5xl">Every step is reviewed</h2>
            <p className="mt-4 max-w-xl text-white/70">No project moves forward on one person&rsquo;s word. Every idea passes through clear checks before it reaches the people we serve.</p>
          </div>
          <ol className="relative mt-16 grid gap-10 md:grid-cols-5 md:gap-6">
            {/* Connecting line: vertical on phones, horizontal through the icons on desktop. */}
            <span className="absolute bottom-8 left-8 top-8 w-0.5 bg-gradient-to-b from-lime via-lime/50 to-lime/10 md:bottom-auto md:left-[10%] md:right-[10%] md:top-8 md:h-0.5 md:w-auto md:bg-gradient-to-r" aria-hidden />
            {s.decisionFlow.map((step, i) => (
              <li key={step.title} className="reveal group relative flex gap-6 md:flex-col md:items-center md:gap-0 md:text-center">
                <span className="relative z-10 grid h-16 w-16 shrink-0 place-items-center rounded-full bg-lime text-green-dark shadow-lg shadow-lime/20 ring-8 ring-green-dark transition group-hover:scale-110">
                  <Icon name={step.icon} className="h-7 w-7" />
                  <span className="absolute -right-1 -top-1 grid h-6 w-6 place-items-center rounded-full bg-white text-xs font-extrabold text-green-dark">{i + 1}</span>
                </span>
                <div className="md:mt-6">
                  <p className="text-lg font-bold">{step.title}</p>
                  <p className="mt-2 text-sm leading-relaxed text-white/70">{step.text}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Reporting rhythm */}
      <section className="wrap py-20 md:py-24">
        <div className="reveal text-center">
          <Eyebrow>How we report</Eyebrow>
          <h2 className="mt-4 text-3xl font-extrabold md:text-4xl">Accountable at every level</h2>
        </div>
        <ul className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {s.reporting.map((r, i) => (
            <li key={r} className="reveal group rounded-2xl border border-rule bg-white p-8 text-center transition hover:-translate-y-1 hover:border-green hover:shadow-lg">
              <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-mint text-green transition group-hover:bg-green group-hover:text-white">
                <Icon name={reportIcons[i % reportIcons.length]} className="h-6 w-6" />
              </span>
              <p className="mt-5 text-lg font-bold">{r}</p>
            </li>
          ))}
        </ul>
        {/* City chapter call to action */}
        <div className="reveal relative mt-20 overflow-hidden rounded-3xl bg-gradient-to-br from-green to-green-dark p-8 text-white shadow-xl md:p-12">
          <div className="absolute -right-20 -top-20 h-64 w-64 rounded-full bg-lime/15 blur-2xl" aria-hidden />
          <div className="relative flex flex-col gap-8 md:flex-row md:items-center md:justify-between">
            <div className="flex items-start gap-5">
              <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-lime text-green-dark">
                <Icon name="pin" className="h-7 w-7" />
              </span>
              <div>
                <Eyebrow light>City chapters</Eyebrow>
                <p className="mt-3 text-2xl font-extrabold md:text-3xl">Bring Hope Mission to your city</p>
                <p className="mt-2 max-w-xl text-white/75">Build a small team, follow our 30-day plan and start serving the people around you.</p>
              </div>
            </div>
            <div className="shrink-0"><Button href="/chapters">Open a chapter →</Button></div>
          </div>
        </div>
      </section>
    </>
  );
}
