import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import Link from "next/link";
import { Suspense } from "react";
import { Eyebrow, PageIntro, PhotoSlot } from "@/components/ui";
import Icon from "@/components/Icon";
import { donationCauses, donationMethods, org } from "@/lib/content";
import DonateForm from "./DonateForm";
import { cachedTargets } from "@/components/Targets";
import { cachedProjects } from "@/lib/projects";

export const metadata: Metadata = pageMeta({
  title: "Donate",
  description: "Donate to Hope Mission Foundation Pakistan by UBL bank transfer, Easypaisa or JazzCash. Choose a project and get a receipt for your donation.",
  path: "/donate",
});

const steps = [
  { title: "Send your donation", text: "Transfer any amount to our UBL account, Easypaisa or JazzCash." },
  { title: "Fill in this form", text: "Tell us the project, your name, WhatsApp number and the amount." },
  { title: "Get your receipt", text: "Your receipt opens right away. Save or print it, and our finance team confirms the payment." },
];

const accounts = [
  { name: "UBL bank account", number: org.bank.replace("UBL ", ""), holder: org.name },
  ...org.wallets,
];

export default async function Donate() {
  const causes = [...donationCauses, ...(await cachedProjects())];
  return (
    <>
      <PageIntro eyebrow="Donate" title="Give with trust. Get a receipt." photo="Children drinking clean water in Thar" photoSrc="/impact/thar-water.jpg">
        Choose the project you want to support, send your donation, and receive a receipt for every rupee you give.
      </PageIntro>

      {/* Steps, lifted over the banner edge */}
      <ol className="wrap relative z-10 -mt-10 grid gap-5 md:-mt-14 md:grid-cols-3">
        {steps.map((s, i) => (
          <li key={s.title} className={`rise flex gap-5 rounded-3xl p-7 shadow-xl ${i === 2 ? "bg-green text-white" : "bg-white"}`}>
            <span className={`grid h-12 w-12 shrink-0 place-items-center rounded-2xl text-lg font-extrabold tabular-nums ${i === 2 ? "bg-white/15 text-lime" : "bg-mint text-green"}`}>{i + 1}</span>
            <span>
              <span className="block text-lg font-extrabold">{s.title}</span>
              <span className={`mt-1 block text-sm leading-relaxed ${i === 2 ? "text-white/80" : "text-muted"}`}>{s.text}</span>
            </span>
          </li>
        ))}
      </ol>

      {/* Account details beside the form, in one card */}
      <section id="donate-form" className="wrap scroll-mt-28 py-16 md:py-20">
        <div className="reveal grid overflow-hidden rounded-3xl border border-rule bg-white shadow-sm lg:grid-cols-[2fr_3fr]">
          <div className="relative overflow-hidden bg-gradient-to-br from-green to-green-dark p-8 text-white md:p-10">
            <div className="absolute -bottom-24 -right-24 h-72 w-72 rounded-full bg-lime/15 blur-2xl" aria-hidden />
            <div className="relative">
              <Eyebrow light>Where to send</Eyebrow>
              <h2 className="mt-4 text-2xl font-extrabold leading-tight md:text-3xl">Every rupee is recorded.</h2>
              <p className="mt-3 text-sm leading-relaxed text-white/80">
                Send your donation to any of these accounts, then fill in the form so it is recorded against the project you chose.
              </p>
              <dl className="mt-6 grid gap-2.5">
                {accounts.map((a) => (
                  <div key={a.name} className="rounded-2xl bg-white/10 px-5 py-3.5">
                    <dt className="text-xs font-bold uppercase tracking-widest text-lime">{a.name}</dt>
                    <dd className="mt-1 select-all font-mono text-lg font-bold">{a.number}</dd>
                    <dd className="text-sm text-white/70">{a.holder}</dd>
                  </div>
                ))}
              </dl>
              <p className="mt-6 flex items-start gap-3 text-sm leading-relaxed text-white/80">
                <Icon name="phone" className="mt-0.5 h-5 w-5 shrink-0 text-lime" />
                <span>Questions or giving in cash? Call or WhatsApp <a href={`tel:${org.phone.replace("-", "")}`} className="font-bold text-white underline underline-offset-4">{org.phone}</a>.</span>
              </p>
            </div>
          </div>

          <div className="p-8 md:p-10">
            <h2 className="text-2xl font-extrabold">Record your donation</h2>
            <p className="mt-1 text-sm text-muted">Fill this in after sending the money. Your receipt opens as soon as you submit.</p>
            {/* useSearchParams (project and amount preset) needs a Suspense boundary */}
            <Suspense>
              <DonateCauses />
            </Suspense>
          </div>
        </div>
      </section>

      {/* Causes: each card preselects its project in the form above */}
      <section className="bg-paper">
        <div className="wrap py-20 md:py-24">
          <div className="reveal flex flex-col items-center text-center">
            <Eyebrow>Choose a cause</Eyebrow>
            <h2 className="mt-4 text-3xl font-extrabold md:text-5xl">Where your gift goes.</h2>
            <p className="mt-4 max-w-xl text-muted">Pick a project and it is filled in for you. Your donation is used only for the cause you choose.</p>
          </div>
          <ul className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {causes.map((c) => (
              <li key={c.slug} className="reveal">
                <Link href={`/donate?project=${c.slug}#donate-form`} className="group block overflow-hidden rounded-2xl border border-rule bg-white transition hover:-translate-y-1 hover:border-green hover:shadow-lg">
                  <PhotoSlot label={c.title} src={c.photo} sizes="(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw" className="aspect-[3/2] rounded-none! [&_img]:transition [&_img]:duration-500 group-hover:[&_img]:scale-105" />
                  <span className="flex items-center justify-between gap-3 p-5">
                    <span className="font-bold">{c.title}</span>
                    <span className="shrink-0 text-sm font-bold text-red">Donate <span className="inline-block transition group-hover:translate-x-1" aria-hidden>→</span></span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </>
  );
}

// Ongoing projects first, then the general causes and the published projects.
async function DonateCauses() {
  const [ongoing, projects] = await Promise.all([cachedTargets(), cachedProjects()]);
  return <DonateForm causes={[...ongoing, ...donationCauses, ...projects].map(({ slug, title }) => ({ slug, title }))} methods={donationMethods} />;
}
