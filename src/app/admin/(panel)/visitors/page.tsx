import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth/session";
import LocalTime from "./LocalTime";
import { inputClass, listParams, PageHeader, Pagination } from "../ui";

export const instant = false;
export const metadata = { title: "Visitors" };
const PAGE = 30;
const ranges = { "1": "Last 24 hours", "7": "Last 7 days", "30": "Last 30 days", "90": "Last 90 days" } as const;

type Visit = { _id: string; start: Date; end: Date; city: string; region: string; country: string; source: string; device: string; pages: { path: string; at: Date }[] };

// Outside the component: the page renders per request (instant = false), so "now" is read at request time.
const since = (days: number) => new Date(Date.now() - days * 864e5);

const place = (v: { city?: string; region?: string; country?: string }) => [v.city, v.region, v.country].filter(Boolean).join(", ") || "Unknown";

function Top({ title, rows }: { title: string; rows: { _id: string; n: number }[] }) {
  return (
    <section className="rounded-xl border border-rule bg-white p-5">
      <h2 className="text-sm font-bold uppercase tracking-wide text-muted">{title}</h2>
      <ol className="mt-3 grid gap-1.5 text-sm">
        {rows.length === 0 && <li className="text-muted">No data yet.</li>}
        {rows.map((r) => <li key={r._id} className="flex justify-between gap-3"><span className="truncate">{r._id || "Unknown"}</span><span className="font-bold tabular-nums">{r.n}</span></li>)}
      </ol>
    </section>
  );
}

export default async function VisitorsPage({ searchParams }: PageProps<"/admin/visitors">) {
  await requireAdmin("dashboard.view");
  const sp = await searchParams;
  const { page } = listParams(sp);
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
      <form className="flex flex-wrap gap-2">
        <label className="sr-only" htmlFor="days">Period</label>
        <select id="days" name="days" defaultValue={days} className={`${inputClass} w-auto!`}>
          {Object.entries(ranges).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
        <button className="rounded-lg bg-navy px-4 py-2 text-sm font-bold text-white">Apply</button>
      </form>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-xl border border-rule bg-white p-5"><p className="text-sm text-muted">Visits</p><p className="mt-1 text-3xl font-extrabold tabular-nums">{total}</p></div>
        <div className="rounded-xl border border-rule bg-white p-5"><p className="text-sm text-muted">Pages opened</p><p className="mt-1 text-3xl font-extrabold tabular-nums">{views}</p></div>
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        <Top title="Top cities" rows={cities} />
        <Top title="Came from" rows={sources.map((s) => ({ ...s, _id: s._id || "Direct / typed the address" }))} />
        <Top title="Most opened pages" rows={pages} />
      </div>

      <div className="overflow-x-auto rounded-xl border border-rule bg-white">
        <table className="w-full text-left text-sm">
          <thead className="bg-paper text-xs uppercase tracking-wide text-muted">
            <tr><th className="px-4 py-3">Time</th><th className="px-4 py-3">Location</th><th className="px-4 py-3">Came from</th><th className="px-4 py-3">Device</th><th className="px-4 py-3">Pages opened (in order)</th></tr>
          </thead>
          <tbody className="divide-y divide-rule">
            {rows.length === 0 && <tr><td colSpan={5} className="px-4 py-10 text-center text-muted">No visits in this period.</td></tr>}
            {rows.map((v) => (
              <tr key={v._id} className="align-top hover:bg-paper">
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
      <Pagination page={page} pages={Math.max(1, Math.ceil(total / PAGE))} total={total} href={(n) => `/admin/visitors?days=${days}&page=${n}`} />
    </div>
  );
}
