import Link from "next/link";
import type { Metadata } from "next";
import { Button, Eyebrow, PageIntro } from "@/components/ui";
import { org, socials } from "@/lib/content";

export const metadata: Metadata = { title: "Contact", description: `Call ${org.phone} or email ${org.email}.` };

export default function Contact() {
  return (
    <>
      <PageIntro eyebrow="Contact" title="Talk to us." photo="Our team">
        Questions, volunteering, opening a chapter, or supporting a project — we are glad to hear from you.
      </PageIntro>

      <section className="grid wrap gap-6 py-20 md:grid-cols-3">
        <a href={`tel:${org.phone.replace("-", "")}`} className="group rounded-2xl border border-rule bg-white p-8 hover:border-green">
          <Eyebrow>Phone</Eyebrow>
          <p className="mt-5 text-2xl font-extrabold group-hover:text-green">{org.phone}</p>
        </a>
        <a href={`mailto:${org.email}`} className="group rounded-2xl border border-rule bg-white p-8 hover:border-green">
          <Eyebrow>Email</Eyebrow>
          <p className="mt-5 break-all text-xl font-extrabold group-hover:text-green">{org.email}</p>
        </a>
        <div className="rounded-2xl bg-navy p-8 text-white">
          <Eyebrow light>@{org.handle}</Eyebrow>
          <ul className="mt-5 flex flex-wrap gap-x-5 gap-y-2 font-semibold">
            {socials.map((s) => (
              <li key={s.name}><a href={s.href} className="underline decoration-white/30 underline-offset-4 hover:decoration-lime">{s.name}</a></li>
            ))}
          </ul>
        </div>
      </section>
      {/* shortcut: contact form arrives with the database stage */}

      <section className="border-t border-rule bg-mint">
        <div className="wrap grid gap-10 py-20 md:grid-cols-2 md:items-end">
          <div>
            <Eyebrow>What brings you here?</Eyebrow>
            <h2 className="mt-5 text-3xl font-extrabold tracking-tight md:text-4xl">Every message is a step towards hope.</h2>
          </div>
          <ul className="grid gap-3 sm:grid-cols-3">
            {[
              { href: "/get-involved", label: "Volunteer" },
              { href: "/chapters", label: "Open a chapter" },
              { href: "/projects", label: "Our projects" },
            ].map((l) => (
              <li key={l.href}>
                <Link href={l.href} className="flex h-full items-center justify-between rounded-xl bg-white px-5 py-4 font-bold hover:text-green">
                  {l.label} <span aria-hidden>→</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="wrap flex flex-wrap items-center justify-between gap-6 py-14">
        <p className="text-2xl font-bold">Ready to help today?</p>
        <Button href="/get-involved#support">Support our work</Button>
      </section>
    </>
  );
}
