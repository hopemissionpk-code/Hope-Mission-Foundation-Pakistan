import { db } from "@/lib/db";
import Link from "next/link";
import { chapterScope, requireAdmin } from "@/lib/auth/session";
import { can, type Permission } from "@/lib/auth/roles";
import { Badge } from "./ui";
import { statusLabels } from "./applications/filters";
import LocalTime from "./visitors/LocalTime";

// Every admin page reads the session per request, so navigation waits on the server.
export const instant = false;
export const metadata = { title: "Dashboard" };

// Counts come straight from the collections; each fills in as its module ships.
const cards = [
  { label: "Projects", collection: "projects" },
  { label: "Ongoing projects", collection: "projects", filter: { status: "ongoing" } },
  { label: "Completed projects", collection: "projects", filter: { status: "completed" } },
  { label: "Active city chapters", collection: "chapters", filter: { status: "active" } },
  { label: "Active members", collection: "applications", filter: { kind: "member", status: "approved", active: true } },
  { label: "Pending membership applications", collection: "applications", filter: { kind: "member", status: { $in: ["pending", "under_review"] } } },
  { label: "Active volunteers", collection: "applications", filter: { kind: "volunteer", status: "approved", active: true } },
  { label: "Pending volunteer applications", collection: "applications", filter: { kind: "volunteer", status: { $in: ["pending", "under_review"] } } },
  { label: "Pending chapter requests", collection: "chapterRequests", filter: { status: { $in: ["pending", "under_review"] } } },
  { label: "Donations awaiting confirmation", collection: "donations", filter: { status: "pending" } },
  { label: "Unread contact messages", collection: "messages", filter: { read: false, status: { $ne: "spam" } } },
];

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
  const [counts, recent, denied, submissions] = await Promise.all([
    Promise.all(cards.map((c) => d.collection(c.collection).countDocuments(c.filter ?? {}))),
    can(admin.role, "audit.view") ? d.collection("auditLogs").find().sort({ at: -1 }).limit(8).toArray() : [],
    searchParams.then((s) => s.denied === "1"),
    Promise.all(allowed.map(async (f) => {
      const rows = await d.collection<{ name: string; city?: string; topic?: string; projectTitle?: string; status: string; createdAt: Date }>(f.collection)
        .find({ ...f.filter, ...(f.scoped && chapterScope(admin)) }, { projection: { name: 1, city: 1, topic: 1, projectTitle: 1, status: 1, createdAt: 1 } })
        .sort({ createdAt: -1 }).limit(FEED).toArray();
      return rows.map((r) => ({ ...r, type: f.type, href: `${f.href}/${r._id}` }));
    })).then((lists) => lists.flat().sort((a, b) => +b.createdAt - +a.createdAt).slice(0, FEED)),
  ]);

  return (
    <div className="grid gap-8">
      <div>
        <h1 className="text-2xl font-extrabold">Welcome, {admin.name.split(" ")[0]}</h1>
        <p className="mt-1 text-muted">Overview of Hope Mission Foundation Pakistan.</p>
      </div>
      {denied && <p role="alert" className="rounded-lg bg-red/10 px-4 py-3 text-sm font-semibold text-red">You don’t have permission to open that page.</p>}

      <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {cards.map((c, i) => (
          <li key={c.label} className="rounded-xl border border-rule bg-white p-5">
            <p className="text-sm font-semibold text-muted">{c.label}</p>
            <p className="mt-2 text-3xl font-extrabold tabular-nums">{counts[i].toLocaleString("en-PK")}</p>
          </li>
        ))}
      </ul>

      {allowed.length > 0 && (
        <section className="rounded-xl border border-rule bg-white p-5">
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
        <section className="rounded-xl border border-rule bg-white p-5">
          <h2 className="font-bold">Recent activity</h2>
          {recent.length === 0 ? (
            <p className="mt-3 text-sm text-muted">No activity yet.</p>
          ) : (
            <ul className="mt-3 divide-y divide-rule text-sm">
              {recent.map((r) => (
                <li key={String(r._id)} className="flex flex-wrap justify-between gap-2 py-2.5">
                  <span><span className="font-semibold">{r.actorEmail}</span> · {r.action}{r.target ? ` · ${r.target}` : ""}</span>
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
