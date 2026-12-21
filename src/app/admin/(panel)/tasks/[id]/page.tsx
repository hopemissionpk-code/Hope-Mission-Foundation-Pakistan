import { notFound } from "next/navigation";
import type { ObjectId } from "mongodb";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth/session";
import { assignable, canChangeStatus, canEditAll, findTask } from "@/lib/admin/tasks";
import { Badge, History, PageHeader } from "../../ui";
import DeleteButton from "../../DeleteButton";
import { deleteTask, updateTask } from "../actions";
import { CommentForm, StatusForm, TaskForm } from "../forms";
import { priorityLabels, statusLabels } from "../options";

export const instant = false;
export const metadata = { title: "Task" };

const pk = { timeZone: "Asia/Karachi" } as const;

export default async function TaskPage({ params }: PageProps<"/admin/tasks/[id]">) {
  const me = await requireAdmin("tasks.use");
  const { id } = await params;
  const d = await db();
  // Tasks outside this admin's scope are "not found", so their existence isn't revealed.
  const t = await findTask(d, me, id);
  if (!t) notFound();
  const editor = canEditAll(me, t);
  const isAssignee = Boolean(t.assigneeId?.equals(me._id));
  const [people, admins, history] = await Promise.all([
    d.collection("admins").find({ _id: { $in: [t.creatorId, ...(t.assigneeId ? [t.assigneeId] : [])] } }, { projection: { name: 1 } }).toArray(),
    editor ? assignable(d, me) : [],
    d.collection("auditLogs").find({ target: `task:${id}` }).sort({ at: -1 }).limit(30).toArray(),
  ]);
  const name = (x?: ObjectId) => (x ? (people.find((p) => x.equals(p._id))?.name as string) ?? "Former admin" : "Unassigned");
  const options = admins.map((a) => ({ id: String(a._id), name: a.name as string }));
  // Keep the current assignee selectable even when this editor couldn't pick them.
  if (t.assigneeId && !options.some((o) => o.id === String(t.assigneeId))) options.unshift({ id: String(t.assigneeId), name: name(t.assigneeId) });

  return (
    <div className="grid gap-6">
      <PageHeader title={t.title} intro={`Created by ${name(t.creatorId)} · ${t.createdAt.toLocaleString("en-PK", pk)}`} />
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="grid content-start gap-4">
          <section className="rounded-2xl border border-rule bg-white shadow-sm p-5">
            <div className="flex flex-wrap gap-2">
              <Badge value={statusLabels[t.status].toLowerCase()} />
              <Badge value={priorityLabels[t.priority].toLowerCase()} />
            </div>
            <dl className="mt-4 grid gap-x-6 gap-y-2 text-sm sm:grid-cols-[7rem_1fr]">
              <dt className="font-semibold text-muted">Assignee</dt><dd>{name(t.assigneeId)}</dd>
              <dt className="font-semibold text-muted">Due</dt><dd>{t.dueAt ? t.dueAt.toLocaleDateString("en-PK", { ...pk, dateStyle: "medium" }) : "No due date"}</dd>
              {t.category && <><dt className="font-semibold text-muted">Category</dt><dd>{t.category}</dd></>}
              <dt className="font-semibold text-muted">Updated</dt><dd>{t.updatedAt.toLocaleString("en-PK", pk)}</dd>
            </dl>
            {t.description && <p className="mt-4 whitespace-pre-wrap border-t border-rule pt-4">{t.description}</p>}
          </section>

          {editor && (
            <section className="grid gap-3">
              <h2 className="font-bold">Edit task</h2>
              <TaskForm
                action={updateTask.bind(null, id)}
                admins={options}
                submitLabel="Save changes"
                values={{ title: t.title, description: t.description, status: t.status, priority: t.priority, assigneeId: t.assigneeId ? String(t.assigneeId) : "", dueDate: t.dueAt?.toLocaleDateString("en-CA", pk), category: t.category, goal: t.goal?.toString(), raised: t.raised?.toString(), public: Boolean(t.public), photo: t.photo, version: t.updatedAt.toISOString() }}
              />
            </section>
          )}

          <section className="grid gap-3 rounded-2xl border border-rule bg-white shadow-sm p-5">
            <h2 className="font-bold">Comments</h2>
            {(t.comments ?? []).length === 0 ? <p className="text-sm text-muted">No comments yet.</p> : (
              <ul className="grid gap-3 text-sm">
                {t.comments!.map((c, i) => (
                  <li key={i} className="rounded-lg bg-paper p-3"><p className="whitespace-pre-wrap">{c.text}</p><p className="mt-1 text-xs text-muted">{c.by} · {c.at.toLocaleString("en-PK", pk)}</p></li>
                ))}
              </ul>
            )}
            <CommentForm id={id} />
          </section>
          <History rows={history as never} />
        </div>

        <div className="grid content-start gap-4">
          {!editor && isAssignee && <StatusForm id={id} status={t.status} allowDone={canChangeStatus(me, t, "done")} />}
          {!editor && !isAssignee && <p className="rounded-2xl border border-rule bg-white shadow-sm p-5 text-sm text-muted">You can view and comment on this task. Only its creator, its assignee or a central admin can change it.</p>}
          {editor && <DeleteButton action={deleteTask.bind(null, id)} what="task" />}
        </div>
      </div>
    </div>
  );
}
