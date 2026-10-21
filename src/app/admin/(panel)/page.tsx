import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth/session";
import { can } from "@/lib/auth/roles";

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
  { label: "Unread contact messages", collection: "messages", filter: { read: false, status: { $ne: "spam" } } },
];

export default async function Dashboard({ searchParams }: PageProps<"/admin">) {
  const admin = await requireAdmin();
  const d = await db();
  const [counts, recent, denied] = await Promise.all([
    Promise.all(cards.map((c) => d.collection(c.collection).countDocuments(c.filter ?? {}))),
    can(admin.role, "audit.view") ? d.collection("auditLogs").find().sort({ at: -1 }).limit(8).toArray() : [],
    searchParams.then((s) => s.denied === "1"),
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
                  <time className="text-muted" dateTime={r.at.toISOString()}>{r.at.toLocaleString("en-PK")}</time>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
    </div>
  );
}
