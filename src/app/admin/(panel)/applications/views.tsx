import Link from "next/link";
import { notFound } from "next/navigation";
import { ObjectId } from "mongodb";
import { db } from "@/lib/db";
import { chapterScope, requireAdmin } from "@/lib/auth/session";
import { can } from "@/lib/auth/roles";
import { departments } from "@/lib/content";
import { Badge, History, inputClass, last30Group, listParams, PageHeader, Pagination, Panel, StatCards, trendStat, type Stat } from "../ui";
import DeleteButton from "../DeleteButton";
import { deleteRecord } from "./actions";
import { DecisionForm, EditForm, ActiveToggle, QuickApprove } from "./forms";
import { BarList, Donut, num } from "../analytics/charts";
import { buildFilter, statusLabels } from "./filters";
import Form from "next/form";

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
  const [rows, total, pending, stats] = await Promise.all([
    col.find(filter, { projection: { name: 1, city: 1, department: 1, status: 1, active: 1, memberId: 1, createdAt: 1 } }).sort({ createdAt: -1 }).skip((page - 1) * PAGE).limit(PAGE).toArray(),
    col.countDocuments(filter),
    col.countDocuments({ kind, status: "pending", ...chapterScope(me) }),
    teamStats(col, { kind, ...chapterScope(me) }),
  ]);
  const params = new URLSearchParams({ q, status, department });
  const qs = (n: number) => `${m.base}?${params}&page=${n}`;

  return (
    <div className="grid gap-6">
      <PageHeader title={m.title} intro={`${pending} application${pending === 1 ? "" : "s"} waiting for review. New applications arrive from the website form at /join/${kind}.`} action={{ href: `/join/${kind}`, label: `Add ${kind}` }} />
      {pending > 0 && status !== "waiting" && (
        <Link href={`${m.base}?status=waiting`} className="flex items-center justify-between gap-3 rounded-2xl border border-amber-300 bg-amber-50 px-5 py-3 text-sm font-bold text-amber-900 shadow-sm hover:bg-amber-100">
          <span>⏳ {pending} application{pending === 1 ? "" : "s"} waiting for your approval</span><span>Show them →</span>
        </Link>
      )}
      <TeamInsights kind={kind} base={m.base} stats={stats} />
      <h2 id="list" className="-mb-2 scroll-mt-24 text-lg font-bold">All applications</h2>
      <Form action={m.base} scroll={false} className="flex flex-wrap gap-2">
        <label className="sr-only" htmlFor="q">Search</label>
        <input id="q" name="q" defaultValue={q} placeholder={kind === "member" ? "Name, email, phone, city or ID" : "Name, email, phone or city"} className={`${inputClass} max-w-xs`} />
        <label className="sr-only" htmlFor="status">Status</label>
        <select id="status" name="status" defaultValue={status} className={`${inputClass} w-auto!`}>
          <option value="">All statuses</option>
          <option value="waiting">Waiting for approval</option>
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
      </Form>

      <div className="overflow-x-auto rounded-2xl border border-rule bg-white shadow-sm">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-rule bg-paper/70 text-[11px] font-bold uppercase tracking-wider text-muted">
            <tr><th className="px-4 py-3">Name</th>{kind === "member" && <th className="px-4 py-3">Member ID</th>}<th className="px-4 py-3">City</th><th className="px-4 py-3">Department</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Applied</th></tr>
          </thead>
          <tbody className="divide-y divide-rule">
            {rows.length === 0 && <tr><td colSpan={6} className="px-4 py-10 text-center text-muted">{q || status || department ? "Nothing matches these filters." : "No applications yet."}</td></tr>}
            {rows.map((r) => (
              <tr key={String(r._id)} className={`relative cursor-pointer transition hover:bg-mint/40 ${r.status === "pending" || r.status === "under_review" ? "bg-amber-50 shadow-[inset_4px_0_0_var(--color-amber-400)]" : ""}`}>
                <td className="px-4 py-3 font-semibold"><Link href={`${m.base}/${r._id}`} className="text-green-dark after:absolute after:inset-0 after:content-[''] hover:underline">{r.name}</Link></td>
                {kind === "member" && <td className="px-4 py-3 font-mono text-xs">{r.memberId ?? "—"}</td>}
                <td className="px-4 py-3">{r.city}</td>
                <td className="px-4 py-3">{r.department}</td>
                <td className="px-4 py-3">
                  <Badge value={statusLabels[r.status]?.toLowerCase() ?? r.status} />
                  {r.status === "approved" && <span className="ml-1"><Badge value={r.active ? "active" : "inactive"} /></span>}
                  {(r.status === "pending" || r.status === "under_review") && <QuickApprove kind={kind} id={String(r._id)} href={`${m.base}/${r._id}`} canApprove={kind === "volunteer" || can(me.role, "chapters.approve")} />}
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
            values={{ name: a.name, phone: a.phone, email: a.email, city: a.city, department: a.department, chapterId: a.chapterId ? String(a.chapterId) : "", expiresAt: a.expiresAt?.toISOString().slice(0, 10) ?? "" }}
            departments={departments}
          />
          {(kind === "volunteer" || can(me.role, "chapters.approve")) && <DeleteButton action={deleteRecord.bind(null, kind, id)} what={kind === "member" ? "member record" : "volunteer record"} />}
        </div>
      </div>
      <History rows={history as never} />
    </div>
  );
}

type Count = { _id: string | null; total: number; active: number; waiting: number };

// One pass over this team's applications (already limited to the admin's chapter) for the summary above the list.
async function teamStats(col: ReturnType<Awaited<ReturnType<typeof db>>["collection"]>, match: Record<string, unknown>) {
  const sum = (cond: unknown) => ({ $sum: { $cond: [cond, 1, 0] } });
  const counts = { total: { $sum: 1 }, active: sum({ $and: [{ $eq: ["$status", "approved"] }, { $eq: ["$active", true] }] }), waiting: sum({ $in: ["$status", ["pending", "under_review"]] }) };
  const [r] = await col.aggregate<{ status: { _id: string; n: number }[]; departments: Count[]; cities: Count[]; recent: { last30: number; prev30: number }[] }>([
    { $match: match },
    { $facet: {
      status: [{ $group: { _id: "$status", n: { $sum: 1 } } }],
      departments: [{ $group: { _id: "$department", ...counts } }],
      cities: [{ $group: { _id: "$city", ...counts } }, { $sort: { total: -1 } }, { $limit: 6 }],
      recent: [{ $group: { _id: null, ...last30Group() } }],
    } },
  ]).toArray();
  const status = Object.fromEntries(r.status.map((s) => [s._id, s.n])) as Record<string, number>;
  return { status, departments: r.departments, cities: r.cities, recent: r.recent[0] ?? { last30: 0, prev30: 0 } };
}

function TeamInsights({ kind, base, stats }: { kind: Kind; base: string; stats: Awaited<ReturnType<typeof teamStats>> }) {
  const s = stats.status;
  const total = Object.values(s).reduce((a, b) => a + b, 0);
  const active = stats.departments.reduce((a, d) => a + d.active, 0);
  const waiting = (s.pending ?? 0) + (s.under_review ?? 0);
  const decided = (s.approved ?? 0) + (s.rejected ?? 0);
  const { last30, prev30 } = stats.recent;
  const people = kind === "member" ? "members" : "volunteers";
  const byDept = new Map(stats.departments.map((d) => [d._id ?? "", d]));
  // Every department is listed, so empty teams stand out as gaps to recruit for.
  const deptRows = [...new Set([...departments, ...byDept.keys()])].filter(Boolean)
    .map((name) => ({ name, ...(byDept.get(name) ?? { total: 0, active: 0, waiting: 0 }) }))
    .sort((a, b) => b.active - a.active || b.total - a.total);
  const empty = deptRows.filter((d) => d.active === 0).length;
  const kpis: Stat[] = [
    { label: `Active ${people}`, value: num(active), note: `of ${num(total)} applications`, icon: "users" },
    { label: "Waiting for review", value: num(waiting), note: waiting ? "Needs a decision" : "All caught up", icon: "clipboard", alert: waiting > 0, href: `${base}?status=pending` },
    { label: "New in last 30 days", value: num(last30), icon: "chart", ...trendStat(last30, prev30) },
    { label: "Approval rate", value: decided ? `${Math.round(((s.approved ?? 0) / decided) * 100)}%` : "—", note: `${num(s.approved ?? 0)} approved · ${num(s.rejected ?? 0)} rejected`, icon: "shield" },
  ];

  return (
    <section aria-label="Team overview" className="grid gap-4">
      <StatCards stats={kpis} />

      <div className="grid gap-4 lg:grid-cols-3">
        <Panel className="lg:col-span-2" title="Team strength by department" aside={empty > 0 && <p className="text-xs font-semibold text-red">{empty} department{empty === 1 ? " has" : "s have"} no active {people} yet</p>}>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="text-[11px] font-bold uppercase tracking-wider text-muted">
                <tr><th className="py-2 pr-3">Department</th><th className="px-3 py-2 text-right">Active</th><th className="px-3 py-2 text-right">Waiting</th><th className="py-2 pl-3 text-right">All applications</th></tr>
              </thead>
              <tbody className="divide-y divide-rule">
                {deptRows.map((d) => (
                  <tr key={d.name} className="relative transition hover:bg-mint/40">
                    <td className="py-2 pr-3 font-semibold"><Link href={`${base}?department=${encodeURIComponent(d.name)}`} className="after:absolute after:inset-0 after:content-[''] hover:text-green hover:underline">{d.name}</Link></td>
                    <td className={`px-3 py-2 text-right font-bold tabular-nums ${d.active ? "text-green" : "text-muted"}`}>{num(d.active)}</td>
                    <td className={`px-3 py-2 text-right tabular-nums ${d.waiting ? "font-bold text-red" : "text-muted"}`}>{d.waiting ? <Link href={`${base}?status=waiting&department=${encodeURIComponent(d.name)}`} scroll={false} className="relative z-10 underline-offset-2 hover:underline">{num(d.waiting)}</Link> : num(d.waiting)}</td>
                    <td className="py-2 pl-3 text-right tabular-nums text-muted">{num(d.total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
        <div className="grid gap-4">
          <Panel title="Application status">
            <Donut title="Applications by status" rows={[
              { label: "Approved", value: s.approved ?? 0, color: "#006D36" },
              { label: "Waiting", value: waiting, color: "#C99A2E" },
              { label: "Rejected", value: s.rejected ?? 0, color: "#B70509" },
            ]} />
          </Panel>
          <Panel title="Top cities">
            <BarList title="Applications by city" rows={stats.cities.map((c) => ({ label: c._id || "Unknown", value: c.total, note: `${c.active} active` }))} />
          </Panel>
        </div>
      </div>
    </section>
  );
}
