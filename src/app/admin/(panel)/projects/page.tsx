import Form from "next/form";
import Link from "next/link";
import type { Filter, Document } from "mongodb";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth/session";
import DeleteButton from "../DeleteButton";
import { Badge, escapeRegex, inputClass, listParams, PageHeader, Pagination } from "../ui";
import { deleteProject } from "./actions";

export const instant = false;
export const metadata = { title: "Projects" };
const PAGE = 20;

export default async function ProjectsPage({ searchParams }: PageProps<"/admin/projects">) {
  await requireAdmin("projects.manage");
  const { page, q, status } = listParams(await searchParams);
  const filter: Filter<Document> = {};
  if (q) filter.$or = ["title", "summary", "location"].map((f) => ({ [f]: { $regex: escapeRegex(q), $options: "i" } }));
  if (status === "draft") filter.published = false;
  else if (status) filter.status = status;

  const col = (await db()).collection("projects");
  const [rows, total] = await Promise.all([
    // Same order as the website.
    col.find(filter, { projection: { title: 1, status: 1, published: 1, updatedAt: 1 } }).sort({ createdAt: 1 }).skip((page - 1) * PAGE).limit(PAGE).toArray(),
    col.countDocuments(filter),
  ]);

  return (
    <div className="grid gap-6">
      <PageHeader title="Projects" intro="The projects shown on the website. Monthly fundraising targets are managed under Monthly Tasks." action={{ href: "/admin/projects/new", label: "New project" }} />
      <Form id="list" action="/admin/projects" scroll={false} className="scroll-mt-24 flex flex-wrap gap-2">
        <label className="sr-only" htmlFor="q">Search</label>
        <input id="q" name="q" defaultValue={q} placeholder="Search title, summary, location" className={`${inputClass} max-w-xs`} />
        <label className="sr-only" htmlFor="status">Status</label>
        <select id="status" name="status" defaultValue={status} className={`${inputClass} w-auto!`}>
          <option value="">All statuses</option><option value="planned">Planned</option><option value="ongoing">Ongoing</option><option value="completed">Completed</option><option value="archived">Archived</option><option value="draft">Unpublished</option>
        </select>
        <button className="rounded-xl bg-navy px-5 py-2 text-sm font-bold text-white shadow-sm transition hover:bg-ink">Apply</button>
      </Form>
      <div className="overflow-x-auto rounded-2xl border border-rule bg-white shadow-sm">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-rule bg-paper/70 text-[11px] font-bold uppercase tracking-wider text-muted">
            <tr><th className="px-4 py-3">Project</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Website</th><th className="px-4 py-3">Updated</th><th className="px-4 py-3">Actions</th></tr>
          </thead>
          <tbody className="divide-y divide-rule">
            {rows.length === 0 && <tr><td colSpan={5} className="px-4 py-10 text-center text-muted">{q || status ? "No projects match these filters." : "No projects yet. Create the first one."}</td></tr>}
            {rows.map((r) => (
              <tr key={String(r._id)} className="transition hover:bg-mint/40">
                <td className="px-4 py-3 font-semibold"><Link href={`/admin/projects/${r._id}`} className="text-green-dark hover:underline">{r.title}</Link></td>
                <td className="px-4 py-3"><Badge value={r.status} /></td>
                <td className="px-4 py-3"><Badge value={r.published ? "published" : "draft"} /></td>
                <td className="px-4 py-3 text-muted">{r.updatedAt?.toLocaleDateString("en-PK")}</td>
                <td className="px-4 py-3">
                  <div className="flex items-start gap-2">
                    <Link href={`/admin/projects/${r._id}`} className="rounded-lg border border-green px-3 py-1.5 text-xs font-bold text-green hover:bg-mint">Edit</Link>
                    <DeleteButton small action={deleteProject.bind(null, String(r._id))} what="project" warning="It leaves the website; its donations and receipts are kept." />
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Pagination page={page} pages={Math.max(1, Math.ceil(total / PAGE))} total={total} href={(n) => `/admin/projects?${new URLSearchParams({ page: String(n), q, status })}`} />
    </div>
  );
}
