import Link from "next/link";
import type { Metadata } from "next";
import { Button, Eyebrow, PageIntro } from "@/components/ui";
import Icon from "@/components/Icon";
import { brandColors, socialIcons } from "@/components/SiteFooter";
import { org, socials } from "@/lib/content";

export const metadata: Metadata = { title: "Contact", description: `Call ${org.phone} or email ${org.email}.` };

// 0318-0749367 -> 923180749367 for wa.me links.
const whatsapp = `https://wa.me/92${org.phone.replace(/\D/g, "").slice(1)}`;

const channels = [
  { icon: "phone", label: "Call us", value: org.phone, href: `tel:${org.phone.replace(/\D/g, "")}` },
  { icon: "message", label: "WhatsApp", value: "Chat with our team", href: whatsapp },
  { icon: "mail", label: "Email", value: org.email, href: `mailto:${org.email}` },
];


const topics =["General question", "Donation", "Volunteering", "Open a chapter", "Request help", "Partnership", "Media"];

const faqs = [
  { q: "How can I donate?", a: "Use the Donate now button on any page, or contact us by phone or WhatsApp and our team will share the current donation details with you." },
  { q: "Will my donation reach the right people?", a: "Every case is identified and verified before support is given, and we report regularly on how donations and resources are used." },
  { q: "Can I donate to a specific project?", a: "Yes. Tell us which project you want to support, such as water taps, school fees or blood donation, and we will direct your contribution there." },
  { q: "How can I become a volunteer?", a: "Join our ground team or fill the membership form (both linked under Get involved on this page), or send us a message with the topic Volunteering. We will contact you about upcoming activities in your city." },
  { q: "I know a family in need. How do I refer them?", a: "Choose Request help in the form below and share the family's situation and city. Our team will follow up and verify the case." },
];

