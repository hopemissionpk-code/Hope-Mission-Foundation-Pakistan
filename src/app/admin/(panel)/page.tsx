import { db } from "@/lib/db";
import Link from "next/link";
import { chapterScope, requireAdmin } from "@/lib/auth/session";
import { can, type Permission } from "@/lib/auth/roles";
import { Badge } from "./ui";
import { statusLabels } from "./applications/filters";
import LocalTime from "./visitors/LocalTime";
import { Suspense } from "react";
import Icon from "@/components/Icon";
import TrafficCard, { loadTraffic, TrafficSkeleton } from "./analytics/TrafficCard";
import { donationStatus, projectStatuses, submissionAnalytics, trafficRangeKey } from "@/lib/admin/analytics";
import { Donut, pkr, statusColor } from "./analytics/charts";
import SubmissionsChart from "./analytics/SubmissionsChart";

// Every admin page reads the session per request, so navigation waits on the server.
export const instant = false;
export const metadata = { title: "Dashboard" };

// Counts come straight from the collections; each fills in as its module ships.
// Each card links to its list; "alert" cards turn red when something is waiting.
const cards = [
  { label: "Projects", collection: "projects", icon: "package", href: "/admin/projects" },
  { label: "Ongoing projects", collection: "projects", filter: { status: "ongoing" }, icon: "sprout", href: "/admin/projects" },
  { label: "Completed projects", collection: "projects", filter: { status: "completed" }, icon: "heart", href: "/admin/projects" },
  { label: "Active city chapters", collection: "chapters", filter: { status: "active" }, icon: "pin", href: "/admin/chapters" },
  { label: "Active members", collection: "applications", filter: { kind: "member", status: "approved", active: true }, icon: "users", href: "/admin/members" },
  { label: "Active volunteers", collection: "applications", filter: { kind: "volunteer", status: "approved", active: true }, icon: "users", href: "/admin/volunteers" },
  { label: "Pending membership applications", collection: "applications", filter: { kind: "member", status: { $in: ["pending", "under_review"] } }, icon: "book", href: "/admin/members", alert: true },
  { label: "Pending volunteer applications", collection: "applications", filter: { kind: "volunteer", status: { $in: ["pending", "under_review"] } }, icon: "megaphone", href: "/admin/volunteers", alert: true },
  { label: "Pending chapter requests", collection: "chapterRequests", filter: { status: { $in: ["pending", "under_review"] } }, icon: "flag", href: "/admin/chapter-requests", alert: true },
  { label: "Donations awaiting confirmation", collection: "donations", filter: { status: "pending" }, icon: "heart", href: "/admin/donations", alert: true },
  { label: "Unread contact messages", collection: "messages", filter: { read: false, status: { $ne: "spam" } }, icon: "mail", href: "/admin/messages", alert: true },
];
const projectStatus: Record<string, string> = { planned: "Planned", ongoing: "Ongoing", completed: "Completed", archived: "Archived" };

// Every public form, newest first; each admin sees only the kinds their role manages.
const feeds: { type: string; permission: Permission; collection: string; filter?: object; href: string; scoped?: boolean }[] = [
  { type: "Membership", permission: "members.manage", collection: "applications", filter: { kind: "member" }, href: "/admin/members", scoped: true },
  { type: "Volunteer", permission: "volunteers.manage", collection: "applications", filter: { kind: "volunteer" }, href: "/admin/volunteers", scoped: true },
  { type: "Chapter request", permission: "chapters.approve", collection: "chapterRequests", href: "/admin/chapter-requests" },
  { type: "Donation", permission: "donations.view", collection: "donations", href: "/admin/donations" },
  { type: "Contact message", permission: "messages.manage", collection: "messages", href: "/admin/messages" },
];
const FEED = 12;
const statusText: Record<string, string> = { ...statusLabels, verified: "Verified", new: "New", in_progress: "In progress", resolved: "Resolved", spam: "Spam" };

