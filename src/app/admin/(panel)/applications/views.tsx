import Link from "next/link";
import { notFound } from "next/navigation";
import { ObjectId } from "mongodb";
import { db } from "@/lib/db";
import { chapterScope, requireAdmin } from "@/lib/auth/session";
import { can } from "@/lib/auth/roles";
import { departments } from "@/lib/content";
import { Badge, History, inputClass, listParams, PageHeader, Pagination } from "../ui";
import { DecisionForm, EditForm, ActiveToggle } from "./forms";
import { buildFilter, statusLabels } from "./filters";

type Kind = "member" | "volunteer";
const PAGE = 25;
const meta = {
  member: { title: "Membership", base: "/admin/members", permission: "members.manage" },
  volunteer: { title: "Volunteers", base: "/admin/volunteers", permission: "volunteers.manage" },
} as const;

export async function ApplicationsList({ kind, searchParams }: { kind: Kind; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const m = meta[kind];
  const me = await requireAdmin(m.permission);
  const sp = await searchParams;
  const { page } = listParams(sp);
  const { filter, q, status, department } = buildFilter(kind, sp, chapterScope(me));
  const col = (await db()).collection("applications");
  const [rows, total, pending] = await Promise.all([
    col.find(filter, { projection: { name: 1, city: 1, department: 1, status: 1, active: 1, memberId: 1, createdAt: 1 } }).sort({ createdAt: -1 }).skip((page - 1) * PAGE).limit(PAGE).toArray(),
    col.countDocuments(filter),
    col.countDocuments({ kind, status: "pending", ...chapterScope(me) }),
  ]);
  const params = new URLSearchParams({ q, status, department });
  const qs = (n: number) => `${m.base}?${params}&page=${n}`;

  return (
    <div className="grid gap-6">
      <PageHeader title={m.title} intro={`${pending} application${pending === 1 ? "" : "s"} waiting for review. New applications arrive from the website form at /join/${kind}.`} />
      <form className="flex flex-wrap gap-2">
        <label className="sr-only" htmlFor="q">Search</label>
        <input id="q" name="q" defaultValue={q} placeholder={kind === "member" ? "Name, email, phone, city or ID" : "Name, email, phone or city"} className={`${inputClass} max-w-xs`} />
        <label className="sr-only" htmlFor="status">Status</label>
        <select id="status" name="status" defaultValue={status} className={`${inputClass} w-auto!`}>
          <option value="">All statuses</option>
          {Object.entries(statusLabels).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          <option value="active">Active</option><option value="inactive">Approved but inactive</option>
        </select>
        <label className="sr-only" htmlFor="department">Department</label>
        <select id="department" name="department" defaultValue={department} className={`${inputClass} w-auto!`}>
          <option value="">All departments</option>
          {departments.map((d) => <option key={d}>{d}</option>)}
        </select>
        <button className="rounded-xl bg-navy px-5 py-2 text-sm font-bold text-white shadow-sm transition hover:bg-ink">Apply</button>
        <a href={`${m.base}/export?${params}`} className="ml-auto rounded-lg border border-green px-4 py-2 text-sm font-bold text-green hover:bg-mint">Export CSV</a>
      </form>

      <div className="overflow-x-auto rounded-2xl border border-rule bg-white shadow-sm">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-rule bg-paper/70 text-[11px] font-bold uppercase tracking-wider text-muted">
            <tr><th className="px-4 py-3">Name</th>{kind === "member" && <th className="px-4 py-3">Member ID</th>}<th className="px-4 py-3">City</th><th className="px-4 py-3">Department</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Applied</th></tr>
          </thead>
          <tbody className="divide-y divide-rule">
            {rows.length === 0 && <tr><td colSpan={6} className="px-4 py-10 text-center text-muted">{q || status || department ? "Nothing matches these filters." : "No applications yet."}</td></tr>}
            {rows.map((r) => (
              <tr key={String(r._id)} className="transition hover:bg-mint/40">
                <td className="px-4 py-3 font-semibold"><Link href={`${m.base}/${r._id}`} className="hover:text-green">{r.name}</Link></td>
                {kind === "member" && <td className="px-4 py-3 font-mono text-xs">{r.memberId ?? "—"}</td>}
                <td className="px-4 py-3">{r.city}</td>
                <td className="px-4 py-3">{r.department}</td>
                <td className="px-4 py-3">
                  <Badge value={statusLabels[r.status]?.toLowerCase() ?? r.status} />
                  {r.status === "approved" && <span className="ml-1"><Badge value={r.active ? "active" : "inactive"} /></span>}
                </td>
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

export async function ApplicationDetail({ kind, params }: { kind: Kind; params: Promise<{ id: string }> }) {
  const m = meta[kind];
  const me = await requireAdmin(m.permission);
  const { id } = await params;
  if (!ObjectId.isValid(id)) notFound();
  const d = await db();
  const [a, history, chapters] = await Promise.all([
    d.collection("applications").findOne({ _id: new ObjectId(id), kind, ...chapterScope(me) }),
    d.collection("auditLogs").find({ target: `application:${id}` }).sort({ at: -1 }).limit(30).toArray(),
    d.collection("chapters").find(chapterScope(me, "_id"), { projection: { name: 1 } }).sort({ name: 1 }).limit(500).toArray(),
  ]);
  if (!a) notFound();

  const open = a.status === "pending" || a.status === "under_review";
  const rows: [string, unknown][] = [
    ["Email", a.email], ["Phone", a.phone], ["City", `${a.city}, ${a.province}`], ["Date of birth", a.dateOfBirth?.toLocaleDateString("en-PK")],
    ["Profession", a.profession], ["Education", a.education], ["Department", a.department], ["Preferred chapter", a.chapterPreference],
    ["Skills", a.skills], ["Availability", a.availability], ["Experience", a.experience],
    ["Applied", a.createdAt.toLocaleString("en-PK")], ["Consent given", a.consentAt?.toLocaleString("en-PK")],
    ["Decision", a.reviewedAt && `${statusLabels[a.status]} by ${a.reviewedByEmail} on ${a.reviewedAt.toLocaleString("en-PK")}`],
    ["Reason / notes", a.decisionReason],
  ];

  return (
    <div className="grid gap-6">
      <PageHeader title={a.name} intro={a.memberId ? `Membership ID ${a.memberId}` : statusLabels[a.status]} />
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_22rem]">
        <dl className="grid gap-x-6 gap-y-3 rounded-2xl border border-rule bg-white shadow-sm p-5 text-sm sm:grid-cols-[10rem_1fr]">
          {rows.filter(([, v]) => v).map(([k, v]) => (
            <div key={k} className="contents"><dt className="font-semibold text-muted">{k}</dt><dd className="break-words">{String(v)}</dd></div>
          ))}
        </dl>
        <div className="grid content-start gap-4">
          <section className="rounded-2xl border border-rule bg-white shadow-sm p-5">
            <h2 className="font-bold">Status</h2>
            <p className="mt-2 flex gap-1"><Badge value={statusLabels[a.status].toLowerCase()} />{a.status === "approved" && <Badge value={a.active ? "active" : "inactive"} />}</p>
            {open && <DecisionForm kind={kind} id={id} canApprove={kind === "volunteer" || can(me.role, "chapters.approve")} />}
            {a.status === "approved" && <ActiveToggle kind={kind} id={id} active={Boolean(a.active)} />}
            {kind === "member" && a.status === "approved" && (
              <Link href={`/admin/members/${id}/card`} className="mt-3 block text-sm font-bold text-green hover:underline">Print membership card →</Link>
            )}
          </section>
          <EditForm
            kind={kind}
            id={id}
            chapters={chapters.map((c) => ({ id: String(c._id), name: c.name as string }))}
            values={{ phone: a.phone, email: a.email, city: a.city, department: a.department, chapterId: a.chapterId ? String(a.chapterId) : "", expiresAt: a.expiresAt?.toISOString().slice(0, 10) ?? "" }}
            departments={departments}
          />
        </div>
      </div>
      <History rows={history as never} />
    </div>
  );
}
