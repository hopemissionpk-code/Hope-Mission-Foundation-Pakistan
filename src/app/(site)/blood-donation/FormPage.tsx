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
        <p className="intro-up mt-4 text-lg text-muted">{intro}</p>
        <div className="intro-up relative mt-10 overflow-hidden rounded-3xl bg-white p-6 shadow-xl shadow-navy/5 ring-1 ring-rule md:p-10">
          <span className="absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-red via-red-bright to-red" aria-hidden />
          {children}
        </div>
      </div>
    </section>
  );
}
