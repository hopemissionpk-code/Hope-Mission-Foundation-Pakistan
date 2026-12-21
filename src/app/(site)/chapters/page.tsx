import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { Button, Eyebrow, PageIntro } from "@/components/ui";
import Icon from "@/components/Icon";
import InView from "@/components/InView";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { db } from "@/lib/db";
import { chapter as c, org } from "@/lib/content";
import ChapterRequestForm from "./ChapterRequestForm";

export const metadata: Metadata = pageMeta({
  title: "City chapters",
  description: "Open a Hope Mission chapter in your city: the team you need, the 30-day launch plan and the checklist. Apply to start a chapter.",
  path: "/chapters",
});

const roleIcons = ["flag", "book", "package", "heart", "megaphone", "users"];
const deptIcons = ["sprout", "package", "users", "megaphone", "flag"];
const monthlyIcons = ["heart", "megaphone", "message", "flag", "book"];

// Full-width quote band between sections.
function Quote({ q, dark }: { q: { text: string; by: string }; dark?: boolean }) {
  return (
    <section className={dark ? "bg-navy text-white" : "bg-mint"}>
      <figure className="reveal wrap mx-auto max-w-4xl py-16 text-center md:py-20">
        <span className={`block font-serif text-7xl leading-none ${dark ? "text-lime" : "text-green"}`} aria-hidden>&ldquo;</span>
        <blockquote className="-mt-4 text-2xl font-extrabold leading-snug md:text-4xl">{q.text}</blockquote>
        <figcaption className={`mt-6 text-sm font-bold uppercase tracking-[0.2em] ${dark ? "text-white/70" : "text-green"}`}>{q.by}</figcaption>
      </figure>
    </section>
  );
}

const contacts = [
  { label: "Call us", value: org.phone, href: `tel:${org.phone.replace("-", "")}`, icon: "phone" },
  // shortcut: WhatsApp link built from the phone number; swap for org.whatsapp once the real link is set.
  { label: "WhatsApp", value: org.phone, href: `https://wa.me/92${org.phone.replace("-", "").slice(1)}`, icon: "message" },
  { label: "Email", value: org.email, href: `mailto:${org.email}`, icon: "mail" },
];

const pageLinks = [
  { label: "Membership form", href: org.membershipForm },
  { label: "Contact us", href: "/contact" },
];

