import Link from "next/link";
import type { Filter, Document } from "mongodb";
import { db } from "@/lib/db";
import { chapterScope, requireAdmin } from "@/lib/auth/session";
import { can } from "@/lib/auth/roles";
import { Badge, escapeRegex, inputClass, listParams, PageHeader, Pagination } from "../ui";
import { provinces } from "./options";
import Form from "next/form";

export const instant = false;
export const metadata = { title: "City chapters" };
const PAGE = 20;

export default async function ChaptersPage({ searchParams }: PageProps<"/admin/chapters">) {
  const me = await requireAdmin("chapters.manage");
  const sp = await searchParams;
  const { page, q, status } = listParams(sp);
  const province = typeof sp.province === "string" ? sp.province : "";

  const filter: Filter<Document> = { ...chapterScope(me, "_id") };
  if (q) filter.$or = ["name", "city"].map((f) => ({ [f]: { $regex: escapeRegex(q), $options: "i" } }));
  if (status) filter.status = status;
  if (province) filter.province = province;

  const col = (await db()).collection("chapters");
  const [rows, total] = await Promise.all([
    col.find(filter, { projection: { name: 1, city: 1, province: 1, status: 1, published: 1, leadership: 1 } }).sort({ city: 1 }).skip((page - 1) * PAGE).limit(PAGE).toArray(),
    col.countDocuments(filter),
  ]);
  const qs = (n: number) => `/admin/chapters?${new URLSearchParams({ page: String(n), q, status, province })}`;

  return (
    <div className="grid gap-6">
      <PageHeader title="City chapters" intro="Chapters that are running. New applications from the website arrive under Chapter requests; approve one there and its chapter goes live on the website." action={can(me.role, "chapters.approve") ? { href: "/admin/chapters/new", label: "New chapter" } : undefined} />
      <Form id="list" action="/admin/chapters" scroll={false} className="scroll-mt-24 flex flex-wrap gap-2">
        <label className="sr-only" htmlFor="q">Search</label>
        <input id="q" name="q" defaultValue={q} placeholder="Search name or city" className={`${inputClass} max-w-xs`} />
        <label className="sr-only" htmlFor="province">Province</label>
        <select id="province" name="province" defaultValue={province} className={`${inputClass} w-auto!`}>
          <option value="">All provinces</option>
          {provinces.map((p) => <option key={p}>{p}</option>)}
        </select>
        <label className="sr-only" htmlFor="status">Status</label>
        <select id="status" name="status" defaultValue={status} className={`${inputClass} w-auto!`}>
          <option value="">All statuses</option><option value="active">Active</option><option value="inactive">Inactive</option>
        </select>
        <button className="rounded-xl bg-navy px-5 py-2 text-sm font-bold text-white shadow-sm transition hover:bg-ink">Apply</button>
      </Form>

      <div className="overflow-x-auto rounded-2xl border border-rule bg-white shadow-sm">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-rule bg-paper/70 text-[11px] font-bold uppercase tracking-wider text-muted">
            <tr><th className="px-4 py-3">Chapter</th><th className="px-4 py-3">City</th><th className="px-4 py-3">Province</th><th className="px-4 py-3">President</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Website</th></tr>
          </thead>
          <tbody className="divide-y divide-rule">
            {rows.length === 0 && <tr><td colSpan={6} className="px-4 py-10 text-center text-muted">{q || status || province ? "No chapters match these filters." : <>No chapters yet. Review applications under <Link href="/admin/chapter-requests" className="font-bold text-green hover:underline">Chapter requests</Link>, or add one with New chapter.</>}</td></tr>}
            {rows.map((r) => (
              <tr key={String(r._id)} className="relative cursor-pointer transition hover:bg-mint/40">
                <td className="px-4 py-3 font-semibold"><Link href={`/admin/chapters/${r._id}`} className="text-green-dark after:absolute after:inset-0 after:content-[''] hover:underline">{r.name}</Link></td>
                <td className="px-4 py-3">{r.city}</td>
                <td className="px-4 py-3">{r.province}</td>
                <td className="px-4 py-3">{r.leadership?.find((l: { position: string }) => l.position === "President")?.name ?? <span className="text-muted">Vacant</span>}</td>
                <td className="px-4 py-3"><Badge value={r.status} /></td>
                <td className="px-4 py-3"><Badge value={r.published ? "published" : "draft"} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Pagination page={page} pages={Math.max(1, Math.ceil(total / PAGE))} total={total} href={qs} />
    </div>
  );
}
