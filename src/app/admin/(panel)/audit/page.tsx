import Link from "next/link";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth/session";
import Form from "next/form";

// Every admin page reads the session per request, so navigation waits on the server.
export const instant = false;
export const metadata = { title: "Audit log" };
const PAGE = 50;

export default async function AuditPage({ searchParams }: PageProps<"/admin/audit">) {
  await requireAdmin("audit.view");
  const { page: p, q } = await searchParams;
  const page = Math.max(1, Number(p) || 1);
  const search = typeof q === "string" ? q.trim().slice(0, 100) : "";
  const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const filter = search ? { $or: [{ actorEmail: { $regex: escaped, $options: "i" } }, { action: { $regex: escaped, $options: "i" } }] } : {};

  const col = (await db()).collection("auditLogs");
  const [rows, total] = await Promise.all([col.find(filter).sort({ at: -1 }).skip((page - 1) * PAGE).limit(PAGE).toArray(), col.countDocuments(filter)]);
  const pages = Math.max(1, Math.ceil(total / PAGE));
  const link = (n: number) => `/admin/audit?page=${n}${search ? `&q=${encodeURIComponent(search)}` : ""}`;

  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold">Audit log</h1>
          <p className="mt-1 text-muted">Every sensitive action, newest first. Entries cannot be edited or deleted.</p>
        </div>
        <Form id="list" action="/admin/audit" scroll={false} className="scroll-mt-24 flex gap-2">
          <label className="sr-only" htmlFor="q">Search</label>
          <input id="q" name="q" defaultValue={search} placeholder="Search email or action" className="rounded-lg border border-rule bg-white px-3 py-2 text-sm" />
          <button className="rounded-lg bg-green px-4 py-2 text-sm font-bold text-white">Search</button>
        </Form>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-rule bg-white shadow-sm">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-rule bg-paper/70 text-[11px] font-bold uppercase tracking-wider text-muted">
            <tr><th className="px-4 py-3">When</th><th className="px-4 py-3">Who</th><th className="px-4 py-3">Action</th><th className="px-4 py-3">Target</th></tr>
          </thead>
          <tbody className="divide-y divide-rule">
            {rows.length === 0 && <tr><td colSpan={4} className="px-4 py-8 text-center text-muted">No entries found.</td></tr>}
            {rows.map((r) => (
              <tr key={String(r._id)}>
                <td className="whitespace-nowrap px-4 py-3 tabular-nums">{r.at.toLocaleString("en-PK")}</td>
                <td className="px-4 py-3">{r.actorEmail}</td>
                <td className="px-4 py-3 font-mono text-xs">{r.action}</td>
                <td className="px-4 py-3 text-muted">{r.target ?? "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <nav aria-label="Pagination" className="flex items-center justify-between text-sm">
        <span className="text-muted">Page {page} of {pages} · {total} entries</span>
        <span className="flex gap-2">
          {page > 1 && <Link href={link(page - 1)} className="rounded-lg border border-rule bg-white px-3 py-1.5 font-semibold">Previous</Link>}
          {page < pages && <Link href={link(page + 1)} className="rounded-lg border border-rule bg-white px-3 py-1.5 font-semibold">Next</Link>}
        </span>
      </nav>
    </div>
  );
}
