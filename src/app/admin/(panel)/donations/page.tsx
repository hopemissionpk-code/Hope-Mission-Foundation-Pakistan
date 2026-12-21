import Link from "next/link";
import type { Document, Filter } from "mongodb";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth/session";
import { Badge, daysAgo, escapeRegex, inputClass, last30Group, listParams, PageHeader, Pagination, Panel, StatCards, trendStat } from "../ui";
import { BarList, Donut, num, pkr, shortLabel } from "../analytics/charts";
import Form from "next/form";

export const instant = false;
export const metadata = { title: "Donations" };
const PAGE = 25;
const donationStatus: Record<string, string> = { pending: "Awaiting confirmation", verified: "Verified", rejected: "Rejected" };

export default async function DonationsPage({ searchParams }: PageProps<"/admin/donations">) {
  await requireAdmin("donations.view");
  const sp = await searchParams;
  const { page, q, status } = listParams(sp);
  const project = typeof sp.project === "string" ? sp.project : "";
  const filter: Filter<Document> = {};
  if (status) filter.status = status;
  if (project) filter.projectSlug = project;
  if (q) filter.$or = ["name", "whatsapp", "receiptNo", "reference"].map((f) => ({ [f]: { $regex: escapeRegex(q), $options: "i" } }));

  const col = (await db()).collection("donations");
  const [rows, total, sums, [st], causes] = await Promise.all([
    col.find(filter, { projection: { receiptNo: 1, name: 1, projectTitle: 1, amount: 1, method: 1, status: 1, createdAt: 1 } }).sort({ createdAt: -1 }).skip((page - 1) * PAGE).limit(PAGE).toArray(),
    col.countDocuments(filter),
    // Totals for the current filter, split by status.
    col.aggregate<{ _id: string; amount: number; count: number }>([{ $match: filter }, { $group: { _id: "$status", amount: { $sum: "$amount" }, count: { $sum: 1 } } }]).toArray(),
    // Overview of confirmed money across all donations, whatever the filter below.
    col.aggregate<{ all: { _id: string; amount: number; count: number }[]; projects: { _id: string; amount: number; count: number }[]; methods: { _id: string; amount: number }[]; months: { _id: string; amount: number }[]; donors: { n: number }[]; recent: { last30: number; prev30: number }[] }>([{ $facet: {
      all: [{ $group: { _id: "$status", amount: { $sum: "$amount" }, count: { $sum: 1 } } }],
      projects: [{ $match: { status: "verified" } }, { $group: { _id: "$projectTitle", amount: { $sum: "$amount" }, count: { $sum: 1 } } }, { $sort: { amount: -1 } }],
      methods: [{ $match: { status: "verified" } }, { $group: { _id: "$method", amount: { $sum: "$amount" } } }, { $sort: { amount: -1 } }],
      months: [{ $match: { status: "verified", createdAt: { $gte: daysAgo(183) } } }, { $group: { _id: { $dateToString: { format: "%Y-%m", date: "$createdAt", timezone: "Asia/Karachi" } }, amount: { $sum: "$amount" } } }, { $sort: { _id: 1 } }],
      // Donors are counted by WhatsApp number, the one contact every donation has.
      donors: [{ $match: { status: "verified" } }, { $group: { _id: "$whatsapp" } }, { $count: "n" }],
      recent: [{ $match: { status: "verified" } }, { $group: { _id: null, ...last30Group("$createdAt", "$amount") } }],
    } }]).toArray(),
    // Every project that has received a donation, including ones deleted since.
    col.aggregate<{ _id: string; title: string }>([{ $sort: { createdAt: 1 } }, { $group: { _id: "$projectSlug", title: { $last: "$projectTitle" } } }, { $sort: { title: 1 } }]).toArray(),
  ]);
  const all = (x: string) => st.all.find((a) => a._id === x) ?? { amount: 0, count: 0 };
  const raised = all("verified"), awaiting = all("pending");
  const donors = st.donors[0]?.n ?? 0;
  const recent = st.recent[0] ?? { last30: 0, prev30: 0 };
  const sum = (s: string) => sums.find((x) => x._id === s) ?? { amount: 0, count: 0 };
  const qs = (n: number) => `/admin/donations?${new URLSearchParams({ q, status, project, page: String(n) })}`;

  return (
    <div className="grid gap-6">
      <PageHeader title="Donations" intro="Donations recorded from the website. Confirm each one once the payment reaches the account." action={{ href: "/donate#donate-form", label: "Record donation" }} />
      <StatCards stats={[
        { label: "Total raised", value: pkr(raised.amount), note: `${num(raised.count)} confirmed donations`, icon: "heart" },
        { label: "Awaiting confirmation", value: pkr(awaiting.amount), note: awaiting.count ? `${num(awaiting.count)} to check against the account` : "All caught up", icon: "clipboard", alert: awaiting.count > 0, href: "/admin/donations?status=pending" },
        { label: "Raised in last 30 days", value: pkr(recent.last30), icon: "chart", ...trendStat(recent.last30, recent.prev30, pkr) },
        { label: "Donors", value: num(donors), note: donors ? `Average gift ${pkr(raised.amount / Math.max(1, raised.count))}` : undefined, icon: "users" },
      ]} />
      <div className="grid gap-4 lg:grid-cols-3">
        <Panel title="Raised by project"><BarList title="Confirmed money by project" format={pkr} rows={st.projects.map((x) => ({ label: x._id || "General", value: x.amount, note: `${x.count} gifts` }))} /></Panel>
        <Panel title="Last 6 months"><BarList title="Confirmed money by month" format={pkr} rows={st.months.map((x) => ({ label: shortLabel(x._id), value: x.amount, color: "#006D36" }))} /></Panel>
        <Panel title="Payment methods"><Donut title="Confirmed money by payment method" format={pkr} rows={st.methods.map((x) => ({ label: x._id || "Other", value: x.amount }))} /></Panel>
      </div>
      <h2 className="-mb-2 text-lg font-bold">All donations</h2>
      <ul className="grid gap-4 sm:grid-cols-3">
        {(["verified", "pending", "rejected"] as const).map((s) => (
          <li key={s} className="rounded-2xl border border-rule bg-white shadow-sm p-5">
            <p className="text-sm font-semibold text-muted">{donationStatus[s]} · {sum(s).count}</p>
            <p className="mt-2 text-2xl font-extrabold tabular-nums">PKR {sum(s).amount.toLocaleString("en-PK")}</p>
          </li>
        ))}
      </ul>
      <Form id="list" action="/admin/donations" scroll={false} className="scroll-mt-24 flex flex-wrap items-center gap-2">
        <label className="sr-only" htmlFor="q">Search</label>
        <input id="q" name="q" defaultValue={q} placeholder="Search name, WhatsApp, receipt or transaction ID" className={`${inputClass} max-w-xs`} />
        <label className="sr-only" htmlFor="status">Status</label>
        <select id="status" name="status" defaultValue={status} className={`${inputClass} w-auto!`}>
          <option value="">All statuses</option>
          {Object.entries(donationStatus).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
        <label className="sr-only" htmlFor="project">Project</label>
        <select id="project" name="project" defaultValue={project} className={`${inputClass} w-auto!`}>
          <option value="">All projects</option>
          {causes.map((c) => <option key={c._id} value={c._id}>{c.title}</option>)}
        </select>
        <button className="rounded-xl bg-navy px-5 py-2 text-sm font-bold text-white shadow-sm transition hover:bg-ink">Apply</button>
      </Form>

      <ul className="divide-y divide-rule overflow-hidden rounded-2xl border border-rule bg-white shadow-sm">
        {rows.length === 0 && <li className="px-4 py-10 text-center text-muted">No donations.</li>}
        {rows.map((r) => (
          <li key={String(r._id)}>
            <Link href={`/admin/donations/${r._id}`} className="grid gap-1 px-4 py-3 hover:bg-paper sm:grid-cols-[8rem_12rem_1fr_auto] sm:items-center sm:gap-4">
              <span className="font-mono text-sm text-muted">{r.receiptNo}</span>
              <span className="truncate font-semibold">{r.name}</span>
              <span className="truncate text-sm text-muted"><span className="font-bold tabular-nums text-ink">PKR {r.amount.toLocaleString("en-PK")}</span> · {r.projectTitle} · {r.method}</span>
              <span className="flex items-center gap-3 text-xs text-muted"><Badge value={r.status} />{r.createdAt.toLocaleDateString("en-PK")}</span>
            </Link>
          </li>
        ))}
      </ul>
      <Pagination page={page} pages={Math.max(1, Math.ceil(total / PAGE))} total={total} href={qs} />
    </div>
  );
}
