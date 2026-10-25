import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Eyebrow } from "@/components/ui";
import { departments } from "@/lib/content";
import ApplicationForm from "./ApplicationForm";

const copy = {
  member: { title: "Become a member", intro: "Members are the backbone of Hope Mission. Fill in the form and your city chapter will contact you." },
  volunteer: { title: "Join as a volunteer", intro: "Give your time and skills to welfare drives, medical camps, blood donation, plantation and more." },
};

// Both kinds are prerendered, so a blocking route costs nothing here.
export const instant = false;

export function generateStaticParams() {
  return [{ kind: "member" }, { kind: "volunteer" }];
}

export async function generateMetadata({ params }: PageProps<"/join/[kind]">): Promise<Metadata> {
  const { kind } = await params;
  const c = copy[kind as keyof typeof copy];
  if (!c) return {};
  return pageMeta({ title: c.title, description: `${c.title} with Hope Mission Foundation Pakistan. Fill in the short form and our team will contact you.`, path: `/join/${kind}` });
}

export default async function JoinPage({ params }: PageProps<"/join/[kind]">) {
  const { kind } = await params;
  if (kind !== "member" && kind !== "volunteer") notFound();
  return (
    <section className="wrap max-w-3xl py-16 md:py-24">
      <Eyebrow>Get involved</Eyebrow>
      <h1 className="mt-3 text-4xl font-extrabold tracking-tight">{copy[kind].title}</h1>
      <p className="mt-4 text-lg text-muted">{copy[kind].intro}</p>
      <div className="mt-10 rounded-3xl bg-white p-6 shadow-sm md:p-10">
        {/* useSearchParams (department preset) needs a Suspense boundary */}
        <Suspense>
          <ApplicationForm kind={kind} departments={departments} />
        </Suspense>
      </div>
    </section>
  );
}