export default function Chapters() {
  return (
    <>
      <PageIntro eyebrow="City chapters" title="Start a Hope Mission chapter in your city." photo="Our volunteers at an iftar program" photoSrc="/impact/volunteers.jpeg">
        Every chapter is a strong, organized and active team of committed people. Here is exactly how one starts.
      </PageIntro>

      {/* What a chapter is */}
      <section className="bg-mint">
        <div className="wrap grid items-center gap-8 py-16 md:grid-cols-[1fr_2fr] md:gap-16 md:py-20">
          <div className="reveal-left">
            <Eyebrow>What is a city chapter?</Eyebrow>
            <h2 className="mt-4 text-3xl font-extrabold md:text-4xl">Your city, your team</h2>
          </div>
          <p className="reveal-right text-xl leading-relaxed text-ink">{c.whatIs}</p>
        </div>
      </section>

      {/* How it works: five steps */}
      <section className="bg-white">
        <div className="wrap py-20 md:py-24">
          <div className="reveal flex flex-col items-center text-center">
            <Eyebrow>How it works</Eyebrow>
            <h2 className="mt-4 text-3xl font-extrabold md:text-5xl">Five steps to open a chapter</h2>
          </div>
          <ol className="mt-14 grid gap-5 md:grid-cols-2 lg:grid-cols-5">
            {c.steps.map((st, i) => (
              <li key={st.title} className="reveal group relative flex flex-col rounded-2xl border border-rule bg-white p-6 transition hover:-translate-y-1 hover:border-green hover:shadow-lg">
                <div className="flex items-center justify-between">
                  <span className="grid h-12 w-12 place-items-center rounded-xl bg-mint text-green transition group-hover:bg-green group-hover:text-white">
                    <Icon name={st.icon} className="h-6 w-6" />
                  </span>
                  <span className="text-4xl font-extrabold tabular-nums text-green/15">{String(i + 1).padStart(2, "0")}</span>
                </div>
                <p className="mt-5 text-xs font-bold uppercase tracking-widest text-green">Step {i + 1}</p>
                <h3 className="mt-1 text-lg font-bold">{st.title}</h3>
                <p className="mt-3 text-sm leading-relaxed text-muted">{st.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <Quote q={c.quotes[0]} />

      {/* Leadership roles: role cards */}
      <section className="bg-paper">
        <div className="wrap py-20 md:py-24">
          <div className="reveal flex flex-col items-center text-center">
            <Eyebrow>Leadership roles</Eyebrow>
            <h2 className="mt-4 text-3xl font-extrabold md:text-5xl">{c.teamSize}</h2>
            <p className="mt-4 max-w-xl text-muted">A small, committed team leads every chapter. These are the roles to fill first.</p>
          </div>
          <ul className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {c.team.map((t, i) => (
              <li key={t} className="reveal group flex items-center gap-5 rounded-2xl border border-rule bg-white p-6 transition hover:-translate-y-1 hover:border-green hover:shadow-lg">
                <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-mint text-green transition group-hover:bg-green group-hover:text-white">
                  <Icon name={roleIcons[i % roleIcons.length]} className="h-6 w-6" />
                </span>
                <div>
                  <p className="text-xs font-bold tabular-nums text-green">{String(i + 1).padStart(2, "0")}</p>
                  <p className="text-lg font-bold">{t}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Departments: chips on a tinted band */}
      <section className="bg-mint">
        <div className="wrap py-16 md:py-20">
          <div className="reveal flex flex-col items-center text-center">
            <Eyebrow>Departments in every city</Eyebrow>
            <h2 className="mt-4 text-3xl font-extrabold md:text-4xl">Five teams, one mission</h2>
          </div>
          <ul className="mt-10 flex flex-wrap justify-center gap-4">
            {c.departments.map((d, i) => (
              <li key={d} className="reveal flex items-center gap-3 rounded-full border border-green/20 bg-white px-6 py-3 font-semibold shadow-sm">
                <Icon name={deptIcons[i % deptIcons.length]} className="h-5 w-5 text-green" />{d}
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* 30-day plan as a timeline */}
      <section className="relative overflow-hidden bg-green-dark text-white">
        <div className="absolute -left-32 -top-32 h-96 w-96 rounded-full bg-lime/10 blur-3xl" aria-hidden />
        <div className="absolute -bottom-32 -right-32 h-96 w-96 rounded-full bg-lime/10 blur-3xl" aria-hidden />
        <div className="wrap relative py-20 md:py-28">
          <div className="reveal flex flex-col items-center text-center">
            <Eyebrow light>The first month</Eyebrow>
            <h2 className="mt-4 text-3xl font-extrabold md:text-5xl">30-day launch plan</h2>
          </div>
          <InView className="timeline relative mt-16 grid gap-10 md:grid-cols-4 md:gap-6">
            {/* Connecting line: vertical on phones, horizontal through the week badges on desktop. */}
            <span className="timeline-line absolute bottom-8 left-8 top-8 w-0.5 bg-gradient-to-b from-lime via-lime/50 to-lime/10 md:bottom-auto md:left-[12%] md:right-[12%] md:top-8 md:h-0.5 md:w-auto md:bg-gradient-to-r" aria-hidden />
            {c.plan.map((w, i) => (
              <li key={w.week} style={{ "--i": i } as React.CSSProperties} className="relative flex gap-6 md:flex-col md:items-center md:gap-0 md:text-center">
                <span className="timeline-dot relative z-10 grid h-16 w-16 shrink-0 place-items-center rounded-full bg-lime text-xl font-extrabold text-green-dark shadow-lg shadow-lime/20 ring-8 ring-green-dark">{i + 1}</span>
                <div className="timeline-card w-full rounded-2xl border border-white/10 bg-white/5 p-6 md:mt-8 md:flex-1">
                  <p className="text-sm font-bold uppercase tracking-widest text-lime">{w.week}</p>
                  <h3 className="mt-2 text-xl font-bold">{w.title}</h3>
                  <ul className="mt-4 space-y-2 text-sm text-white/75 md:text-left">
                    {w.items.map((it) => (
                      <li key={it} className="flex gap-2"><span className="text-lime" aria-hidden>•</span>{it}</li>
                    ))}
                  </ul>
                </div>
              </li>
            ))}
          </InView>
        </div>
      </section>

      <Quote q={c.quotes[1]} dark />

      {/* Requirements: checklist + monthly minimum */}
      <section className="bg-white">
        <div className="wrap grid gap-8 py-20 md:grid-cols-2 md:py-24">
          <div className="reveal-left rounded-3xl border border-rule bg-white p-8 shadow-sm md:p-10">
            <Eyebrow>Requirements</Eyebrow>
            <h2 className="mt-4 text-2xl font-extrabold md:text-3xl">Before you go live</h2>
            <ul className="mt-8 space-y-4">
              {c.checklist.map((i) => (
                <li key={i} className="flex items-center gap-4 text-lg font-semibold">
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-green text-sm text-white" aria-hidden>✓</span>
                  {i}
                </li>
              ))}
            </ul>
          </div>
          <div className="reveal-right rounded-3xl bg-mint p-8 md:p-10">
            <Eyebrow>Every month, at minimum</Eyebrow>
            <h2 className="mt-4 text-2xl font-extrabold md:text-3xl">Keep the chapter active</h2>
            <ul className="mt-8 grid gap-4 sm:grid-cols-2">
              {c.monthly.map((m, i) => (
                <li key={m} className="rounded-2xl bg-white p-5 shadow-sm">
                  <Icon name={monthlyIcons[i % monthlyIcons.length]} className="h-6 w-6 text-green" />
                  <p className="mt-3 font-bold">{m}</p>
                </li>
              ))}
            </ul>
            <p className="mt-6 leading-relaxed text-muted">{c.reportNote}</p>
          </div>
        </div>
      </section>

      {/* Apply: the chapter request form */}
      <section id="apply" className="scroll-mt-24 bg-white py-20 md:py-24">
        <div className="wrap max-w-3xl">
          <Eyebrow>Apply to open a chapter</Eyebrow>
          <h2 className="mt-3 text-3xl font-extrabold tracking-tight md:text-4xl">Ready to lead in your city?</h2>
          <p className="mt-4 text-lg text-muted">Tell us about your city, your team and your plan. Our central team reviews every request and will contact you.</p>
          <div className="mt-10 rounded-3xl bg-white p-6 shadow-sm ring-1 ring-rule md:p-10">
            <ChapterRequestForm />
          </div>
        </div>
      </section>

      {/* Contact details for people who prefer to talk first */}
      <section className="bg-white pb-20 md:pb-24">
        <div className="wrap">
          <div className="reveal relative overflow-hidden rounded-3xl bg-gradient-to-br from-green to-green-dark p-8 text-white shadow-xl md:p-12">
            <div className="absolute -right-20 -top-20 h-64 w-64 rounded-full bg-lime/15 blur-2xl" aria-hidden />
            <div className="relative grid gap-10 lg:grid-cols-[3fr_2fr] lg:items-center">
              <div>
                <Eyebrow light>Questions first?</Eyebrow>
                <p className="mt-4 text-3xl font-extrabold leading-tight md:text-4xl">Talk to our team.</p>
                <p className="mt-4 max-w-xl text-lg italic text-white/85">&ldquo;{c.quotes[2].text}&rdquo; <span className="not-italic text-lime">— {c.quotes[2].by}</span></p>
                <p className="mt-4 max-w-xl text-white/75">Not sure yet? Call, WhatsApp or email us and we will explain how chapters work.</p>
                <ul className="mt-8 flex flex-wrap gap-3">
                  {pageLinks.map((l) => (
                    <li key={l.href}>
                      <Link href={l.href} className="inline-flex items-center rounded-full border-2 border-white/40 px-5 py-2 text-sm font-bold transition hover:border-white hover:bg-white/10">{l.label} →</Link>
                    </li>
                  ))}
                </ul>
              </div>
              <ul className="grid gap-4">
                {contacts.map((k) => (
                  <li key={k.label}>
                    <a href={k.href} className="group flex items-center gap-4 rounded-2xl bg-white p-5 text-ink shadow-sm transition hover:-translate-y-0.5 hover:shadow-lg" {...(k.href.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
                      <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-mint text-green transition group-hover:bg-green group-hover:text-white">
                        <Icon name={k.icon} className="h-6 w-6" />
                      </span>
                      <span className="min-w-0">
                        <span className="block text-xs font-bold uppercase tracking-widest text-green">{k.label}</span>
                        <span className="block break-all font-bold">{k.value}</span>
                      </span>
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      <Suspense><OurChapters /></Suspense>
    </>
  );
}

// Published, active chapters with their teams; phones stay private.
async function OurChapters() {
  await connection(); // live list, read per request
  const rows = await (await db()).collection<{ name: string; city: string; province: string; leadership?: { position: string; name: string }[] }>("chapters")
    .find({ published: true, status: "active" }, { projection: { name: 1, city: 1, province: 1, "leadership.position": 1, "leadership.name": 1 } })
    .sort({ city: 1 }).toArray();
  return (
    <section className="bg-paper">
      <div className="wrap py-20 md:py-24">
        <div className="reveal flex flex-col items-center text-center">
          <Eyebrow>Our chapters</Eyebrow>
          <h2 className="mt-4 text-3xl font-extrabold md:text-5xl">Meet our city teams</h2>
        </div>
        {rows.length === 0 && (
          <div className="reveal mx-auto mt-14 flex max-w-2xl flex-col items-center rounded-3xl border-2 border-dashed border-green/30 bg-white p-8 text-center md:p-12">
            <span className="grid h-14 w-14 place-items-center rounded-2xl bg-mint text-green"><Icon name="flag" className="h-6 w-6" /></span>
            <h3 className="mt-5 text-xl font-bold">Our first city chapters are coming soon</h3>
            <p className="mb-6 mt-3 text-muted">Each chapter and its team will be listed here once it is approved. Yours could be the first.</p>
            <Button href="#apply">Open a chapter in your city →</Button>
          </div>
        )}
        <ul className="mt-14 grid gap-5 empty:hidden sm:grid-cols-2 lg:grid-cols-3">
          {rows.map((ch) => (
            <li key={String(ch._id)} className="reveal rounded-2xl border border-rule bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:border-green hover:shadow-lg">
              <div className="flex items-center gap-4">
                <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-mint text-green"><Icon name="flag" className="h-6 w-6" /></span>
                <div>
                  <h3 className="text-lg font-bold">{ch.name}</h3>
                  <p className="text-sm text-muted">{ch.city}, {ch.province}</p>
                </div>
              </div>
              {ch.leadership?.length ? (
                <ul className="mt-5 divide-y divide-rule border-t border-rule">
                  {ch.leadership.map((l) => (
                    <li key={l.position} className="flex justify-between gap-3 py-2 text-sm">
                      <span className="text-muted">{l.position}</span><span className="text-right font-semibold">{l.name}</span>
                    </li>
                  ))}
                </ul>
              ) : <p className="mt-5 text-sm text-muted">Team details coming soon.</p>}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
