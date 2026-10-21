import type { Metadata } from "next";
import { Button, Eyebrow, PageIntro, PhotoSlot } from "@/components/ui";
import Icon from "@/components/Icon";
import { structure as s, team } from "@/lib/content";

export const metadata: Metadata = {
  title: "Our structure",
  description: "How Hope Mission Foundation Pakistan is organized, makes decisions and reports.",
};

// One level of the org chart: a label, its boxes, and a vertical connector down to the next level.
function Level({ label, last, children }: { label: string; last?: boolean; children: React.ReactNode }) {
  return (
    <div className="reveal flex flex-col items-center">
      <p className="mb-5 rounded-full bg-mint px-4 py-1.5 text-xs font-bold uppercase tracking-[0.18em] text-green">{label}</p>
      <div className="flex flex-wrap justify-center gap-4">{children}</div>
      {!last && <span className="my-4 h-12 w-0.5 bg-gradient-to-b from-green/60 to-green/10" aria-hidden />}
    </div>
  );
}

function Node({ title, note, tone = "white", icon }: { title: string; note?: string; tone?: "white" | "green" | "navy"; icon?: string }) {
  const styles = {
    white: "bg-white border border-rule text-ink hover:border-green",
    green: "bg-green text-white",
    navy: "bg-navy text-white",
  }[tone];
  return (
    <div className={`flex min-w-52 items-center gap-4 rounded-2xl px-6 py-5 shadow-sm transition hover:-translate-y-1 hover:shadow-lg ${styles}`}>
      {icon && (
        <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl ${tone === "white" ? "bg-mint text-green" : "bg-white/15 text-lime"}`}>
          <Icon name={icon} className="h-5 w-5" />
        </span>
      )}
      <div className="text-left">
        <p className="font-bold">{title}</p>
        {note && <p className={`text-sm ${tone === "white" ? "text-muted" : "text-white/70"}`}>{note}</p>}
      </div>
    </div>
  );
}

const reportIcons = ["users", "message", "flag", "book"];

export default function Structure() {
  return (
    <>
      <PageIntro eyebrow="Our structure" title="Clear roles. Shared responsibility." photo="Our team at work" photoSrc="/impact/plantation-team.jpeg">
        Leadership sets the vision, policy bodies give direction, and departments carry the work into every city.
      </PageIntro>

      {/* Team members */}
      <section className="wrap py-20 md:py-24">
        <div className="reveal text-center">
          <Eyebrow>Meet our team</Eyebrow>
          <h2 className="mt-4 text-3xl font-extrabold md:text-4xl">The people behind the mission</h2>
        </div>
        <ul className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {team.map((m) => (
            <li key={m.name} className="reveal overflow-hidden rounded-2xl border border-rule bg-white text-center transition hover:-translate-y-1 hover:border-green hover:shadow-lg">
              <PhotoSlot label={m.name} src={m.photo} className="aspect-square rounded-none" sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw" />
              <div className="p-6">
                <p className="text-lg font-bold">{m.name}</p>
                <p className="mt-1 text-sm font-semibold text-green">{m.role}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>

      {/* Org chart, top to bottom */}
      <section className="bg-paper">
        <div className="wrap py-20 md:py-28">
          <div className="reveal mx-auto max-w-2xl text-center">
            <Eyebrow>How we are organized</Eyebrow>
            <h2 className="mt-4 text-3xl font-extrabold md:text-4xl">From vision to every city</h2>
          </div>
          <div className="mt-14">
            <Level label="Founding leadership">
              {s.founding.map((r) => <Node key={r.role} title={r.role} note={r.note} tone="navy" icon="flag" />)}
            </Level>
            <Level label="Policy-making bodies">
              {s.policy.map((p) => <Node key={p} title={p} tone="green" icon="users" />)}
            </Level>
            <Level label="Executive leadership">
              {s.executive.map((r) => <Node key={r.role} title={r.role} note={r.note || undefined} icon="home" />)}
            </Level>
            <Level label="Core departments">
              {s.core.map((d) => (
                <div key={d.name} className="max-w-md rounded-2xl border border-rule bg-white p-6 text-left shadow-sm">
                  <p className="text-lg font-bold">{d.name}</p>
                  {d.items.length > 0 && (
                    <ul className="mt-3 flex flex-wrap gap-2">
                      {d.items.map((i) => <li key={i} className="rounded-full bg-mint px-3 py-1 text-sm font-semibold text-green">{i}</li>)}
                    </ul>
                  )}
                </div>
              ))}
            </Level>
            <Level label="Specialized departments" last>
              {s.specialized.map((d) => <Node key={d} title={d} icon="heart" />)}
            </Level>
          </div>
        </div>
      </section>

      {/* Decision flow as a left-to-right pipeline */}
      <section className="relative overflow-hidden bg-green-dark text-white">
        <div className="absolute -left-32 -top-32 h-96 w-96 rounded-full bg-lime/10 blur-3xl" aria-hidden />
        <div className="wrap relative py-20 md:py-24">
          <div className="reveal text-center">
            <Eyebrow light>How decisions are made</Eyebrow>
            <h2 className="mt-4 text-3xl font-extrabold md:text-4xl">Every step is reviewed</h2>
          </div>
          <ol className="mt-14 grid gap-4 md:grid-cols-5">
            {s.decisionFlow.map((step, i) => (
              <li key={step} className={`${i % 2 ? "reveal-right" : "reveal-left"} relative rounded-2xl border border-white/10 bg-white/5 p-6 text-center`}>
                <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-lime text-lg font-extrabold text-green-dark">{i + 1}</span>
                <p className="mt-4 font-semibold leading-snug">{step}</p>
                {i < s.decisionFlow.length - 1 && (
                  <span className="absolute -right-3 top-1/2 z-10 hidden -translate-y-1/2 text-2xl text-lime md:block" aria-hidden>→</span>
                )}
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
        <div className="mt-14 flex justify-center">
          <Button href="/chapters">Open a chapter in your city →</Button>
        </div>
      </section>
    </>
  );
}
