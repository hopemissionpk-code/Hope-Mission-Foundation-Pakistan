import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import Link from "next/link";
import { Button, Eyebrow, PageIntro, PhotoSlot } from "@/components/ui";
import Icon from "@/components/Icon";
import { brandColors, socialIcons } from "@/components/SiteFooter";
import { chapter, org, projectHref, socials } from "@/lib/content";
import { cachedProjects } from "@/lib/projects";

export const metadata: Metadata = pageMeta({
  title: "Get involved",
  description: "Volunteer, become a member, or support the work of Hope Mission Foundation Pakistan. Join a team in your city.",
  path: "/get-involved",
});

const teams = [
  { name: "Activities Department", text: "Run welfare drives, medical camps, blood donation and plantation on the ground.", icon: "heart", form: org.groundTeamForm },
  { name: "Finance Team", text: "Keep every donation recorded honestly, so trust is never broken.", icon: "package", form: org.membershipForm },
  { name: "Women Wing", text: "Reach mothers, sisters and daughters with care and dignity.", icon: "users", form: org.membershipForm },
  { name: "Social Media Team", text: "Tell our story and be a voice for those who are not heard.", icon: "megaphone", form: org.socialMediaForm },
  { name: "Human Rights Team", text: "Raise awareness for Palestine, Gaza, Kashmir and the oppressed.", icon: "flag", form: org.membershipForm },
];

const contacts = [
  { label: "Call us", value: org.phone, href: `tel:${org.phone.replace("-", "")}`, icon: "phone" },
  // shortcut: WhatsApp link built from the phone number; swap for org.whatsapp once the real link is set.
  { label: "WhatsApp", value: org.phone, href: `https://wa.me/92${org.phone.replace("-", "").slice(1)}`, icon: "message" },
  { label: "Email", value: org.email, href: `mailto:${org.email}`, icon: "mail" },
];

const pageLinks = [
  { label: "Contact us", href: "/contact" },
  { label: "Our projects", href: "/projects" },
  { label: "City chapters", href: "/chapters" },
  { label: "About us", href: "/about" },
];

