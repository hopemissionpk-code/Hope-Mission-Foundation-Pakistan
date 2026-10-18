import type { Metadata } from "next";
import { Eyebrow, PageIntro } from "@/components/ui";
import { structure as s } from "@/lib/content";

export const metadata: Metadata = {
  title: "Our structure",
  description: "How Hope Mission Foundation Pakistan is organized, makes decisions and reports.",
};

function Tier({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="relative grid gap-4 border-l-2 border-green/30 pb-12 pl-8 last:pb-0 md:grid-cols-[12rem_1fr] md:gap-10">
      <span className="absolute -left-[7px] top-1.5 h-3 w-3 rounded-full bg-green ring-4 ring-paper" aria-hidden />
      <p className="text-xs font-bold uppercase tracking-[0.18em] text-muted">{label}</p>
      <div className="flex flex-wrap gap-3">{children}</div>
    </div>
  );
}

function Box({ title, note, tone = "white" }: { title: string; note?: string; tone?: "white" | "green" | "navy" }) {
  const styles = { white: "bg-white border border-rule", green: "bg-green text-white", navy: "bg-navy text-white" }[tone];
  return (
    <div className={`rounded-xl px-5 py-4 ${styles}`}>
      <p className="font-bold">{title}</p>
      {note && <p className={`text-sm ${tone === "white" ? "text-muted" : "text-white/70"}`}>{note}</p>}
    </div>
  );
}

export default function Structure() {
  return (
    <>
      <PageIntro eyebrow="Our structure" title="Clear roles. Shared responsibility." photo="Leadership meeting">
        Leadership sets the vision, policy bodies give direction, and departments carry the work into every city.
      </PageIntro>

      <section className="wrap py-16 md:py-24">
        <Tier label="Founding leadership">
          {s.founding.map((r) => <Box key={r.role} title={r.role} note={r.note} tone="navy" />)}
        </Tier>
        <Tier label="Policy-making bodies">
          {s.policy.map((p) => <Box key={p} title={p} tone="green" />)}
        </Tier>
        <Tier label="Executive leadership">
          {s.executive.map((r) => <Box key={r.role} title={r.role} note={r.note || undefined} />)}
        </Tier>
        <Tier label="Core departments">
          {s.core.map((d) => (
            <div key={d.name} className="rounded-xl border border-rule bg-white px-5 py-4">
              <p className="font-bold">{d.name}</p>
              {d.items.length > 0 && (
                <ul className="mt-2 flex flex-wrap gap-2">
                  {d.items.map((i) => <li key={i} className="rounded-full bg-mint px-3 py-1 text-sm font-semibold text-green">{i}</li>)}
                </ul>
              )}
            </div>
          ))}
        </Tier>
        <Tier label="Specialized departments">
          {s.specialized.map((d) => <Box key={d} title={d} />)}
        </Tier>
      </section>

      <section className="border-y border-rule bg-mint">
        <div className="grid wrap gap-16 py-20 md:grid-cols-2">
          <div>
            <Eyebrow>How decisions are made</Eyebrow>
            <ol className="mt-8 space-y-3">
              {s.decisionFlow.map((step, i) => (
                <li key={step} className="flex items-center gap-4 rounded-xl border border-rule bg-white px-5 py-4">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-green text-sm font-bold text-white">{i + 1}</span>
                  <span className="font-semibold">{step}</span>
                </li>
              ))}
            </ol>
          </div>
          <div>
            <Eyebrow>How we report</Eyebrow>
            <ul className="mt-8 grid grid-cols-2 gap-3">
              {s.reporting.map((r) => (
                <li key={r} className="rounded-xl bg-white px-5 py-6 text-lg font-bold">{r}</li>
              ))}
            </ul>
          </div>
        </div>
      </section>
    </>
  );
}
