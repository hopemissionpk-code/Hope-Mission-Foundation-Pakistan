import type { Metadata } from "next";
import { PageIntro, PhotoSlot } from "@/components/ui";
import Icon from "@/components/Icon";
import { defaultProjects, org } from "@/lib/content";
import { cachedProjects } from "@/lib/projects";
import { pageMeta } from "@/lib/seo";
import Link from "next/link";

export const metadata: Metadata = pageMeta({
  title: "Blood donation",
  description: "Join Hope Mission Foundation Pakistan's blood donor network, host a blood camp, or request blood in an emergency.",
  path: "/blood-donation",
});

const options = [
  { href: "/blood-donation/register", title: "Register as a donor", text: "Join our volunteer donor network so we can call you when a patient near you needs your blood group.", label: "Register" },
  { href: "/blood-donation/host-camp", title: "Host a blood camp", text: "Bring a blood donation camp to your school, college, university or office. We arrange the team and screening.", label: "Host a camp" },
  { href: "/blood-donation/need-blood", title: "Need blood urgently?", text: "Find donors by blood group and city, or send us a request and we will reach out to donors.", label: "Find donors" },
];

const reasons = [
  { icon: "shield", title: "Reliability", text: `${org.short} has built a trusted, dependable donor network that answers when a family calls.` },
  { icon: "checklist", title: "Quality", text: "Safe practices and proper health screening at every camp, so every donation meets the right standard." },
  { icon: "droplet", title: "Result", text: "Blood reaches patients with thalassemia, accident victims and mothers in childbirth exactly when it is needed." },
];

// This page stays even if the project is deleted or unpublished.
const fallback = defaultProjects.find((p) => p.slug === "blood-donation")!;

export default async function BloodDonation() {
  const blood = (await cachedProjects()).find((p) => p.slug === "blood-donation") ?? fallback;
  return (
    <>
      <PageIntro eyebrow="Blood donation" title="One donation can save more than one life." photo="Blood donation drive" photoSrc={blood.photo}>
        {blood.text}
      </PageIntro>
      <section className="wrap grid items-center gap-10 py-16 md:grid-cols-2 md:py-24">
        <div className="reveal-left space-y-5 text-lg leading-relaxed text-ink">
          <h2 className="text-3xl font-extrabold leading-tight text-navy md:text-4xl">Blood Donation &amp; Emergency Support</h2>
          <p>Every drop of blood can make a difference. Patients living with thalassemia, accident victims, and mothers facing childbirth complications often need urgent blood support. We are working to build a strong network of volunteer blood donors who are ready to help save lives whenever emergencies arise.</p>
          <p>We also arrange blood donation camps, community awareness campaigns, and educational activities to encourage people to become regular voluntary blood donors.</p>
          <p><strong className="text-red">Be a reason someone gets another chance at life.</strong> Register as a volunteer donor, organize a blood donation camp at your institution, or help us spread awareness in your community. Together, we can save lives, one donation at a time.</p>
        </div>
        <PhotoSlot label="Blood bag during a transfusion" src="/impact/blood-transfusion.jpeg" className="reveal-right mx-auto aspect-[2/3] w-full max-w-sm" sizes="384px" />
      </section>
      <section className="bg-green text-white">
        <div className="wrap grid items-center gap-12 py-16 md:grid-cols-2 md:py-24">
          <div className="reveal">
            <h2 className="text-4xl font-extrabold leading-tight md:text-5xl">Why People Choose {org.name}</h2>
            <p className="mt-6 max-w-xl leading-relaxed text-white/85">
              Blood from unknown or unverified sources can put a patient at serious risk. At {org.short}, every donor is registered and screened and every request is followed up by our team, so trust is not just a promise: it is built into how we work.
            </p>
          </div>
          <ul className="grid gap-8">
            {reasons.map((r) => (
              <li key={r.title} className="reveal group flex gap-5">
                <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-white/10 ring-1 ring-white/20 transition duration-300 group-hover:bg-white group-hover:text-red motion-safe:group-hover:-translate-y-1 motion-safe:group-hover:rotate-6">
                  <Icon name={r.icon} className="h-9 w-9" />
                </span>
                <div>
                  <h3 className="text-xl font-bold transition group-hover:text-lime">{r.title}</h3>
                  <p className="mt-2 leading-relaxed text-white/80">{r.text}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>
      <section className="bg-paper">
        <div className="wrap grid gap-6 py-16 md:grid-cols-3 md:py-24">
          {options.map((o) => (
            <Link key={o.href} href={o.href} className="reveal group flex flex-col rounded-2xl bg-white p-8 shadow-sm ring-2 ring-transparent transition hover:-translate-y-1 hover:ring-red">
              <h2 className="text-xl font-extrabold text-navy">{o.title}</h2>
              <p className="mb-6 mt-3 flex-1 leading-relaxed text-muted">{o.text}</p>
              <span className="self-start rounded-full bg-red px-7 py-3.5 text-sm font-bold text-white transition group-hover:bg-red-bright">{o.label} →</span>
            </Link>
          ))}
        </div>
      </section>
    </>
  );
}
