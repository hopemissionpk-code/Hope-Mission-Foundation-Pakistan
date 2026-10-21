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
  { q: "How can I become a volunteer?", a: "Send us a message with the topic Volunteering, or visit the Get involved page. We will contact you about upcoming activities in your city." },
  { q: "I know a family in need. How do I refer them?", a: "Choose Request help in the form below and share the family's situation and city. Our team will follow up and verify the case." },
];

export default function Contact() {
  return (
    <>
      <PageIntro eyebrow="Contact us" title="We are here to help." photo="Our team" photoSrc="/impact/help.jpeg">
        Questions about donating, volunteering, opening a chapter, or getting support for a family in need — reach out and our team will respond.
      </PageIntro>

      {/* Quick contact channels */}
      <section className="wrap grid gap-5 pt-16 md:grid-cols-3">
        {channels.map((c) => (
          <a
            key={c.label}
            href={c.href}
            className="group flex items-center gap-5 rounded-2xl border border-rule bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:border-green hover:shadow-lg"
          >
            <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-mint text-green transition group-hover:bg-green group-hover:text-white">
              <Icon name={c.icon} className="h-6 w-6" />
            </span>
            <span className="min-w-0">
              <span className="block text-xs font-bold uppercase tracking-[0.18em] text-muted">{c.label}</span>
              <span className="mt-1 block break-all text-lg font-extrabold group-hover:text-green">{c.value}</span>
            </span>
          </a>
        ))}
      </section>

      {/* Form beside donation panel */}
      <section className="wrap grid gap-10 py-20 lg:grid-cols-[1.4fr_1fr]">
        <div className="reveal rounded-2xl border border-rule bg-white p-8 md:p-10">
          <Eyebrow>Send us a message</Eyebrow>
          <h2 className="mt-4 text-3xl font-extrabold">How can we help you?</h2>
          {/* shortcut: opens the visitor's email app with the message; replace with a server action once the database stage lands. */}
          <form action={`mailto:${org.email}`} method="post" encType="text/plain" className="mt-8 grid gap-5 sm:grid-cols-2">
            <label className="grid gap-2 text-sm font-semibold">
              Full name
              <input name="name" required autoComplete="name" className="rounded-xl border border-rule bg-paper px-4 py-3 font-normal outline-none focus:border-green focus:ring-2 focus:ring-green/20" />
            </label>
            <label className="grid gap-2 text-sm font-semibold">
              Phone
              <input name="phone" type="tel" autoComplete="tel" className="rounded-xl border border-rule bg-paper px-4 py-3 font-normal outline-none focus:border-green focus:ring-2 focus:ring-green/20" />
            </label>
            <label className="grid gap-2 text-sm font-semibold">
              Email
              <input name="email" type="email" required autoComplete="email" className="rounded-xl border border-rule bg-paper px-4 py-3 font-normal outline-none focus:border-green focus:ring-2 focus:ring-green/20" />
            </label>
            <label className="grid gap-2 text-sm font-semibold">
              Topic
              <select name="topic" defaultValue="Donation" className="rounded-xl border border-rule bg-paper px-4 py-3 font-normal outline-none focus:border-green focus:ring-2 focus:ring-green/20">
                {topics.map((t) => <option key={t}>{t}</option>)}
              </select>
            </label>
            <label className="grid gap-2 text-sm font-semibold sm:col-span-2">
              Message
              <textarea name="message" required rows={5} className="rounded-xl border border-rule bg-paper px-4 py-3 font-normal outline-none focus:border-green focus:ring-2 focus:ring-green/20" />
            </label>
            <div className="sm:col-span-2">
              <button type="submit" className="inline-flex items-center rounded-full bg-red px-8 py-3.5 text-sm font-bold text-white transition hover:bg-red-bright">
                Send message →
              </button>
            </div>
          </form>
        </div>

        <aside className="reveal flex flex-col gap-6">
          <div className="rounded-2xl bg-green-dark p-8 text-white">
            <Eyebrow light>Donate</Eyebrow>
            <h3 className="mt-4 text-2xl font-extrabold">People need you</h3>
            <p className="mt-3 leading-relaxed text-white/80">
              Your donation supports food, education, healthcare, clean water and humanitarian relief for deserving families across Pakistan.
            </p>
            <div className="mt-6">
              <Button href="/get-involved#support">Donate now →</Button>
            </div>
          </div>
          <div className="rounded-2xl border border-rule bg-white p-8">
            <Eyebrow>Follow us</Eyebrow>
            <p className="mt-4 font-bold">@{org.handle}</p>
            <ul className="mt-4 flex flex-wrap gap-2">
              {[...socials, { name: "WhatsApp", href: whatsapp }].map((s) => (
                <li key={s.name}>
                  <a href={s.href} style={{ color: brandColors[s.name] }} className="inline-flex items-center gap-2 rounded-full [--ig:url(#ig-grad)] border border-rule bg-white px-4 py-2 text-sm font-semibold transition hover:-translate-y-0.5 hover:shadow-md">
                    <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden>{socialIcons[s.name]}</svg>
                    {s.name}
                  </a>
                </li>
              ))}
            </ul>
          </div>
          <div className="rounded-2xl border border-rule bg-white p-8">
            <Eyebrow>Get involved</Eyebrow>
            <ul className="mt-4 grid gap-2">
              {[
                { href: "/get-involved", label: "Become a volunteer" },
                { href: "/chapters", label: "Open a chapter" },
                { href: "/projects", label: "See our projects" },
              ].map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className="flex items-center justify-between rounded-xl bg-paper px-4 py-3 font-bold transition hover:text-green">
                    {l.label} <span aria-hidden>→</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </aside>
      </section>

      {/* FAQ */}
      <section className="bg-mint">
        <div className="wrap max-w-3xl py-20">
          <div className="reveal text-center">
            <Eyebrow>Questions</Eyebrow>
            <h2 className="mt-4 text-3xl font-extrabold md:text-4xl">Frequently asked questions</h2>
          </div>
          <div className="mt-10 grid gap-3">
            {faqs.map((f) => (
              <details key={f.q} className="reveal group rounded-2xl border border-rule bg-white p-6 open:border-green">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-lg font-bold [&::-webkit-details-marker]:hidden">
                  {f.q}
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-mint text-green transition group-open:rotate-45" aria-hidden>+</span>
                </summary>
                <p className="mt-4 leading-relaxed text-muted">{f.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
