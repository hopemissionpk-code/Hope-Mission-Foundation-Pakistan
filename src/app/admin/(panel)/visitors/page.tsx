import { db } from "@/lib/db";
import Icon from "@/components/Icon";
import { requireAdmin } from "@/lib/auth/session";
import { Suspense } from "react";
import { trafficRangeKey } from "@/lib/admin/analytics";
import TrafficCard, { TrafficSkeleton } from "../analytics/TrafficCard";
import LocalTime from "./LocalTime";
import { inputClass, listParams, PageHeader, Pagination } from "../ui";
import Form from "next/form";

export const instant = false;
export const metadata = { title: "Visitors" };
const PAGE = 30;
const ranges = { "1": "Last 24 hours", "7": "Last 7 days", "30": "Last 30 days", "90": "Last 90 days" } as const;

type Visit = { _id: string; start: Date; end: Date; city: string; region: string; country: string; source: string; device: string; pages: { path: string; at: Date }[] };

// Outside the component: the page renders per request (instant = false), so "now" is read at request time.
const since = (days: number) => new Date(Date.now() - days * 864e5);

const place = (v: { city?: string; region?: string; country?: string }) => [v.city, v.region, v.country].filter(Boolean).join(", ") || "Unknown";

function Top({ title, rows }: { title: string; rows: { _id: string; n: number }[] }) {
  const max = Math.max(1, ...rows.map((r) => r.n));
  return (
    <section className="rounded-2xl border border-rule bg-white shadow-sm p-5">
      <h2 className="text-xs font-bold uppercase tracking-wider text-muted">{title}</h2>
      <ol className="mt-4 grid gap-3 text-sm">
        {rows.length === 0 && <li className="text-muted">No data yet.</li>}
        {rows.map((r) => (
          <li key={r._id} className="grid gap-1">
            <span className="flex justify-between gap-3"><span className="w-0 min-w-0 flex-1 truncate font-semibold">{r._id || "Unknown"}</span><span className="font-bold tabular-nums">{r.n}</span></span>
            <span aria-hidden className="h-1.5 overflow-hidden rounded-full bg-paper"><span className="block h-full rounded-full bg-gradient-to-r from-green to-lime" style={{ width: `${(r.n / max) * 100}%` }} /></span>
          </li>
        ))}
      </ol>
    </section>
  );
}

