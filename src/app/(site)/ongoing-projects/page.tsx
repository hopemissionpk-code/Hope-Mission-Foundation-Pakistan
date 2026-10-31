import type { Metadata } from "next";
import { Suspense } from "react";
import HeroCarousel from "@/components/HeroCarousel";
import Targets, { cachedBloodCard, cachedTargets } from "@/components/Targets";
import { PageIntro } from "@/components/ui";
import { pageMeta } from "@/lib/seo";

export const metadata: Metadata = pageMeta({
  title: "Ongoing projects",
  description: "This month's projects and fundraising targets at Hope Mission Foundation Pakistan, with how much has been raised so far.",
  path: "/ongoing-projects",
});

const pkr = (n: number) => `Rs ${n.toLocaleString("en-PK")}`;

// A hero slide per ongoing project, with its own photo; the plain intro when there are none.
async function Hero() {
  const [targets, bloodCard] = await Promise.all([cachedTargets(), cachedBloodCard()]);
  if (!targets.length) return <Intro />;
  return (
    <HeroCarousel
      slides={targets.map((t) => ({
        eyebrow: t.goal ? `Ongoing project · ${pkr(t.raised)} of ${pkr(t.goal)} raised` : "Ongoing project",
        title: t.title,
        text: t.text,
        cta: { href: `/donate?project=${t.slug}#donate-form`, label: "Support this project" },
        photo: t.title,
        src: t.photo,
        cause: t.title,
        options: ["One-time donation", "Monthly support"],
      })).concat({
        eyebrow: `Ongoing project · ${pkr(bloodCard.raised)} of ${pkr(bloodCard.goal)} raised`,
        title: bloodCard.title,
        text: bloodCard.text,
        cta: { href: "/blood-donation", label: "Donate blood" },
        photo: bloodCard.title,
        src: bloodCard.photo,
        cause: bloodCard.title,
        options: ["One-time donation", "Monthly support"],
      })}
    />
  );
}

function Intro() {
  return (
    <PageIntro eyebrow="Ongoing projects" title="Be a reason for someone's hope." photo="Volunteers delivering ration" photoSrc="/impact/ration-delivery.jpeg">
        This month we are working to bring hope, relief and dignity to those in need. Your contribution, no matter how small, can help transform lives.
      </PageIntro>
  );
}

export default function OngoingProjects() {
  return (
    <>
      <Suspense fallback={<div className="h-[36rem] bg-navy" />}>
        <Hero />
      </Suspense>
      <section className="bg-paper">
        <div className="wrap py-20 md:py-24">
          <Suspense fallback={<div className="h-[34rem]" />}>
            <Targets grid />
          </Suspense>
        </div>
      </section>
    </>
  );
}
