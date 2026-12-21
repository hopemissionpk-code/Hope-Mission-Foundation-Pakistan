import Link from "next/link";
import type { Filter, Document } from "mongodb";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth/session";
import { chaptersByCity } from "@/lib/admin/analytics";
import CityTable from "../chapters/CityTable";
import { Badge, escapeRegex, inputClass, last30Group, listParams, PageHeader, Pagination, Panel, StatCards, trendStat } from "../ui";
import { BarList, Donut, num } from "../analytics/charts";
import { statusLabels } from "../applications/filters";
import Form from "next/form";

export const instant = false;
export const metadata = { title: "City chapters & requests" };
const PAGE = 25;

export default async function ChapterRequestsPage({ searchParams }: PageProps<"/admin/chapter-requests">) {
  const me = await requireAdmin("chapters.approve");
  const sp = await searchParams;
  const { page, q, status } = listParams(sp);
  const filter: Filter<Document> = {};
  if (q) filter.$or = ["name", "email", "phone", "city"].map((f) => ({ [f]: { $regex: escapeRegex(q), $options: "i" } }));
  if (status === "waiting") filter.status = { $in: ["pending", "under_review"] };
  else if (status) filter.status = status;

  const col = (await db()).collection("chapterRequests");
  const [rows, total, open, [st], cities] = await Promise.all([
    col.find(filter, { projection: { name: 1, city: 1, province: 1, teamSize: 1, status: 1, createdAt: 1 } }).sort({ createdAt: -1 }).skip((page - 1) * PAGE).limit(PAGE).toArray(),
    col.countDocuments(filter),
    col.countDocuments({ status: { $in: ["pending", "under_review"] } }),
    // Overview of every request, not just the filtered page.
    col.aggregate<{ status: { _id: string; n: number; team: number }[]; provinces: { _id: string; n: number; waiting: number }[]; cities: { _id: string; n: number }[]; recent: { last30: number; prev30: number }[] }>([{ $facet: {
      status: [{ $group: { _id: "$status", n: { $sum: 1 }, team: { $sum: "$teamSize" } } }],
      provinces: [{ $group: { _id: "$province", n: { $sum: 1 }, waiting: { $sum: { $cond: [{ $in: ["$status", ["pending", "under_review"]] }, 1, 0] } } } }, { $sort: { n: -1 } }],
      cities: [{ $group: { _id: "$city", n: { $sum: 1 } } }, { $sort: { n: -1 } }, { $limit: 6 }],
      recent: [{ $group: { _id: null, ...last30Group() } }],
    } }]).toArray(),
    chaptersByCity(await db(), me),
  ]);
  const by = Object.fromEntries(st.status.map((x) => [x._id, x]));
  const approved = by.approved?.n ?? 0, rejected = by.rejected?.n ?? 0;
  const recent = st.recent[0] ?? { last30: 0, prev30: 0 };
  const qs = (n: number) => `/admin/chapter-requests?${new URLSearchParams({ page: String(n), q, status })}`;

  return (
    <div className="grid gap-6">
      <PageHeader title="City chapters & requests" intro={`${open} request${open === 1 ? "" : "s"} waiting for review. Requests arrive from the form on the public Chapters page; approve one and its chapter goes live on the website.`} action={{ href: "/admin/chapters/new", label: "New chapter" }} />
      <StatCards stats={[
        { label: "Waiting for review", value: num(open), note: open ? "Needs a decision" : "All caught up", icon: "flag", alert: open > 0, href: "/admin/chapter-requests?status=pending" },
        { label: "Approved requests", value: num(approved), note: `${num(by.approved?.team ?? 0)} people in their teams`, icon: "pin" },
        { label: "New in last 30 days", value: num(recent.last30), icon: "chart", ...trendStat(recent.last30, recent.prev30) },
        { label: "Approval rate", value: approved + rejected ? `${Math.round((approved / (approved + rejected)) * 100)}%` : "—", note: `${num(approved)} approved · ${num(rejected)} rejected`, icon: "shield" },
      ]} />
      <div className="grid gap-4 lg:grid-cols-3">
        <Panel title="Requests by province"><BarList title="Requests by province" rows={st.provinces.map((x) => ({ label: x._id || "Unknown", value: x.n, note: x.waiting ? `${x.waiting} waiting` : undefined }))} /></Panel>
        <Panel title="Top cities"><BarList title="Requests by city" rows={st.cities.map((x) => ({ label: x._id || "Unknown", value: x.n }))} /></Panel>
        <Panel title="Request status"><Donut title="Requests by status" rows={[
          { label: "Approved", value: approved, color: "#006D36" },
          { label: "Waiting", value: open, color: "#C99A2E" },
          { label: "Rejected", value: rejected, color: "#B70509" },
        ]} /></Panel>
      </div>
      <div className="-mb-2 flex flex-wrap items-end justify-between gap-2">
        <h2 className="text-lg font-bold">City-wise chapters</h2>
        <Link href="/admin/chapters" className="text-sm font-bold text-green hover:underline">Manage all chapters →</Link>
      </div>
      <CityTable rows={cities ?? []} showRequests />
      <h2 className="-mb-2 text-lg font-bold">All requests</h2>
      <Form id="list" action="/admin/chapter-requests" scroll={false} className="scroll-mt-24 flex flex-wrap gap-2">
        <label className="sr-only" htmlFor="q">Search</label>
        <input id="q" name="q" defaultValue={q} placeholder="Name, email, phone or city" className={`${inputClass} max-w-xs`} />
        <label className="sr-only" htmlFor="status">Status</label>
        <select id="status" name="status" defaultValue={status} className={`${inputClass} w-auto!`}>
          <option value="">All statuses</option>
          <option value="waiting">Waiting for approval</option>
          {Object.entries(statusLabels).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
        <button className="rounded-xl bg-navy px-5 py-2 text-sm font-bold text-white shadow-sm transition hover:bg-ink">Apply</button>
      </Form>

      <div className="overflow-x-auto rounded-2xl border border-rule bg-white shadow-sm">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-rule bg-paper/70 text-[11px] font-bold uppercase tracking-wider text-muted">
            <tr><th className="px-4 py-3">Applicant</th><th className="px-4 py-3">City</th><th className="px-4 py-3">Province</th><th className="px-4 py-3">Team</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Sent</th></tr>
          </thead>
          <tbody className="divide-y divide-rule">
            {rows.length === 0 && <tr><td colSpan={6} className="px-4 py-10 text-center text-muted">{q || status ? "Nothing matches these filters." : "No chapter requests yet."}</td></tr>}
            {rows.map((r) => (
              <tr key={String(r._id)} className={`relative cursor-pointer transition hover:bg-mint/40 ${r.status === "pending" || r.status === "under_review" ? "bg-amber-50 shadow-[inset_4px_0_0_var(--color-amber-400)]" : ""}`}>
                <td className="px-4 py-3 font-semibold"><Link href={`/admin/chapter-requests/${r._id}`} className="text-green-dark after:absolute after:inset-0 after:content-[''] hover:underline">{r.name}</Link></td>
                <td className="px-4 py-3">{r.city}</td>
                <td className="px-4 py-3">{r.province}</td>
                <td className="px-4 py-3">{r.teamSize}</td>
                <td className="px-4 py-3"><Badge value={statusLabels[r.status]?.toLowerCase() ?? r.status} /></td>
                <td className="px-4 py-3 text-muted">{r.createdAt.toLocaleDateString("en-PK")}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Pagination page={page} pages={Math.max(1, Math.ceil(total / PAGE))} total={total} href={qs} />
    </div>
  );
}
