import Link from "next/link";
import { Eyebrow } from "@/components/ui";

// Shell for the three blood donation sub-pages: back link, heading, intro, then the form card.
export default function FormPage({ title, intro, children }: { title: string; intro: string; children: React.ReactNode }) {
  return (
    <section className="bg-paper">
      <div className="wrap max-w-4xl py-14 md:py-20">
        <Link href="/blood-donation" className="text-sm font-bold text-green hover:underline">← Blood donation</Link>
        <div className="mt-6"><Eyebrow>Blood donation</Eyebrow></div>
        <h1 className="intro-up mt-3 text-4xl font-extrabold tracking-tight text-navy">{title}</h1>
        <p className="mt-4 text-lg text-muted">{intro}</p>
        <div className="rise mt-10 rounded-2xl bg-white p-6 shadow-sm md:p-8">{children}</div>
      </div>
    </section>
  );
}
