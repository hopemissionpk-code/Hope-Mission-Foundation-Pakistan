import Link from "next/link";
import type { Filter, Document } from "mongodb";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth/session";
import { Badge, escapeRegex, inputClass, listParams, PageHeader, Pagination } from "../ui";

export const instant = false;
export const metadata = { title: "Projects" };
const PAGE = 20;
const sorts: Record<string, Record<string, 1 | -1>> = { updated: { updatedAt: -1 }, title: { title: 1 }, start: { startDate: -1 } };

export default async function ProjectsPage({ searchParams }: PageProps<"/admin/projects">) {
  await requireAdmin("projects.manage");
  const sp = await searchParams;
  const { page, q, status } = listParams(sp);
  const sort = typeof sp.sort === "string" && sorts[sp.sort] ? sp.sort : "updated";

  const filter: Filter<Document> = {};
  if (q) filter.$or = ["title", "city", "department"].map((f) => ({ [f]: { $regex: escapeRegex(q), $options: "i" } }));
  if (status === "draft") filter.published = false;
  else if (status) filter.status = status;

  const col = (await db()).collection("projects");
  const [rows, total] = await Promise.all([
    col.find(filter, { projection: { title: 1, city: 1, status: 1, published: 1, featured: 1, updatedAt: 1 } }).sort(sorts[sort]).skip((page - 1) * PAGE).limit(PAGE).toArray(),
    col.countDocuments(filter),
  ]);
  const qs = (n: number) => `/admin/projects?${new URLSearchParams({ page: String(n), q, status, sort })}`;

  return (
    <div className="grid gap-6">
      <PageHeader title="Projects" intro="Create and update the projects shown on the website." action={{ href: "/admin/projects/new", label: "New project" }} />

      <form className="flex flex-wrap gap-2">
        <label className="sr-only" htmlFor="q">Search</label>
        <input id="q" name="q" defaultValue={q} placeholder="Search title, city, department" className={`${inputClass} max-w-xs`} />
        <label className="sr-only" htmlFor="status">Status</label>
        <select id="status" name="status" defaultValue={status} className={`${inputClass} w-auto!`}>
          <option value="">All statuses</option><option value="planned">Planned</option><option value="ongoing">Ongoing</option><option value="completed">Completed</option><option value="archived">Archived</option><option value="draft">Unpublished</option>
        </select>
        <label className="sr-only" htmlFor="sort">Sort</label>
        <select id="sort" name="sort" defaultValue={sort} className={`${inputClass} w-auto!`}>
          <option value="updated">Recently updated</option><option value="title">Title A–Z</option><option value="start">Start date</option>
        </select>
        <button className="rounded-xl bg-navy px-5 py-2 text-sm font-bold text-white shadow-sm transition hover:bg-ink">Apply</button>
      </form>

      <div className="overflow-x-auto rounded-2xl border border-rule bg-white shadow-sm">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-rule bg-paper/70 text-[11px] font-bold uppercase tracking-wider text-muted">
            <tr><th className="px-4 py-3">Project</th><th className="px-4 py-3">City</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Website</th><th className="px-4 py-3">Updated</th></tr>
          </thead>
          <tbody className="divide-y divide-rule">
            {rows.length === 0 && (
              <tr><td colSpan={5} className="px-4 py-10 text-center text-muted">{q || status ? "No projects match these filters." : "No projects yet. Create the first one."}</td></tr>
            )}
            {rows.map((r) => (
              <tr key={String(r._id)} className="relative cursor-pointer transition hover:bg-mint/40">
                <td className="px-4 py-3 font-semibold"><Link href={`/admin/projects/${r._id}`} className="text-green-dark after:absolute after:inset-0 after:content-[''] hover:underline">{r.title}</Link>{r.featured && <span className="ml-2 text-xs text-green">★ Featured</span>}</td>
                <td className="px-4 py-3">{r.city || "—"}</td>
                <td className="px-4 py-3"><Badge value={r.status} /></td>
                <td className="px-4 py-3"><Badge value={r.published ? "published" : "draft"} /></td>
                <td className="px-4 py-3 text-muted">{r.updatedAt?.toLocaleDateString("en-PK")}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Pagination page={page} pages={Math.max(1, Math.ceil(total / PAGE))} total={total} href={qs} />
    </div>
  );
}
