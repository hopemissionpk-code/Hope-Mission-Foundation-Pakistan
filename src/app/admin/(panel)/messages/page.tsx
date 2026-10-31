import Link from "next/link";
import type { Document, Filter } from "mongodb";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth/session";
import { Badge, escapeRegex, inputClass, last30Group, listParams, PageHeader, Pagination, Panel, StatCards, trendStat } from "../ui";
import { BarList, Donut, num } from "../analytics/charts";
import Form from "next/form";

export const instant = false;
export const metadata = { title: "Contact messages" };
const PAGE = 25;
const statusText: Record<string, string> = { new: "New", in_progress: "In progress", resolved: "Resolved", spam: "Spam" };

export default async function MessagesPage({ searchParams }: PageProps<"/admin/messages">) {
  await requireAdmin("messages.manage");
  const sp = await searchParams;
  const { page, q, status } = listParams(sp);
  const unread = sp.unread === "1";
  const filter: Filter<Document> = status ? { status } : { status: { $ne: "spam" } };
  if (q) filter.$or = ["name", "email", "topic", "message"].map((f) => ({ [f]: { $regex: escapeRegex(q), $options: "i" } }));
  if (unread) filter.read = false;

  const col = (await db()).collection("messages");
  const [rows, total, [st]] = await Promise.all([
    col.find(filter, { projection: { name: 1, topic: 1, status: 1, read: 1, createdAt: 1, message: 1 } }).sort({ createdAt: -1 }).skip((page - 1) * PAGE).limit(PAGE).toArray(),
    col.countDocuments(filter),
    col.aggregate<{ status: { _id: string; n: number; unread: number }[]; topics: { _id: string; n: number; open: number }[]; recent: { last30: number; prev30: number }[] }>([{ $match: { status: { $ne: "spam" } } }, { $facet: {
      status: [{ $group: { _id: "$status", n: { $sum: 1 }, unread: { $sum: { $cond: [{ $eq: ["$read", false] }, 1, 0] } } } }],
      topics: [{ $group: { _id: "$topic", n: { $sum: 1 }, open: { $sum: { $cond: [{ $in: ["$status", ["new", "in_progress"]] }, 1, 0] } } } }, { $sort: { n: -1 } }, { $limit: 8 }],
      recent: [{ $group: { _id: null, ...last30Group() } }],
    } }]).toArray(),
  ]);
  const by = (x: string) => st.status.find((a) => a._id === x)?.n ?? 0;
  const unreadCount = st.status.reduce((a, x) => a + x.unread, 0);
  const openCount = by("new") + by("in_progress"), all = openCount + by("resolved");
  const recent = st.recent[0] ?? { last30: 0, prev30: 0 };
  const qs = (n: number) => `/admin/messages?${new URLSearchParams({ q, status, ...(unread && { unread: "1" }), page: String(n) })}`;

  return (
    <div className="grid gap-6">
      <PageHeader title="Contact messages" intro="Messages from the website contact form. They are private and never shown publicly." />
      <StatCards stats={[
        { label: "Unread", value: num(unreadCount), note: unreadCount ? "Not opened yet" : "All read", icon: "mail", alert: unreadCount > 0, href: "/admin/messages?unread=1" },
        { label: "Open conversations", value: num(openCount), note: `${num(by("new"))} new · ${num(by("in_progress"))} in progress`, icon: "clipboard", href: "/admin/messages?status=new" },
        { label: "Received in last 30 days", value: num(recent.last30), icon: "chart", ...trendStat(recent.last30, recent.prev30) },
        { label: "Resolved", value: all ? `${Math.round((by("resolved") / all) * 100)}%` : "—", note: `${num(by("resolved"))} of ${num(all)} messages`, icon: "shield" },
      ]} />
      <div className="grid gap-4 lg:grid-cols-3">
        <Panel className="lg:col-span-2" title="What people write about"><BarList title="Messages by topic" rows={st.topics.map((x) => ({ label: x._id || "Other", value: x.n, note: x.open ? `${x.open} open` : undefined }))} /></Panel>
        <Panel title="Message status"><Donut title="Messages by status" rows={[
          { label: "New", value: by("new"), color: "#B70509" },
          { label: "In progress", value: by("in_progress"), color: "#C99A2E" },
          { label: "Resolved", value: by("resolved"), color: "#006D36" },
        ]} /></Panel>
      </div>
      <h2 className="-mb-2 text-lg font-bold">All messages</h2>
      <Form id="list" action="/admin/messages" scroll={false} className="scroll-mt-24 flex flex-wrap items-center gap-2">
        <label className="sr-only" htmlFor="q">Search</label>
        <input id="q" name="q" defaultValue={q} placeholder="Search name, email, topic or text" className={`${inputClass} max-w-xs`} />
        <label className="sr-only" htmlFor="status">Status</label>
        <select id="status" name="status" defaultValue={status} className={`${inputClass} w-auto!`}>
          <option value="">All except spam</option>
          {Object.entries(statusText).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
        <label className="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" name="unread" value="1" defaultChecked={unread} className="h-4 w-4 accent-green" /> Unread only</label>
        <button className="rounded-xl bg-navy px-5 py-2 text-sm font-bold text-white shadow-sm transition hover:bg-ink">Apply</button>
      </Form>

      <ul className="divide-y divide-rule overflow-hidden rounded-2xl border border-rule bg-white shadow-sm">
        {rows.length === 0 && <li className="px-4 py-10 text-center text-muted">No messages.</li>}
        {rows.map((r) => (
          <li key={String(r._id)}>
            <Link href={`/admin/messages/${r._id}`} className="grid gap-1 px-4 py-3 hover:bg-paper sm:grid-cols-[14rem_1fr_auto] sm:items-center sm:gap-4">
              <span className={`truncate ${r.read ? "" : "font-extrabold"}`}>{!r.read && <span aria-label="Unread" className="mr-2 inline-block h-2 w-2 rounded-full bg-red" />}{r.name}</span>
              <span className="truncate text-sm text-muted"><span className="font-semibold text-ink">{r.topic}</span> · {r.message}</span>
              <span className="flex items-center gap-3 text-xs text-muted"><Badge value={statusText[r.status]?.toLowerCase() ?? r.status} />{r.createdAt.toLocaleDateString("en-PK")}</span>
            </Link>
          </li>
        ))}
      </ul>
      <Pagination page={page} pages={Math.max(1, Math.ceil(total / PAGE))} total={total} href={qs} />
    </div>
  );
}