export default async function VisitorsPage({ searchParams }: PageProps<"/admin/visitors">) {
  await requireAdmin("dashboard.view");
  const sp = await searchParams;
  const { page } = listParams(sp);
  const traffic = trafficRangeKey(sp.traffic);
  const days = typeof sp.days === "string" && sp.days in ranges ? (sp.days as keyof typeof ranges) : "7";
  const match = { at: { $gte: since(Number(days)) } };
  const col = (await db()).collection("pageViews");
  const top = (field: string) => [
    { $match: match },
    ...(field === "path" ? [] : [{ $group: { _id: "$sessionId", v: { $first: `$${field}` } } }, { $project: { [field]: "$v" } }]),
    { $group: { _id: `$${field}`, n: { $sum: 1 } } },
    { $sort: { n: -1 } },
    { $limit: 8 },
  ];
  const [visits, views, cities, sources, pages] = await Promise.all([
    col.aggregate<Visit>([
      { $match: match },
      { $sort: { at: 1 } },
      { $group: { _id: "$sessionId", start: { $first: "$at" }, end: { $last: "$at" }, city: { $first: "$city" }, region: { $first: "$region" }, country: { $first: "$country" }, source: { $first: "$source" }, device: { $first: "$device" }, pages: { $push: { path: "$path", at: "$at" } } } },
      { $sort: { start: -1 } },
      { $facet: { rows: [{ $skip: (page - 1) * PAGE }, { $limit: PAGE }], total: [{ $count: "n" }] } },
    ]).next() as Promise<{ rows: Visit[]; total: { n: number }[] } | null>,
    col.countDocuments(match),
    col.aggregate<{ _id: string; n: number }>(top("city")).toArray(),
    col.aggregate<{ _id: string; n: number }>(top("source")).toArray(),
    col.aggregate<{ _id: string; n: number }>(top("path")).toArray(),
  ]);
  const rows = visits?.rows ?? [];
  const total = visits?.total[0]?.n ?? 0;

  return (
    <div className="grid gap-6">
      <PageHeader title="Visitors" intro="Who visits the public website: their city, when they came, where they came from and which pages they opened. Kept for 90 days." />
      <Suspense fallback={<TrafficSkeleton />}>
        <TrafficCard range={traffic} href={(r) => `/admin/visitors?days=${days}&traffic=${r}`} />
      </Suspense>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-extrabold">Visit details</h2>
      <Form id="list" action="/admin/visitors" scroll={false} className="scroll-mt-24 flex flex-wrap gap-2">
        <label className="sr-only" htmlFor="days">Period</label>
        <select id="days" name="days" defaultValue={days} className={`${inputClass} w-auto!`}>
          {Object.entries(ranges).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
        <button className="rounded-xl bg-navy px-5 py-2 text-sm font-bold text-white shadow-sm transition hover:bg-ink">Apply</button>
        <input type="hidden" name="traffic" value={traffic} />
      </Form>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {[{ label: "Visits", value: total, icon: "users" }, { label: "Pages opened", value: views, icon: "eye" }].map((c) => (
          <div key={c.label} className="flex items-center justify-between rounded-2xl border border-rule bg-white p-5 shadow-sm">
            <span><span className="block text-sm font-semibold text-muted">{c.label} · {ranges[days].toLowerCase()}</span><span className="mt-1 block text-3xl font-extrabold tabular-nums">{c.value.toLocaleString("en-PK")}</span></span>
            <span aria-hidden className="flex h-11 w-11 items-center justify-center rounded-xl bg-mint text-green"><Icon name={c.icon} className="h-5 w-5" /></span>
          </div>
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        <Top title="Top cities" rows={cities} />
        <Top title="Came from" rows={sources.map((s) => ({ ...s, _id: s._id || "Direct / typed the address" }))} />
        <Top title="Most opened pages" rows={pages} />
      </div>

      <div className="overflow-x-auto rounded-2xl border border-rule bg-white shadow-sm">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-rule bg-paper/70 text-[11px] font-bold uppercase tracking-wider text-muted">
            <tr><th className="px-4 py-3">Time</th><th className="px-4 py-3">Location</th><th className="px-4 py-3">Came from</th><th className="px-4 py-3">Device</th><th className="px-4 py-3">Pages opened (in order)</th></tr>
          </thead>
          <tbody className="divide-y divide-rule">
            {rows.length === 0 && <tr><td colSpan={5} className="px-4 py-10 text-center text-muted">No visits in this period.</td></tr>}
            {rows.map((v) => (
              <tr key={v._id} className="align-top transition hover:bg-mint/40">
                <td className="whitespace-nowrap px-4 py-3"><LocalTime iso={v.start.toISOString()} /><span className="block text-xs text-muted">{Math.max(1, Math.round((+v.end - +v.start) / 60000))} min</span></td>
                <td className="px-4 py-3">{place(v)}</td>
                <td className="px-4 py-3">{v.source || <span className="text-muted">Direct</span>}</td>
                <td className="px-4 py-3">{v.device}</td>
                <td className="px-4 py-3"><ol className="flex flex-wrap gap-1">{v.pages.map((p, i) => <li key={i} className="rounded bg-paper px-2 py-0.5 font-mono text-xs">{p.path}</li>)}</ol></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Pagination page={page} pages={Math.max(1, Math.ceil(total / PAGE))} total={total} href={(n) => `/admin/visitors?days=${days}&traffic=${traffic}&page=${n}`} />
    </div>
  );
}