export default async function GetInvolved() {
  const projects = await cachedProjects();
  return (
    <>
      <PageIntro eyebrow="Get involved" title="Give your time. Give your voice. Give hope." photo="Hands joining puzzle pieces together" photoSrc="/get-involved.jpg" contain>
        Hope Mission runs on the energy of young volunteers and the trust of people who support its work.
      </PageIntro>

      {/* Ways to help: photo beside text, alternating sides like the projects page */}
      <section className="wrap py-16 md:py-24">
        <ol className="space-y-16 md:space-y-24">
          <li className="grid items-center gap-8 md:grid-cols-2 md:gap-16">
            <PhotoSlot label="A volunteer handing iftar to a mother and her child" src="/impact/helping-mother.jpeg" className="reveal-left aspect-[3/2] [&_img]:object-[50%_60%]" />
            <div className="reveal-right">
              <span className="text-sm font-bold tabular-nums text-green">01</span>
              <h2 className="mt-3 text-3xl font-extrabold tracking-tight">Join a city team.</h2>
              <p className="mt-4 text-lg font-semibold leading-relaxed text-ink">
                Help at medical camps, blood donation drives, plantation campaigns and welfare activities, or put your skills
                to work in social media, finance or human rights.
              </p>
              <blockquote className="mt-6 border-l-4 border-green pl-5 leading-relaxed text-muted">
                <p className="font-bold text-ink">Somewhere in your city, a mother is waiting for help she is too proud to ask for.</p>
                <p className="mt-2">
                  A child is hoping for a school bag. A patient is praying for a single bottle of blood. You don&rsquo;t need money or experience to change that. You only need a willing heart and a few hours.
                </p>
                <p className="mt-2 font-semibold text-green">Your time can be the answer to someone&rsquo;s prayer.</p>
              </blockquote>
              <div className="mt-6 flex flex-wrap gap-3">
                <Button href={org.membershipForm}>Become a member →</Button>
                <Button href={org.groundTeamForm} variant="outline">Join the ground team →</Button>
                <Button href={org.socialMediaForm} variant="outline">Join the social media team →</Button>
              </div>
              <p className="mt-6 text-sm text-muted">
                Questions? Message us:{" "}
                <a href={`tel:${org.phone.replace("-", "")}`} className="font-bold text-green underline decoration-green decoration-2 underline-offset-4">{org.phone}</a>
              </p>
            </div>
          </li>

          <li id="support" className="grid scroll-mt-28 items-center gap-8 md:grid-cols-2 md:gap-16">
            <PhotoSlot label="Children drinking clean water in Thar" src="/impact/thar-water.jpg" className="reveal-right aspect-[3/2] md:order-2" />
            <div className="reveal-left">
              <span className="text-sm font-bold tabular-nums text-green">02</span>
              <h2 className="mt-3 text-3xl font-extrabold tracking-tight">Donate to a project.</h2>
              <p className="mt-4 text-lg font-semibold leading-relaxed text-ink">
                Every donation reaches a real family, a real student or a real patient through one of our projects.
              </p>
              <dl className="mt-6 rounded-xl bg-green-dark p-6 text-white">
                <dt className="text-xs font-bold uppercase tracking-widest text-lime">UBL bank account</dt>
                <dd className="mt-1 font-mono text-lg">{org.bank.replace("UBL ", "")}</dd>
                {org.wallets.map((w) => (
                  <div key={w.name} className="mt-4 border-t border-white/15 pt-4">
                    <dt className="text-xs font-bold uppercase tracking-widest text-lime">{w.name}</dt>
                    <dd className="mt-1 font-mono text-lg">{w.number}</dd>
                    <dd className="text-sm text-white/70">{w.holder}</dd>
                  </div>
                ))}
              </dl>
              <p className="mt-4 text-sm text-muted">After donating, record it on our donate page to get your receipt.</p>
              <div className="mt-6">
                <Button href="/donate">Donate and get a receipt →</Button>
              </div>
            </div>
          </li>

          <li className="grid items-center gap-8 md:grid-cols-2 md:gap-16">
            <PhotoSlot label="Girls holding the plants they will grow" src="/impact/school-girls.jpeg" className="reveal-left aspect-[3/2]" />
            <div className="reveal-right">
              <span className="text-sm font-bold tabular-nums text-green">03</span>
              <h2 className="mt-3 text-3xl font-extrabold tracking-tight">Lead in your city.</h2>
              <p className="mt-4 text-lg font-semibold leading-relaxed text-ink">
                Bring together {chapter.teamSize.replace(" core team members", "")} committed people and open a Hope Mission
                chapter. We share a clear 30-day plan to get you started.
              </p>
              <div className="mt-6">
                <Button href="/chapters">See how chapters work →</Button>
              </div>
            </div>
          </li>
        </ol>
      </section>

      {/* Teams you can join: icon cards, each with its own form */}
      <section className="bg-mint">
        <div className="wrap py-20 md:py-24">
          <div className="reveal flex flex-col items-center text-center">
            <Eyebrow>Teams you can join</Eyebrow>
            <h2 className="mt-4 text-3xl font-extrabold md:text-5xl">Find your place.</h2>
            <p className="mt-4 max-w-xl text-muted">Everyone has something to give. Pick the team that fits your heart and your skills.</p>
          </div>
          <ul className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-5">
            {teams.map((t) => (
              <li key={t.name} className="reveal">
                <Link href={`/join/volunteer?department=${encodeURIComponent(t.name)}`} className="group flex h-full flex-col rounded-2xl bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:shadow-lg">
                  <span className="grid h-12 w-12 place-items-center rounded-xl bg-mint text-green transition group-hover:bg-green group-hover:text-white">
                    <Icon name={t.icon} className="h-6 w-6" />
                  </span>
                  <p className="mt-5 text-lg font-bold">{t.name}</p>
                  <p className="mt-2 text-sm leading-relaxed text-muted">{t.text}</p>
                  <span className="mt-auto pt-5 text-sm font-bold text-green">Join this team <span className="inline-block transition group-hover:translate-x-1" aria-hidden>→</span></span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Projects you can support: photo cards */}
      <section className="bg-white">
        <div className="wrap py-20 md:py-24">
          <div className="reveal flex flex-col items-center text-center">
            <Eyebrow>Projects you can support</Eyebrow>
            <h2 className="mt-4 text-3xl font-extrabold md:text-5xl">Choose a cause.</h2>
            <p className="mt-4 max-w-xl text-muted">Every project is a family, a student or a patient waiting for someone like you.</p>
          </div>
          <ul className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {projects.map((pr) => (
              <li key={pr.slug} className="reveal">
                <Link href={projectHref(pr.slug)} className="group block overflow-hidden rounded-2xl border border-rule bg-white transition hover:-translate-y-1 hover:border-green hover:shadow-lg">
                  <PhotoSlot label={pr.title} src={pr.photo} className="aspect-[16/10] rounded-none" sizes="(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw" />
                  <div className="flex items-center justify-between gap-3 p-5">
                    <p className="font-bold leading-snug">{pr.title}</p>
                    <span className="text-green transition group-hover:translate-x-1" aria-hidden>→</span>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Stay connected: contact details, socials and page links */}
      <section className="bg-white pb-20 md:pb-24">
        <div className="wrap">
          <div className="reveal relative overflow-hidden rounded-3xl bg-gradient-to-br from-green to-green-dark p-8 text-white shadow-xl md:p-12">
            <div className="absolute -right-20 -top-20 h-64 w-64 rounded-full bg-lime/15 blur-2xl" aria-hidden />
            <div className="relative grid gap-10 lg:grid-cols-[3fr_2fr] lg:items-center">
              <div>
                <Eyebrow light>Stay connected</Eyebrow>
                <p className="mt-4 text-3xl font-extrabold leading-tight md:text-4xl">Have a question, or ready to start?</p>
                <p className="mt-4 max-w-xl text-white/80">Talk to us. Whether you want to volunteer, donate or open a chapter, our team is one message away.</p>
                <ul className="mt-8 flex flex-wrap gap-3">
                  {pageLinks.map((l) => (
                    <li key={l.href}>
                      <Link href={l.href} className="inline-flex items-center rounded-full border-2 border-white/40 px-5 py-2 text-sm font-bold transition hover:border-white hover:bg-white/10">{l.label} →</Link>
                    </li>
                  ))}
                </ul>
                <ul className="mt-8 flex flex-wrap gap-2.5">
                  {socials.map((so) => (
                    <li key={so.name}>
                      <a href={so.href} target="_blank" rel="noopener noreferrer" aria-label={so.name} title={so.name} style={{ color: brandColors[so.name] }} className="flex h-10 w-10 items-center justify-center rounded-full bg-white [--ig:url(#ig-grad)] transition motion-safe:hover:-translate-y-0.5">
                        <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" aria-hidden>{socialIcons[so.name]}</svg>
                      </a>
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
    </>
  );
}
