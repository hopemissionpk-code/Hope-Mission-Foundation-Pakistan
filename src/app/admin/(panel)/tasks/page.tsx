import Link from "next/link";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth/session";
import { allowedMoves, assignable, taskFilter, taskSort, taskSummary, type Task } from "@/lib/admin/tasks";
import Board from "./Board";
import { Badge, inputClass, listParams, PageHeader, Pagination } from "../ui";
import { priorityLabels, statusLabels, taskStatuses } from "./options";
import Form from "next/form";
import { LivePopup } from "./forms";

export const instant = false;
export const metadata = { title: "Monthly Tasks" };
const PAGE = 25;
const BOARD_PAGE = 100;
// A month is already a narrow range; this only guards against a runaway month.
const CALENDAR_LIMIT = 500;
const views = { board: "Board", list: "List", calendar: "Calendar" } as const;

const pk = { timeZone: "Asia/Karachi" } as const;
const dayKey = (d: Date) => d.toLocaleDateString("en-CA", pk); // YYYY-MM-DD in Pakistan
const showDate = (d: Date) => d.toLocaleDateString("en-PK", { ...pk, day: "numeric", month: "short", year: "numeric" });
// Read at request time (the page renders per request), outside the component.
const overdue = (t: Pick<Task, "dueAt" | "status">) => Boolean(t.dueAt && t.status !== "done" && +t.dueAt < Date.now());
const thisMonth = () => dayKey(new Date()).slice(0, 7);

