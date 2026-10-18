import type { Metadata } from "next";
import Link from "next/link";
import { Button, Eyebrow, PageIntro } from "@/components/ui";
import { chapter, org, projects } from "@/lib/content";

export const metadata: Metadata = {
  title: "Get involved",
  description: "Volunteer, become a member, or support the work of Hope Mission Foundation Pakistan.",
};

export default function GetInvolved() {
  return (
    <>
      <PageIntro eyebrow="Get involved" title="Give your time. Give your voice. Give hope." photo="Volunteers in action">
        Hope Mission runs on the energy of young volunteers and the trust of people who support its work.
      </PageIntro>

      <section className="grid wrap gap-6 py-20 lg:grid-cols-3">
        <div className="rounded-2xl border border-rule bg-white p-8 md:p-10">
          <Eyebrow>Volunteer & membership</Eyebrow>
          <h2 className="mt-5 text-3xl font-extrabold tracking-tight">Join a city team.</h2>
          <p className="mt-4 leading-relaxed text-muted">
            Help at medical camps, blood donation drives, plantation campaigns and welfare activities, or put your skills
            to work in social media, finance or human rights.
          </p>
          {/* shortcut: volunteer form needs the database stage; WhatsApp/contact until then */}
          <p className="mt-6 text-sm text-muted">Online registration is coming soon. For now, message us:</p>
          <p className="mt-2 font-bold">
            <a href={`tel:${org.phone.replace("-", "")}`} className="text-green underline decoration-green decoration-2 underline-offset-4">{org.phone}</a>
          </p>
        </div>

        <div id="support" className="rounded-2xl bg-green-dark p-8 text-white md:p-10">
          <Eyebrow light>Support our work</Eyebrow>
          <h2 className="mt-5 text-3xl font-extrabold tracking-tight">Donate to a project.</h2>
          <dl className="mt-8 space-y-4 rounded-xl bg-white/10 p-6">
            <div>
              <dt className="text-xs font-bold uppercase tracking-widest text-lime">Bank account</dt>
              <dd className="mt-1 font-mono text-lg">{org.bank}</dd>
            </div>
          </dl>
          <p className="mt-6 text-sm text-white/70">Please message us after donating so we can confirm receipt.</p>
        </div>

        <div className="flex flex-col rounded-2xl border border-rule bg-white p-8 md:p-10">
          <Eyebrow>City chapters</Eyebrow>
          <h2 className="mt-5 text-3xl font-extrabold tracking-tight">Lead in your city.</h2>
          <p className="mt-4 leading-relaxed text-muted">
            Bring together {chapter.teamSize.replace(" core team members", "")} committed people and open a Hope Mission
            chapter. We share a clear 30-day plan to get you started.
          </p>
          <div className="mt-auto pt-8">
            <Button href="/chapters">See how chapters work</Button>
          </div>
        </div>
      </section>

      {/* Where help goes */}
      <section className="border-t border-rule bg-mint">
        <div className="wrap grid gap-14 py-20 md:grid-cols-2">
          <div>
            <Eyebrow>Teams you can join</Eyebrow>
            <h2 className="mt-5 text-3xl font-extrabold tracking-tight">Find your place.</h2>
            <ul className="mt-8 grid gap-3 sm:grid-cols-2">
              {chapter.departments.map((d) => (
                <li key={d} className="rounded-xl bg-white px-5 py-4 font-semibold">{d}</li>
              ))}
            </ul>
          </div>
          <div>
            <Eyebrow>Projects you can support</Eyebrow>
            <h2 className="mt-5 text-3xl font-extrabold tracking-tight">Choose a cause.</h2>
            <ul className="mt-8 flex flex-wrap gap-2">
              {projects.map((pr) => (
                <li key={pr.slug}>
                  <Link href={`/projects#${pr.slug}`} className="inline-block rounded-full border border-green/30 bg-white px-4 py-2 text-sm font-semibold text-green hover:border-green">
                    {pr.title}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section className="border-t border-rule">
        <div className="grid wrap items-center gap-8 py-16 md:grid-cols-[1fr_auto]">
          <div>
            <Eyebrow>WhatsApp channel</Eyebrow>
            <p className="mt-4 text-2xl font-bold">Follow our work as it happens.</p>
            <p className="mt-2 font-mono text-muted">{org.whatsapp}</p>
          </div>
          <div className="flex h-36 w-36 items-center justify-center rounded-xl border-2 border-dashed border-rule text-center text-xs font-semibold text-muted">
            QR code
            <br />
            [WHATSAPP QR]
          </div>
        </div>
      </section>
    </>
  );
}
