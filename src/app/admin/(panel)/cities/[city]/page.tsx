import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth/session";
import { can } from "@/lib/auth/roles";
import { escapeRegex } from "@/lib/filters";
import { taskScope } from "@/lib/admin/tasks";
import { Badge, PageHeader, Panel, StatCards } from "../../ui";
import { num } from "../../analytics/charts";

export const instant = false;
export const metadata = { title: "City" };

type Row = Record<string, unknown> & { _id: unknown };
const LIMIT = 50;

function Table({ head, rows, empty }: { head: string[]; rows: React.ReactNode[][]; empty: string }) {
  return (
    <div className="mt-3 overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead className="border-b border-rule text-[11px] font-bold uppercase tracking-wider text-muted"><tr>{head.map((h) => <th key={h} className="px-3 py-2">{h}</th>)}</tr></thead>
        <tbody className="divide-y divide-rule">
          {rows.length === 0 && <tr><td colSpan={head.length} className="px-3 py-6 text-center text-muted">{empty}</td></tr>}
          {rows.map((cells, i) => <tr key={i}>{cells.map((c, j) => <td key={j} className="px-3 py-2">{c}</td>)}</tr>)}
        </tbody>
      </table>
    </div>
  );
}

// Everything the admin may see for one city: its chapter and leadership, members, volunteers,
// chapter requests, chapter tasks, blood donors and blood requests. Each section follows the role's permissions.
export default async function CityPage({ params }: { params: Promise<{ city: string }> }) {
  const me = await requireAdmin("chapters.manage");
  const city = decodeURIComponent((await params).city).trim().slice(0, 80);
  if (!city) notFound();
  const d = await db();
  const inCity = { city: { $regex: `^\\s*${escapeRegex(city)}\\s*$`, $options: "i" } };
  const chapter = await d.collection("chapters").findOne(inCity);
  // Chapter admins only open their own chapter's city.
  if (me.role === "chapter_manager" && (!chapter || String(chapter._id) !== String(me.chapterId))) notFound();
  const people = chapter ? { $or: [{ chapterId: chapter._id }, inCity] } : inCity;
  const see = { members: can(me.role, "members.manage"), volunteers: can(me.role, "volunteers.manage"), requests: can(me.role, "chapters.approve"), tasks: can(me.role, "tasks.use") };
  const list = (col: string, filter: object, see: boolean, sort: Record<string, 1 | -1> = { createdAt: -1 }) => (see ? d.collection<Row>(col).find(filter).sort(sort).limit(LIMIT).toArray() : Promise.resolve([] as Row[]));

  const [members, volunteers, requests, tasks, donors, bloodNeeds] = await Promise.all([
    list("applications", { kind: "member", ...people }, see.members),
    list("applications", { kind: "volunteer", ...people }, see.volunteers),
    list("chapterRequests", inCity, see.requests),
    list("tasks", { $and: [taskScope(me), chapter ? { chapterId: chapter._id } : { _id: null }] }, see.tasks && !!chapter, { updatedAt: -1 }),
    list("bloodDonors", inCity, see.volunteers),
    list("bloodRequests", inCity, see.volunteers),
  ]);
  if (!chapter && !members.length && !volunteers.length && !requests.length && !donors.length && !bloodNeeds.length) notFound();

  const active = (rows: Row[]) => rows.filter((r) => r.status === "approved" && r.active).length;
  const date = (v: unknown) => (v instanceof Date ? v.toLocaleDateString("en-PK") : "—");
  const tel = (v: unknown) => (v ? <a href={`tel:${v}`} className="text-green hover:underline">{String(v)}</a> : "—");
  const leaders = (chapter?.leadership ?? []) as { position: string; name: string; phone?: string }[];

  return (
    <div className="grid gap-6">
      <Link href={see.requests ? "/admin/chapter-requests" : "/admin/chapters"} className="text-sm font-bold text-green hover:underline">← All cities</Link>
      <PageHeader title={city} intro={chapter ? `${chapter.name} · ${chapter.province}` : "No chapter in this city yet."} action={chapter ? { href: `/admin/chapters/${chapter._id}`, label: "Edit chapter" } : see.requests ? { href: "/admin/chapters/new", label: "New chapter" } : undefined} />
      <StatCards stats={[
        { label: "Active members", value: num(active(members)), note: `${num(members.length)} applications`, icon: "users" },
        { label: "Active volunteers", value: num(active(volunteers)), note: `${num(volunteers.length)} applications`, icon: "heart" },
        { label: "Blood donors", value: num(donors.length), note: `${num(bloodNeeds.filter((r) => r.status === "new").length)} open blood requests`, icon: "droplet" },
        { label: "Chapter tasks", value: num(tasks.length), note: `${num(tasks.filter((t) => t.status !== "done").length)} not done`, icon: "checklist" },
      ]} />

      {chapter && (
        <Panel title="Chapter and leadership" aside={<Badge value={String(chapter.status)} />}>
          <dl className="mt-3 grid gap-x-6 gap-y-2 text-sm sm:grid-cols-3">
            <div><dt className="text-muted">Address</dt><dd>{String(chapter.address ?? "—")}</dd></div>
            <div><dt className="text-muted">Phone</dt><dd>{tel(chapter.phone)}</dd></div>
            <div><dt className="text-muted">Email</dt><dd>{String(chapter.email ?? "—")}</dd></div>
          </dl>
          <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {leaders.length === 0 && <li className="text-sm text-muted">No leadership added yet.</li>}
            {leaders.map((l) => (
              <li key={l.position + l.name} className="rounded-xl bg-paper px-4 py-3">
                <p className="text-xs font-bold uppercase tracking-wider text-green">{l.position}</p>
                <p className="font-semibold">{l.name}</p>
                <p className="text-sm">{tel(l.phone)}</p>
              </li>
            ))}
          </ul>
        </Panel>
      )}

      {see.members && (
        <Panel title={`Members (${members.length})`}>
          <Table head={["Name", "Member ID", "Phone", "Profession", "Status"]} empty="No members in this city."
            rows={members.map((m) => [<Link key="n" href={`/admin/members/${m._id}`} className="font-semibold text-green-dark hover:underline">{String(m.name)}</Link>, String(m.memberId ?? "—"), tel(m.phone), String(m.profession ?? "—"), <Badge key="s" value={m.status === "approved" && !m.active ? "inactive" : String(m.status)} />])} />
        </Panel>
      )}

      {see.volunteers && (
        <Panel title={`Volunteers (${volunteers.length})`}>
          <Table head={["Name", "Department", "Phone", "Availability", "Status"]} empty="No volunteers in this city."
            rows={volunteers.map((v) => [<Link key="n" href={`/admin/volunteers/${v._id}`} className="font-semibold text-green-dark hover:underline">{String(v.name)}</Link>, String(v.department ?? "—"), tel(v.phone), String(v.availability ?? "—"), <Badge key="s" value={v.status === "approved" && !v.active ? "inactive" : String(v.status)} />])} />
        </Panel>
      )}

      {see.tasks && chapter && (
        <Panel title={`Chapter tasks (${tasks.length})`}>
          <Table head={["Task", "Priority", "Due", "Status"]} empty="No tasks for this chapter."
            rows={tasks.map((t) => [<Link key="n" href={`/admin/tasks/${t._id}`} className="font-semibold text-green-dark hover:underline">{String(t.title)}</Link>, String(t.priority), date(t.dueAt), <Badge key="s" value={String(t.status)} />])} />
        </Panel>
      )}

      {see.requests && (
        <Panel title={`Chapter requests (${requests.length})`}>
          <Table head={["Applicant", "Profession", "Team", "Sent", "Status"]} empty="No chapter requests from this city."
            rows={requests.map((r) => [<Link key="n" href={`/admin/chapter-requests/${r._id}`} className="font-semibold text-green-dark hover:underline">{String(r.name)}</Link>, String(r.profession ?? "—"), String(r.teamSize ?? "—"), date(r.createdAt), <Badge key="s" value={String(r.status)} />])} />
        </Panel>
      )}

      {see.volunteers && (
        <div className="grid gap-6 lg:grid-cols-2">
          <Panel title={`Blood donors (${donors.length})`}>
            <Table head={["Name", "Group", "Phone", "Town"]} empty="No blood donors in this city."
              rows={donors.map((b) => [String(b.name), <span key="g" className="font-extrabold text-red">{String(b.bloodGroup)}</span>, tel(b.phone), String(b.town ?? "—")])} />
          </Panel>
          <Panel title={`Blood and camp requests (${bloodNeeds.length})`}>
            <Table head={["Request", "Contact", "Sent", "Status"]} empty="No blood requests from this city."
              rows={bloodNeeds.map((b) => [b.type === "camp" ? `Camp · ${String(b.institution)}` : `${String(b.bloodGroup)} for ${String(b.patientName)}`, tel(b.phone), date(b.createdAt), <Badge key="s" value={b.status === "new" ? "new" : "resolved"} />])} />
          </Panel>
        </div>
      )}
    </div>
  );
}