function Calendar({ month, tasks, qs }: { month: string; tasks: Task[]; qs: (p: Record<string, string>) => string }) {
  const [y, m] = month.split("-").map(Number);
  const first = new Date(Date.UTC(y, m - 1, 1));
  const days = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const lead = (first.getUTCDay() + 6) % 7; // weeks start on Monday
  const shift = (n: number) => new Date(Date.UTC(y, m - 1 + n, 1)).toISOString().slice(0, 7);
  const byDay = Map.groupBy(tasks.filter((t) => t.dueAt), (t) => dayKey(t.dueAt!));
  return (
    <section className="grid gap-3">
      <div className="flex items-center justify-between">
        <Link href={qs({ month: shift(-1) })} className="rounded-lg border border-rule bg-white px-3 py-1.5 text-sm font-semibold">← Previous</Link>
        <h2 className="font-bold">{first.toLocaleDateString("en-PK", { month: "long", year: "numeric", timeZone: "UTC" })}</h2>
        <Link href={qs({ month: shift(1) })} className="rounded-lg border border-rule bg-white px-3 py-1.5 text-sm font-semibold">Next →</Link>
      </div>
      <div className="overflow-x-auto">
        <div className="grid min-w-[44rem] grid-cols-7 gap-px overflow-hidden rounded-xl border border-rule bg-rule text-sm">
          {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => <div key={d} className="bg-paper px-2 py-1.5 text-xs font-bold text-muted">{d}</div>)}
          {Array.from({ length: lead }, (_, i) => <div key={`x${i}`} className="bg-paper" />)}
          {Array.from({ length: days }, (_, i) => {
            const key = `${month}-${String(i + 1).padStart(2, "0")}`;
            return (
              <div key={key} className="min-h-24 bg-white p-1.5">
                <span className="text-xs font-bold text-muted">{i + 1}</span>
                <ul className="mt-1 grid gap-1">
                  {(byDay.get(key) ?? []).map((t) => (
                    <li key={String(t._id)}>
                      <Link href={`/admin/tasks/${t._id}`} className={`block truncate rounded px-1.5 py-0.5 text-xs font-semibold ${t.status === "done" ? "bg-paper text-muted line-through" : overdue(t) ? "bg-red/10 text-red" : "bg-mint text-green"}`}>{t.title}</Link>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export default async function TasksPage({ searchParams }: PageProps<"/admin/tasks">) {
  const me = await requireAdmin("tasks.use");
  const sp = await searchParams;
  const { page, q, status } = listParams(sp);
  const one = (v: unknown) => (typeof v === "string" ? v.slice(0, 40) : "");
  const f = { q, status, priority: one(sp.priority), assignee: one(sp.assignee), sort: one(sp.sort) };
  const view = one(sp.view) in views ? (one(sp.view) as keyof typeof views) : "board";
  const month = /^\d{4}-(0[1-9]|1[0-2])$/.test(one(sp.month)) ? one(sp.month) : thisMonth();

  const size = view === "board" ? BOARD_PAGE : PAGE;
  const d = await db();
  const col = d.collection<Task>("tasks");
  const filter = taskFilter(me, f);
  if (view === "calendar") {
    const [y, m] = month.split("-").map(Number);
    // A few hours either side so tasks due at the edge of the month in Pakistan time are included.
    (filter.$and as object[]).push({ dueAt: { $gte: new Date(Date.UTC(y, m - 1, 0)), $lt: new Date(Date.UTC(y, m, 1)) } });
  }
  const [summary, admins, rows, total] = await Promise.all([
    taskSummary(d, me),
    assignable(d, me),
    view === "calendar"
      ? col.find(filter, { projection: { comments: 0 } }).sort({ dueAt: 1 }).limit(CALENDAR_LIMIT).toArray()
      : col.find(filter, { projection: { comments: 0 } }).sort(taskSort(f.sort)).skip((page - 1) * size).limit(size).toArray(),
    col.countDocuments(filter),
  ]);
  // Names for assignees this admin can't assign to (e.g. central admins on a chapter task) too.
  const ids = [...new Set(rows.flatMap((t) => (t.assigneeId ? [t.assigneeId] : [])))];
  const names = new Map((await d.collection("admins").find({ _id: { $in: ids } }, { projection: { name: 1 } }).toArray()).map((a) => [String(a._id), a.name as string]));
  const qs = (p: Record<string, string>) => `/admin/tasks?${new URLSearchParams({ ...f, view, ...(view === "calendar" && { month }), ...p })}`;

  const cards = [
    { label: "Total", value: summary.total },
    ...taskStatuses.map((s) => ({ label: statusLabels[s], value: summary.counts[s] })),
    { label: "Overdue", value: summary.overdue, alert: summary.overdue > 0 },
    { label: "Due in 7 days", value: summary.dueSoon },
  ];

  return (
    <div className="grid gap-6">
      {typeof sp.live === "string" && sp.live && <LivePopup title={sp.live.slice(0, 140)} />}
      <PageHeader title="Monthly Tasks" intro="Tasks you created or are assigned to. Central admins see every task." action={{ href: "/admin/tasks/new", label: "New task" }} />

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 xl:grid-cols-7">
        {cards.map((c) => (
          <div key={c.label} className="rounded-2xl border border-rule bg-white shadow-sm p-4">
            <p className="text-xs font-bold uppercase tracking-wide text-muted">{c.label}</p>
            <p className={`mt-1 text-2xl font-extrabold tabular-nums ${c.alert ? "text-red" : ""}`}>{c.value}</p>
          </div>
        ))}
      </div>

      {summary.recent.length > 0 && (
        <section className="rounded-2xl border border-rule bg-white shadow-sm p-4">
          <h2 className="text-sm font-bold uppercase tracking-wide text-muted">Recently updated</h2>
          <ul className="mt-2 grid gap-1 text-sm">
            {summary.recent.map((t) => (
              <li key={String(t._id)} className="flex justify-between gap-3">
                <Link href={`/admin/tasks/${t._id}`} className="w-0 min-w-0 flex-1 truncate font-semibold hover:text-green">{t.title}</Link>
                <Badge value={statusLabels[t.status].toLowerCase()} />
              </li>
            ))}
          </ul>
        </section>
      )}

      <Form id="list" action="/admin/tasks" scroll={false} className="scroll-mt-24 flex flex-wrap items-center gap-2">
        <input type="hidden" name="view" value={view} />
        <label className="sr-only" htmlFor="q">Search</label>
        <input id="q" name="q" defaultValue={q} placeholder="Search title, description or category" className={`${inputClass} max-w-xs`} />
        <label className="sr-only" htmlFor="status">Status</label>
        <select id="status" name="status" defaultValue={status} className={`${inputClass} w-auto!`}>
          <option value="">Any status</option>
          {taskStatuses.map((s) => <option key={s} value={s}>{statusLabels[s]}</option>)}
        </select>
        <label className="sr-only" htmlFor="priority">Priority</label>
        <select id="priority" name="priority" defaultValue={f.priority} className={`${inputClass} w-auto!`}>
          <option value="">Any priority</option>
          {Object.entries(priorityLabels).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
        </select>
        <label className="sr-only" htmlFor="assignee">Assignee</label>
        <select id="assignee" name="assignee" defaultValue={f.assignee} className={`${inputClass} w-auto!`}>
          <option value="">Anyone</option>
          <option value="me">Assigned to me</option>
          <option value="none">Unassigned</option>
          {admins.map((a) => <option key={String(a._id)} value={String(a._id)}>{a.name}</option>)}
        </select>
        <label className="sr-only" htmlFor="sort">Sort</label>
        <select id="sort" name="sort" defaultValue={f.sort} className={`${inputClass} w-auto!`}>
          <option value="updated">Recently updated</option>
          <option value="due">Due date</option>
          <option value="created">Newest</option>
          <option value="title">Title</option>
        </select>
        <button className="rounded-xl bg-navy px-5 py-2 text-sm font-bold text-white shadow-sm transition hover:bg-ink">Apply</button>
      </Form>

      <nav aria-label="Task views" className="flex gap-1 rounded-lg border border-rule bg-white p-1 text-sm font-semibold sm:w-fit">
        {Object.entries(views).map(([k, l]) => (
          <Link key={k} href={qs({ view: k, page: "1" })} aria-current={view === k ? "page" : undefined} className={`flex-1 rounded-md px-4 py-1.5 text-center ${view === k ? "bg-green text-white" : "hover:bg-paper"}`}>{l}</Link>
        ))}
      </nav>

      {view === "board" && (
        <>
          <Board
            tasks={rows.map((t) => ({
              id: String(t._id), title: t.title, status: t.status, priority: t.priority, category: t.category,
              due: t.dueAt && showDate(t.dueAt), overdue: overdue(t), moves: allowedMoves(me, t),
              assignee: t.assigneeId ? names.get(String(t.assigneeId)) ?? "Former admin" : "Unassigned",
            }))}
          />
          {total > BOARD_PAGE && <Pagination page={page} pages={Math.max(1, Math.ceil(total / BOARD_PAGE))} total={total} href={(n) => qs({ page: String(n) })} />}
        </>
      )}

      {view === "list" && (
        <>
          <div className="overflow-x-auto rounded-2xl border border-rule bg-white shadow-sm">
            <table className="w-full min-w-[40rem] text-left text-sm">
              <thead className="border-b border-rule bg-paper/70 text-[11px] font-bold uppercase tracking-wider text-muted">
                <tr><th className="px-4 py-3">Task</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Priority</th><th className="px-4 py-3">Assignee</th><th className="px-4 py-3">Due</th></tr>
              </thead>
              <tbody className="divide-y divide-rule">
                {rows.length === 0 && <tr><td colSpan={5} className="px-4 py-10 text-center text-muted">No tasks match.</td></tr>}
                {rows.map((t) => (
                  <tr key={String(t._id)} className="transition hover:bg-mint/40">
                    <td className="px-4 py-3"><Link href={`/admin/tasks/${t._id}`} className="font-semibold hover:text-green">{t.title}</Link>{t.category && <span className="block text-xs text-muted">{t.category}</span>}</td>
                    <td className="px-4 py-3"><Badge value={statusLabels[t.status].toLowerCase()} /></td>
                    <td className="px-4 py-3"><Badge value={priorityLabels[t.priority].toLowerCase()} /></td>
                    <td className="px-4 py-3">{t.assigneeId ? names.get(String(t.assigneeId)) ?? "Former admin" : <span className="text-muted">Unassigned</span>}</td>
                    <td className={`whitespace-nowrap px-4 py-3 ${overdue(t) ? "font-bold text-red" : ""}`}>{t.dueAt ? showDate(t.dueAt) : "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination page={page} pages={Math.max(1, Math.ceil(total / PAGE))} total={total} href={(n) => qs({ page: String(n) })} />
        </>
      )}

      {view === "calendar" && (
        <>
          <Calendar month={month} tasks={rows} qs={qs} />
          {total > CALENDAR_LIMIT && <p className="text-sm text-muted">Showing the first {CALENDAR_LIMIT} of {total} tasks due this month. Narrow the filters to see the rest.</p>}
        </>
      )}

      {summary.total === 0 && <p className="rounded-xl border border-dashed border-rule bg-white p-8 text-center text-muted">No tasks yet. <Link href="/admin/tasks/new" className="font-semibold text-green hover:underline">Create the first one</Link>.</p>}
    </div>
  );
}
