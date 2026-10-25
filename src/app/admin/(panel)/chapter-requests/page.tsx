import Link from "next/link";
import type { Filter, Document } from "mongodb";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth/session";
import { Badge, escapeRegex, inputClass, listParams, PageHeader, Pagination } from "../ui";
import { statusLabels } from "../applications/filters";

export const instant = false;
export const metadata = { title: "Chapter requests" };
const PAGE = 25;

export default async function ChapterRequestsPage({ searchParams }: PageProps<"/admin/chapter-requests">) {
  await requireAdmin("chapters.approve");
  const sp = await searchParams;
  const { page, q, status } = listParams(sp);
  const filter: Filter<Document> = {};
  if (q) filter.$or = ["name", "email", "phone", "city"].map((f) => ({ [f]: { $regex: escapeRegex(q), $options: "i" } }));
  if (status) filter.status = status;

  const col = (await db()).collection("chapterRequests");
  const [rows, total, open] = await Promise.all([
    col.find(filter, { projection: { name: 1, city: 1, province: 1, teamSize: 1, status: 1, createdAt: 1 } }).sort({ createdAt: -1 }).skip((page - 1) * PAGE).limit(PAGE).toArray(),
    col.countDocuments(filter),
    col.countDocuments({ status: { $in: ["pending", "under_review"] } }),
  ]);
  const qs = (n: number) => `/admin/chapter-requests?${new URLSearchParams({ page: String(n), q, status })}`;

  return (
    <div className="grid gap-6">
      <PageHeader title="Chapter requests" intro={`${open} request${open === 1 ? "" : "s"} waiting for review. Requests arrive from the form on the public Chapters page.`} />
      <form className="flex flex-wrap gap-2">
        <label className="sr-only" htmlFor="q">Search</label>
        <input id="q" name="q" defaultValue={q} placeholder="Name, email, phone or city" className={`${inputClass} max-w-xs`} />
        <label className="sr-only" htmlFor="status">Status</label>
        <select id="status" name="status" defaultValue={status} className={`${inputClass} w-auto!`}>
          <option value="">All statuses</option>
          {Object.entries(statusLabels).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
        <button className="rounded-xl bg-navy px-5 py-2 text-sm font-bold text-white shadow-sm transition hover:bg-ink">Apply</button>
      </form>

      <div className="overflow-x-auto rounded-2xl border border-rule bg-white shadow-sm">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-rule bg-paper/70 text-[11px] font-bold uppercase tracking-wider text-muted">
            <tr><th className="px-4 py-3">Applicant</th><th className="px-4 py-3">City</th><th className="px-4 py-3">Province</th><th className="px-4 py-3">Team</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Sent</th></tr>
          </thead>
          <tbody className="divide-y divide-rule">
            {rows.length === 0 && <tr><td colSpan={6} className="px-4 py-10 text-center text-muted">{q || status ? "Nothing matches these filters." : "No chapter requests yet."}</td></tr>}
            {rows.map((r) => (
              <tr key={String(r._id)} className="transition hover:bg-mint/40">
                <td className="px-4 py-3 font-semibold"><Link href={`/admin/chapter-requests/${r._id}`} className="hover:text-green">{r.name}</Link></td>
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