export default function Contact() {
  return (
    <>
      <PageIntro eyebrow="Contact us" title="We are here to help." photo="Our team" photoSrc="/impact/help.jpeg">
        Questions about donating, volunteering, opening a chapter, or getting support for a family in need — reach out and our team will respond.
      </PageIntro>

      {/* Quick contact channels, lifted over the banner edge */}
      <section className="wrap relative z-10 -mt-10 grid gap-5 md:-mt-14 md:grid-cols-3">
        {channels.map((c, i) => (
          <a
            key={c.label}
            href={c.href}
            {...(c.href.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : {})}
            className={`rise group relative flex items-center gap-5 overflow-hidden rounded-3xl p-7 shadow-xl transition hover:-translate-y-1 hover:shadow-2xl ${i === 1 ? "bg-green text-white" : "bg-white"}`}
          >
            <span className={`grid h-16 w-16 shrink-0 place-items-center rounded-2xl transition group-hover:scale-110 ${i === 1 ? "bg-white/15 text-lime" : "bg-mint text-green"}`}>
              <Icon name={c.icon} className="h-7 w-7" />
            </span>
            <span className="min-w-0">
              <span className={`block text-xs font-bold uppercase tracking-[0.18em] ${i === 1 ? "text-lime" : "text-muted"}`}>{c.label}</span>
              <span className="mt-1 block break-all text-lg font-extrabold">{c.value}</span>
            </span>
            <span className={`ml-auto text-xl transition group-hover:translate-x-1 ${i === 1 ? "text-lime" : "text-green"}`} aria-hidden>→</span>
          </a>
        ))}
      </section>

      {/* Message form: warm side panel beside the form, in one card */}
      <section className="wrap py-20 md:py-24">
        <div className="reveal grid overflow-hidden rounded-3xl border border-rule bg-white shadow-sm lg:grid-cols-[2fr_3fr]">
          <div className="relative overflow-hidden bg-gradient-to-br from-green to-green-dark p-8 text-white md:p-12">
            <div className="absolute -bottom-24 -right-24 h-72 w-72 rounded-full bg-lime/15 blur-2xl" aria-hidden />
            <div className="relative flex h-full flex-col">
              <Eyebrow light>Send us a message</Eyebrow>
              <h2 className="mt-5 text-3xl font-extrabold leading-tight md:text-4xl">Every message is read by a real person.</h2>
              <p className="mt-5 leading-relaxed text-white/80">
                Whether you want to give, serve, or you know a family that is struggling in silence, write to us. No question is too small, and no need is ignored.
              </p>
              <ul className="mt-10 space-y-5">
                {channels.map((c) => (
                  <li key={c.label} className="flex items-center gap-4">
                    <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-white/15 text-lime"><Icon name={c.icon} className="h-5 w-5" /></span>
                    <span className="min-w-0">
                      <span className="block text-xs font-bold uppercase tracking-widest text-white/60">{c.label}</span>
                      <span className="block break-all font-bold">{c.value}</span>
                    </span>
                  </li>
                ))}
              </ul>
              <ul className="mt-auto flex flex-wrap gap-2.5 pt-10">
                {socials.map((so) => (
                  <li key={so.name}>
                    <a href={so.href} target="_blank" rel="noopener noreferrer" aria-label={so.name} title={so.name} style={{ color: brandColors[so.name] }} className="flex h-10 w-10 items-center justify-center rounded-full bg-white [--ig:url(#ig-grad)] transition motion-safe:hover:-translate-y-0.5">
                      <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" aria-hidden>{socialIcons[so.name]}</svg>
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="p-8 md:p-12">
            <h2 className="text-2xl font-extrabold md:text-3xl">How can we help you?</h2>
            <p className="mt-2 text-muted">Fill in the form and we will get back to you.</p>
            {/* shortcut: opens the visitor's email app with the message; replace with a server action once the database stage lands. */}
            <form action={`mailto:${org.email}`} method="post" encType="text/plain" className="mt-8 grid gap-5 sm:grid-cols-2">
              <label className="grid gap-2 text-sm font-semibold">
                Full name
                <input name="name" required autoComplete="name" placeholder="Your name" className="rounded-xl border border-rule bg-paper px-4 py-3 font-normal outline-none transition focus:border-green focus:bg-white focus:ring-4 focus:ring-green/15" />
              </label>
              <label className="grid gap-2 text-sm font-semibold">
                Phone
                <input name="phone" type="tel" autoComplete="tel" placeholder="03xx-xxxxxxx" className="rounded-xl border border-rule bg-paper px-4 py-3 font-normal outline-none transition focus:border-green focus:bg-white focus:ring-4 focus:ring-green/15" />
              </label>
              <label className="grid gap-2 text-sm font-semibold">
                Email
                <input name="email" type="email" required autoComplete="email" placeholder="you@example.com" className="rounded-xl border border-rule bg-paper px-4 py-3 font-normal outline-none transition focus:border-green focus:bg-white focus:ring-4 focus:ring-green/15" />
              </label>
              <label className="grid gap-2 text-sm font-semibold">
                Topic
                <select name="topic" defaultValue="Donation" className="rounded-xl border border-rule bg-paper px-4 py-3 font-normal outline-none transition focus:border-green focus:bg-white focus:ring-4 focus:ring-green/15">
                  {topics.map((t) => <option key={t}>{t}</option>)}
                </select>
              </label>
              <label className="grid gap-2 text-sm font-semibold sm:col-span-2">
                Message
                <textarea name="message" required rows={5} placeholder="Tell us how we can help..." className="rounded-xl border border-rule bg-paper px-4 py-3 font-normal outline-none transition focus:border-green focus:bg-white focus:ring-4 focus:ring-green/15" />
              </label>
              <div className="sm:col-span-2">
                <button type="submit" className="inline-flex items-center gap-2 rounded-full bg-red px-8 py-4 text-sm font-bold text-white shadow-lg shadow-red/20 transition hover:-translate-y-0.5 hover:bg-red-bright">
                  Send message <span aria-hidden>→</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      </section>

      {/* Donate, follow, get involved: three cards */}
      <section className="bg-paper">
        <div className="wrap grid gap-6 py-20 md:grid-cols-3 md:py-24">
          <div className="reveal relative flex flex-col overflow-hidden rounded-3xl bg-green-dark p-8 text-white">
            <div className="absolute -right-16 -top-16 h-48 w-48 rounded-full bg-lime/15 blur-2xl" aria-hidden />
            <span className="relative grid h-12 w-12 place-items-center rounded-xl bg-lime text-green-dark"><Icon name="heart" className="h-6 w-6" /></span>
            <h3 className="relative mt-6 text-2xl font-extrabold">People need you</h3>
            <p className="relative mt-3 leading-relaxed text-white/80">
              Your donation supports food, education, healthcare, clean water and humanitarian relief for deserving families across Pakistan.
            </p>
            <div className="relative mt-auto pt-8">
              <Button href="/get-involved#support">Donate now →</Button>
            </div>
          </div>
          <div className="reveal flex flex-col rounded-3xl border border-rule bg-white p-8">
            <span className="grid h-12 w-12 place-items-center rounded-xl bg-mint text-green"><Icon name="megaphone" className="h-6 w-6" /></span>
            <h3 className="mt-6 text-2xl font-extrabold">Follow our work</h3>
            <p className="mt-2 text-muted">See every drive, camp and campaign as it happens.</p>
            <ul className="mt-6 flex flex-wrap gap-2">
              {[...socials, { name: "WhatsApp", href: whatsapp }].map((s) => (
                <li key={s.name}>
                  <a href={s.href} target="_blank" rel="noopener noreferrer" style={{ color: brandColors[s.name] }} className="inline-flex items-center gap-2 rounded-full [--ig:url(#ig-grad)] border border-rule bg-white px-4 py-2 text-sm font-semibold transition hover:-translate-y-0.5 hover:shadow-md">
                    <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden>{socialIcons[s.name]}</svg>
                    {s.name}
                  </a>
                </li>
              ))}
            </ul>
          </div>
          <div className="reveal flex flex-col rounded-3xl border border-rule bg-white p-8">
            <span className="grid h-12 w-12 place-items-center rounded-xl bg-mint text-green"><Icon name="users" className="h-6 w-6" /></span>
            <h3 className="mt-6 text-2xl font-extrabold">Get involved</h3>
            <ul className="mt-6 grid gap-2">
              {[
                { href: org.membershipForm, label: "Fill the membership form" },
                { href: org.groundTeamForm, label: "Join the ground team" },
                { href: org.socialMediaForm, label: "Join the social media team" },
                { href: "/chapters", label: "Open a chapter" },
                { href: "/projects", label: "See our projects" },
              ].map((l) => (
                <li key={l.href}>
                  <Link href={l.href} {...(l.href.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : {})} className="group flex items-center justify-between rounded-xl bg-paper px-4 py-3 font-bold transition hover:bg-mint hover:text-green">
                    {l.label} <span className="transition group-hover:translate-x-1" aria-hidden>→</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* FAQ: heading on the left, questions on the right */}
      <section className="bg-white">
        <div className="wrap grid gap-10 py-20 md:py-24 lg:grid-cols-[2fr_3fr] lg:gap-16">
          <div className="reveal-left lg:sticky lg:top-28 lg:self-start">
            <Eyebrow>Questions</Eyebrow>
            <h2 className="mt-4 text-3xl font-extrabold md:text-5xl">Frequently asked questions</h2>
            <p className="mt-4 text-muted">Can&rsquo;t find your answer? Call or WhatsApp us on <a href={channels[0].href} className="font-bold text-green underline underline-offset-4">{org.phone}</a>.</p>
          </div>
          <div className="grid gap-3">
            {faqs.map((f, i) => (
              <details key={f.q} className="reveal group rounded-2xl border border-rule bg-white p-6 transition open:border-green open:bg-mint/40 open:shadow-sm">
                <summary className="flex cursor-pointer list-none items-center gap-4 text-lg font-bold [&::-webkit-details-marker]:hidden">
                  <span className="text-sm font-extrabold tabular-nums text-green">{String(i + 1).padStart(2, "0")}</span>
                  <span className="flex-1">{f.q}</span>
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-mint text-xl text-green transition group-open:rotate-45 group-open:bg-green group-open:text-white" aria-hidden>+</span>
                </summary>
                <p className="mt-4 pl-9 leading-relaxed text-muted">{f.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* Closing quote */}
      <section className="bg-navy text-white">
        <figure className="reveal wrap mx-auto max-w-4xl py-20 text-center">
          <span className="block font-serif text-7xl leading-none text-lime" aria-hidden>&ldquo;</span>
          <blockquote className="-mt-4 text-2xl font-extrabold leading-snug md:text-4xl">
            The best of people are those who are most beneficial to others.
          </blockquote>
          <figcaption className="mt-6 text-sm font-bold uppercase tracking-[0.2em] text-white/70">Prophet Muhammad ﷺ</figcaption>
        </figure>
      </section>
    </>
  );
}
