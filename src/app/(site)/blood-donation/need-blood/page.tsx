import type { Metadata } from "next";
import Link from "next/link";
import Form from "next/form";
import { connection } from "next/server";
import { Suspense } from "react";
import { db } from "@/lib/db";
import { org } from "@/lib/content";
import { escapeRegex } from "@/lib/filters";
import { bloodGroups } from "@/lib/schemas/public";
import { pageMeta } from "@/lib/seo";
import { RequestForm } from "../BloodForms";
import CitySelect from "@/components/CitySelect";
import { Eyebrow } from "@/components/ui";

export const metadata: Metadata = pageMeta({ title: "Need blood urgently", description: "Find registered blood donors by blood group and city, or send an urgent blood request to Hope Mission.", path: "/blood-donation/need-blood" });

const PAGE = 24;

export default function NeedBlood(props: PageProps<"/blood-donation/need-blood">) {
  return (
    <>
      <section className="wrap py-14 md:py-20">
        <Link href="/blood-donation" className="text-sm font-bold text-green hover:underline">← Blood donation</Link>
        <div className="mt-6"><Eyebrow>Need blood urgently?</Eyebrow></div>
        <h1 className="intro-up mt-3 text-4xl font-extrabold tracking-tight text-navy">Our blood donors</h1>
        <p className="mt-3 text-muted">Find a donor by blood group and city, then fill the request form and our team will connect you. In an emergency call {org.phone}.</p>
        <Suspense fallback={<div className="mt-8 h-96 animate-pulse rounded-2xl bg-paper" />}>
          <Donors searchParams={props.searchParams} />
        </Suspense>
      </section>
      <section id="request" className="scroll-mt-24 bg-paper">
        <div className="wrap max-w-4xl py-14 md:py-20">
          <h2 className="reveal text-3xl font-extrabold text-navy md:text-4xl">Request blood</h2>
          <p className="mt-3 text-lg text-muted">Can&rsquo;t find a donor? Send a request and our team will find donors for you.</p>
          <div className="rise mt-8 rounded-2xl bg-white p-6 shadow-sm md:p-8"><RequestForm /></div>
        </div>
      </section>
    </>
  );
}

async function Donors({ searchParams }: { searchParams: PageProps<"/blood-donation/need-blood">["searchParams"] }) {
  const sp = await searchParams;
  const str = (v: unknown) => (typeof v === "string" ? v.trim().slice(0, 80) : "");
  const group = bloodGroups.find((g) => g === sp.group) ?? "";
  const city = str(sp.city);
  const page = Math.max(1, Number(sp.page) || 1);
  const filter = { ...(group && { bloodGroup: group }), ...(city && { city: { $regex: `^\\s*${escapeRegex(city)}\\s*$`, $options: "i" } }) };
  await connection(); // live donor list, read per request (the Mongo driver reads the clock)
  const col = (await db()).collection("bloodDonors");
  // Only name, group and city are public; donor contact goes through a request the admin handles.
  const [rows, total, counts] = await Promise.all([
    col.find(filter, { projection: { _id: 1, name: 1, bloodGroup: 1, city: 1 } }).sort({ createdAt: -1 }).skip((page - 1) * PAGE).limit(PAGE).toArray(),
    col.countDocuments(filter),
    col.aggregate<{ _id: string; n: number }>([{ $group: { _id: "$bloodGroup", n: { $sum: 1 } } }]).toArray(),
  ]);
  const pages = Math.max(1, Math.ceil(total / PAGE));
  const href = (g: string, p = 1) => `/blood-donation/need-blood?${new URLSearchParams({ ...(g && { group: g }), ...(city && { city }), ...(p > 1 && { page: String(p) }) })}#donors`;

  return (
    <div id="donors" className="scroll-mt-24">
      <div className="mt-8 flex flex-wrap gap-2">
        {["", ...bloodGroups].map((g) => (
          <Link key={g || "all"} href={href(g)} scroll={false} aria-current={group === g ? "true" : undefined} className={`rounded-full px-4 py-2 text-sm font-bold ring-1 transition ${group === g ? "bg-red text-white ring-red" : "bg-white text-navy ring-rule hover:ring-red"}`}>
            {g || "All"} <span className="opacity-70">({g ? counts.find((c) => c._id === g)?.n ?? 0 : counts.reduce((a, c) => a + c.n, 0)})</span>
          </Link>
        ))}
      </div>
      <Form action="/blood-donation/need-blood" scroll={false} className="mt-4 flex max-w-md gap-2">
        {group && <input type="hidden" name="group" value={group} />}
        <label className="sr-only" htmlFor="donor-city">City</label>
        <CitySelect key={city} id="donor-city" name="city" defaultValue={city} placeholder="All cities" className="min-w-0 flex-1 rounded-full border-2 border-rule bg-white px-5 py-2.5 outline-none focus:border-green" />
        <button className="rounded-full bg-navy px-6 py-2.5 text-sm font-bold text-white hover:bg-ink">Search</button>
      </Form>

      {rows.length === 0 ? (
        <p className="mt-8 rounded-2xl bg-paper px-6 py-12 text-center text-muted">
          No donors found{group && ` for ${group}`}{city && ` in ${city}`}. <a href="#request" className="font-bold text-green hover:underline">Send a request below</a> and our team will help.
        </p>
      ) : (
        <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {rows.map((r) => (
            <li key={String(r._id)} className="reveal flex items-center gap-4 rounded-2xl bg-white p-5 shadow-sm ring-1 ring-rule transition hover:shadow-md">
              <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-red/10 text-xl font-extrabold text-red ring-2 ring-red/20">{r.bloodGroup}</span>
              <div className="min-w-0 flex-1">
                <p className="truncate font-bold text-navy">{r.name}</p>
                <p className="truncate text-sm text-muted">{r.city}</p>
                <a href="#request" className="mt-1 inline-flex text-sm font-bold text-green hover:underline">Request this donor →</a>
              </div>
            </li>
          ))}
        </ul>
      )}
      {pages > 1 && (
        <nav aria-label="Pagination" className="mt-8 flex items-center justify-between text-sm">
          <span className="text-muted">Page {page} of {pages} · {total} donors</span>
          <span className="flex gap-2">
            {page > 1 && <Link href={href(group, page - 1)} className="rounded-full px-4 py-2 font-bold ring-1 ring-rule hover:bg-paper">Previous</Link>}
            {page < pages && <Link href={href(group, page + 1)} className="rounded-full px-4 py-2 font-bold ring-1 ring-rule hover:bg-paper">Next</Link>}
          </span>
        </nav>
      )}
    </div>
  );
}