export default async function Dashboard({ searchParams }: PageProps<"/admin">) {
  const admin = await requireAdmin();
  const d = await db();
  const allowed = feeds.filter((f) => can(admin.role, f.permission));
  const traffic = trafficRangeKey((await searchParams).traffic);
  loadTraffic(traffic).catch(() => {}); // start now; TrafficCard shows any error
  const [counts, recent, denied, submissions, formSeries, donations, projects] = await Promise.all([
    Promise.all(cards.map((c) => d.collection(c.collection).countDocuments(c.filter ?? {}))),
    can(admin.role, "audit.view") ? d.collection("auditLogs").find().sort({ at: -1 }).limit(8).toArray() : [],
    searchParams.then((s) => s.denied === "1"),
    Promise.all(allowed.map(async (f) => {
      const rows = await d.collection<{ name: string; city?: string; topic?: string; projectTitle?: string; status: string; createdAt: Date }>(f.collection)
        .find({ ...f.filter, ...(f.scoped && chapterScope(admin)) }, { projection: { name: 1, city: 1, topic: 1, projectTitle: 1, status: 1, createdAt: 1 } })
        .sort({ createdAt: -1 }).limit(FEED).toArray();
      return rows.map((r) => ({ ...r, type: f.type, href: `${f.href}/${r._id}` }));
    })).then((lists) => lists.flat().sort((a, b) => +b.createdAt - +a.createdAt).slice(0, FEED)),
    // The same calculations as /admin/analytics, for the last 30 days, limited to what this page shows;
    // each returns only what this role may see. Projects are shown only in place of donations.
    submissionAnalytics(d, admin, "30d"),
    donationStatus(d, admin, "30d"),
    can(admin.role, "donations.view") ? null : projectStatuses(d, admin),
  ]);

  return (
    <div className="grid gap-8">
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-green-dark via-green to-[#0a8a47] px-6 py-7 text-white shadow-lg shadow-green/20 md:px-8">
        <span aria-hidden className="absolute -right-10 -top-16 h-56 w-56 rounded-full bg-lime/20 blur-2xl" />
        <span aria-hidden className="absolute -bottom-20 right-32 h-48 w-48 rounded-full bg-white/10 blur-2xl" />
        <p className="relative text-xs font-bold uppercase tracking-widest text-lime">Admin dashboard</p>
        <h1 className="relative mt-1 text-2xl font-extrabold tracking-tight md:text-3xl">Welcome, {admin.name.split(" ")[0]}</h1>
        <p className="relative mt-1 text-white/80">Overview of Hope Mission Foundation Pakistan.</p>
      </div>
      {denied && <p role="alert" className="rounded-lg bg-red/10 px-4 py-3 text-sm font-semibold text-red">You don’t have permission to open that page.</p>}

      <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((c, i) => {
          const waiting = c.alert && counts[i] > 0;
          return (
            <li key={c.label}>
              <Link href={c.href} className={`group relative flex h-full items-start justify-between gap-3 overflow-hidden rounded-2xl border bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md ${waiting ? "border-red/30" : "border-rule"}`}>
                <span>
                  <span className="block text-sm font-semibold text-muted">{c.label}</span>
                  <span className={`mt-2 block text-3xl font-extrabold tabular-nums ${waiting ? "text-red" : "text-ink"}`}>{counts[i].toLocaleString("en-PK")}</span>
                  {waiting && <span className="mt-1 block text-xs font-bold text-red">Needs review →</span>}
                </span>
                <span aria-hidden className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl transition group-hover:scale-110 ${waiting ? "bg-red/10 text-red" : "bg-mint text-green"}`}>
                  <Icon name={c.icon} className="h-5 w-5" />
                </span>
                <span aria-hidden className={`absolute inset-x-0 bottom-0 h-1 ${waiting ? "bg-red" : "bg-gradient-to-r from-green to-lime"} opacity-0 transition group-hover:opacity-100`} />
              </Link>
            </li>
          );
        })}
      </ul>

      <section aria-labelledby="h-charts" className="grid gap-4">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <h2 id="h-charts" className="text-lg font-extrabold">Last 30 days</h2>
          <Link href="/admin/analytics" className="text-sm font-bold text-green hover:underline">Full analytics →</Link>
        </div>
        <div className="grid gap-4 lg:grid-cols-3">
          <Suspense fallback={<TrafficSkeleton />}>
            <TrafficCard range={traffic} href={(r) => `/admin?traffic=${r}`} className="lg:col-span-2" />
          </Suspense>
          {donations ? (
            <div className="grid min-w-0 content-start gap-3 rounded-2xl border border-rule bg-white p-5 shadow-sm">
              <div>
                <h3 className="font-bold">Donations</h3>
                <p className="text-xs text-muted">Only verified money counts as received</p>
              </div>
              <p className="text-3xl font-extrabold tabular-nums text-green">{pkr(donations.verified.amount)}<span className="ml-2 text-xs font-semibold text-muted">verified</span></p>
              <Donut title="Donations by status, last 30 days" format={pkr} rows={(["verified", "pending", "rejected"] as const).map((s) => ({ label: s === "pending" ? "Awaiting" : s[0].toUpperCase() + s.slice(1), value: donations[s].amount, color: statusColor[s] }))} />
            </div>
          ) : projects && (
            <div className="grid min-w-0 content-start gap-3 rounded-2xl border border-rule bg-white p-5 shadow-sm">
              <h3 className="font-bold">Projects by status</h3>
              <Donut title="Projects by status" rows={Object.entries(projectStatus).map(([k, label]) => ({ label, value: projects[k] ?? 0 }))} />
            </div>
          )}
          {formSeries.length > 0 && (
            <div className="grid min-w-0 content-start gap-3 rounded-2xl border border-rule bg-white p-5 shadow-sm lg:col-span-3">
              <div>
                <h3 className="font-bold">Form submissions</h3>
                <p className="text-xs text-muted">What people sent from the website, per week</p>
              </div>
              <SubmissionsChart title="Form submissions, last 30 days" subs={formSeries} bucket="week" />
            </div>
          )}
        </div>
      </section>

      {allowed.length > 0 && (
        <section className="rounded-2xl border border-rule bg-white shadow-sm p-5">
          <h2 className="font-bold">Latest form submissions</h2>
          <p className="mt-1 text-sm text-muted">Everything people send from the website, newest first. Click one to review it.</p>
          {submissions.length === 0 ? (
            <p className="mt-3 text-sm text-muted">No submissions yet.</p>
          ) : (
            <ul className="mt-3 divide-y divide-rule text-sm">
              {submissions.map((r) => (
                <li key={String(r._id)}>
                  <Link href={r.href} className="-mx-2 flex flex-wrap items-center justify-between gap-2 rounded-lg px-2 py-2.5 hover:bg-paper">
                    <span className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full bg-mint px-2.5 py-0.5 text-xs font-bold text-green">{r.type}</span>
                      <span className="font-semibold">{r.name}</span>
                      <span className="text-muted">{r.city ?? r.topic ?? r.projectTitle}</span>
                      <Badge value={(statusText[r.status] ?? r.status).toLowerCase()} />
                    </span>
                    <span className="text-muted"><LocalTime iso={r.createdAt.toISOString()} /></span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      {can(admin.role, "audit.view") && (
        <section className="rounded-2xl border border-rule bg-white shadow-sm p-5">
          <h2 className="font-bold">Recent activity</h2>
          {recent.length === 0 ? (
            <p className="mt-3 text-sm text-muted">No activity yet.</p>
          ) : (
            <ul className="mt-3 divide-y divide-rule text-sm">
              {recent.map((r) => (
                <li key={String(r._id)} className="flex flex-wrap justify-between gap-2 py-2.5">
                  <span className="[overflow-wrap:anywhere]"><span className="font-semibold">{r.actorEmail}</span> · {r.action}{r.target ? ` · ${r.target}` : ""}</span>
                  <span className="text-muted"><LocalTime iso={r.at.toISOString()} /></span>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
    </div>
  );
}
