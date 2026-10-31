// Task planner rules, shared by the admin server actions and the tests.
// Who sees a task: its creator, its assignee, chapter admins for their chapter's tasks, and tasks.manage.
// Who changes it: the creator and tasks.manage change anything; the assignee only moves it between
// To Do, In Progress and In Review (never to or from Done).
import { Binary, ObjectId, type Db, type Document, type Filter } from "mongodb";
import { can } from "../auth/roles.ts";
import type { Admin } from "../auth/scope.ts";
import { escapeRegex } from "../filters.ts";
import { changes, compact } from "../models.ts";
import { taskPriorities, taskStatuses, type TaskStatus } from "../../app/admin/(panel)/tasks/options.ts";
import { taskCommentSchema, taskSchema, taskStatusSchema } from "../schemas/admin.ts";
import type { FormValues } from "../schemas/public.ts";
import { fail, invalid, writeAudit, type Fail } from "./core.ts";
import { compressToWebp } from "../images.ts";
import { deleteImage, putImage, storageEnabled } from "../storage.ts";

export type Task = {
  _id: ObjectId; title: string; description?: string; status: TaskStatus; priority: (typeof taskPriorities)[number]; category?: string;
  goal?: number; raised?: number; public?: boolean; photo?: string;
  assigneeId?: ObjectId; creatorId: ObjectId; chapterId?: ObjectId; dueAt?: Date; createdAt: Date; updatedAt: Date;
  comments?: { text: string; byId: ObjectId; by: string; at: Date }[];
};

const manages = (me: Admin) => can(me.role, "tasks.manage");

// The tasks this admin may see, as a MongoDB filter.
export function taskScope(me: Admin): Filter<Document> {
  if (manages(me)) return {};
  const mine = [{ creatorId: me._id }, { assigneeId: me._id }];
  if (me.role === "chapter_manager") return { $or: [...mine, { chapterId: me.chapterId ?? "__none__" }] };
  return { $or: mine };
}

export const canEditAll = (me: Admin, t: Pick<Task, "creatorId">) => manages(me) || t.creatorId.equals(me._id);
export const canChangeStatus = (me: Admin, t: Pick<Task, "creatorId" | "assigneeId" | "status">, to: TaskStatus) =>
  canEditAll(me, t) || (Boolean(t.assigneeId?.equals(me._id)) && t.status !== "done" && to !== "done");

// Statuses this admin may move the task to (excluding its current one).
export const allowedMoves = (me: Admin, t: Pick<Task, "creatorId" | "assigneeId" | "status">) =>
  taskStatuses.filter((s) => s !== t.status && canChangeStatus(me, t, s));

// The due date is the end of that day in Pakistan.
const dueAt = (d: string) => (d ? new Date(`${d}T23:59:59+05:00`) : undefined);
const rupees = (n?: string) => (n ? Number(n) : undefined);
// Saves an uploaded photo and returns its URL. Undefined: no new photo. A Fail: not a real JPEG.
// Re-encoded to WebP (90-150 KB) by sharp, which also drops any non-image content. Stored in Supabase
// Storage when configured, otherwise in MongoDB.
async function savePhoto(db: Db, dataUrl?: string): Promise<Fail | string | undefined> {
  if (!dataUrl) return undefined;
  const bytes = Buffer.from(dataUrl.slice(dataUrl.indexOf(",") + 1), "base64");
  if (bytes[0] !== 0xff || bytes[1] !== 0xd8 || bytes[2] !== 0xff) return fail("Photo must be a JPEG image.");
  let webp: Buffer;
  try {
    webp = await compressToWebp(bytes);
  } catch {
    return fail("That photo could not be read. Try another image.");
  }
  if (storageEnabled()) return putImage(webp, "tasks");
  const { insertedId } = await db.collection("images").insertOne({ data: new Binary(webp), type: "image/webp", createdAt: new Date() });
  return `/api/images/${insertedId}`;
}
const uploaded = (photo?: string) => photo?.match(/^\/api\/images\/([0-9a-f]{24})$/)?.[1];
// Removes a photo this app stored, wherever it lives.
async function removePhoto(db: Db, photo?: string) {
  if (!photo) return;
  if (uploaded(photo)) await db.collection("images").deleteOne({ _id: new ObjectId(uploaded(photo)) });
  else await deleteImage(photo);
}

const taskDefaults = { description: "", assigneeId: "", dueDate: "", category: "", goal: "", raised: "", public: "" };

// Admins this admin may assign to: any active admin, or for a chapter admin, active admins of their chapter.
export async function assignable(db: Db, me: Admin) {
  const filter: Filter<Document> = { active: true };
  if (me.role === "chapter_manager" && !manages(me)) filter.$or = [{ _id: me._id }, { chapterId: me.chapterId ?? "__none__" }];
  return db.collection("admins").find(filter, { projection: { name: 1 } }).sort({ name: 1 }).toArray();
}

async function checkAssignee(db: Db, me: Admin, id: string): Promise<Fail | ObjectId | undefined> {
  if (!id) return undefined;
  const ok = (await assignable(db, me)).some((a) => a._id.equals(new ObjectId(id)));
  return ok ? new ObjectId(id) : fail("You can't assign tasks to that admin.", 403, "assigneeId");
}

// A task this admin may see, or null.
export async function findTask(db: Db, me: Admin, id: string) {
  if (!ObjectId.isValid(id)) return null;
  return db.collection<Task>("tasks").findOne({ $and: [{ _id: new ObjectId(id) }, taskScope(me)] });
}

export async function createTask(db: Db, me: Admin, v: FormValues): Promise<Fail | { id: string }> {
  const p = taskSchema.safeParse({ ...taskDefaults, status: "todo", priority: "medium", ...v });
  if (!p.success) return invalid(p.error);
  // Chapter admins' tasks belong to their chapter, so the chapter's other admins see them too.
  if (me.role === "chapter_manager" && !me.chapterId) return fail("You need an assigned chapter to create tasks.", 403);
  const assigneeId = await checkAssignee(db, me, p.data.assigneeId);
  if (assigneeId && !(assigneeId instanceof ObjectId)) return assigneeId;
  const { title, description, status, priority, category, dueDate, goal, raised } = p.data;
  const photo = await savePhoto(db, p.data.photoData);
  if (typeof photo === "object") return photo;
  const now = new Date();
  const doc = compact({ title, description, status, priority, category, photo, goal: rupees(goal), raised: rupees(raised), public: p.data.public === "on", assigneeId, dueAt: dueAt(dueDate), creatorId: me._id, chapterId: me.role === "chapter_manager" ? me.chapterId : undefined, createdAt: now, updatedAt: now });
  const { insertedId } = await db.collection("tasks").insertOne(doc);
  await writeAudit(db, me, "task.create", `task:${insertedId}`, { status, priority, assigneeId: assigneeId && String(assigneeId) });
  return { id: String(insertedId) };
}

// Full edit: creator or tasks.manage only.
export async function updateTask(db: Db, me: Admin, id: string, v: FormValues): Promise<Fail | { ok: string }> {
  const t = await findTask(db, me, id);
  if (!t) return fail("Task not found.", 404);
  if (!canEditAll(me, t)) return fail("Only the task's creator or a central admin can edit it.", 403);
  // The form sends the updatedAt it was opened with, so a save never silently overwrites newer changes.
  if (v.version && v.version !== t.updatedAt.toISOString()) return fail("Someone else changed this task since you opened it. Reload to see their changes.", 409);
  const p = taskSchema.safeParse({ ...taskDefaults, ...v });
  if (!p.success) return invalid(p.error);
  const assigneeId = p.data.assigneeId === String(t.assigneeId ?? "") ? t.assigneeId : await checkAssignee(db, me, p.data.assigneeId);
  if (assigneeId && !(assigneeId instanceof ObjectId)) return assigneeId;
  const { title, description, status, priority, category, dueDate, goal, raised } = p.data;
  const newPhoto = await savePhoto(db, p.data.photoData);
  if (typeof newPhoto === "object") return newPhoto;
  const photo = newPhoto ?? (p.data.removePhoto === "on" ? undefined : t.photo);
  const res = await db.collection("tasks").updateOne({ _id: t._id, updatedAt: t.updatedAt }, changes({ title, description, status, priority, category, photo, goal: rupees(goal), raised: rupees(raised), public: p.data.public === "on", assigneeId, dueAt: dueAt(dueDate), updatedAt: new Date() }));
  if (!res.matchedCount) {
    if (typeof newPhoto === "string") await removePhoto(db, newPhoto);
    return fail("Someone else changed this task since you opened it. Reload to see their changes.", 409);
  }
  // The old upload is no longer used once replaced or removed.
  if (photo !== t.photo) await removePhoto(db, t.photo);
  const changed = { photo: photo !== t.photo ? (photo ? "changed" : "removed") : undefined, raised: rupees(raised) !== t.raised ? rupees(raised) : undefined, status: status !== t.status ? status : undefined, assigneeId: String(assigneeId ?? "") !== String(t.assigneeId ?? "") ? String(assigneeId ?? "none") : undefined };
  await writeAudit(db, me, "task.update", `task:${id}`, changed);
  return { ok: "Saved." };
}

// Status only: what an assignee can do from the board or the task page.
export async function setTaskStatus(db: Db, me: Admin, id: string, v: FormValues): Promise<Fail | { ok: string }> {
  const t = await findTask(db, me, id);
  if (!t) return fail("Task not found.", 404);
  const p = taskStatusSchema.safeParse(v);
  if (!p.success) return invalid(p.error);
  const { status } = p.data;
  if (status === t.status) return { ok: "Saved." };
  if (!canChangeStatus(me, t, status)) return fail("Only the task's creator or a central admin can mark it done or reopen it.", 403);
  // Matching the old status too, so two people moving the same task can't overwrite each other unseen.
  const res = await db.collection("tasks").updateOne({ _id: t._id, status: t.status }, { $set: { status, updatedAt: new Date() } });
  if (!res.matchedCount) return fail("Someone else just changed this task. Reload and try again.", 409);
  await writeAudit(db, me, "task.status", `task:${id}`, { from: t.status, to: status });
  return { ok: "Saved." };
}

export async function commentTask(db: Db, me: Admin, id: string, v: FormValues): Promise<Fail | { ok: string }> {
  const t = await findTask(db, me, id);
  if (!t) return fail("Task not found.", 404);
  const p = taskCommentSchema.safeParse(v);
  if (!p.success) return invalid(p.error);
  await db.collection("tasks").updateOne({ _id: t._id }, { $push: { comments: { text: p.data.text, byId: me._id, by: me.name, at: new Date() } }, $set: { updatedAt: new Date() } } as never);
  await writeAudit(db, me, "task.comment", `task:${id}`);
  return { ok: "Comment added." };
}

export async function deleteTask(db: Db, me: Admin, id: string): Promise<Fail | { ok: string }> {
  const t = await findTask(db, me, id);
  if (!t) return fail("Task not found.", 404);
  if (!canEditAll(me, t)) return fail("Only the task's creator or a central admin can delete it.", 403);
  await db.collection("tasks").deleteOne({ _id: t._id });
  await removePhoto(db, t.photo);
  await writeAudit(db, me, "task.delete", `task:${id}`, { title: t.title });
  return { ok: "Deleted." };
}

// List filters from the query string. Unknown values are ignored, never passed to MongoDB.
export type TaskQuery = { q: string; status: string; priority: string; assignee: string; sort: string };
export function taskFilter(me: Admin, f: TaskQuery): Filter<Document> {
  const and: Filter<Document>[] = [taskScope(me)];
  if (f.q) and.push({ $or: ["title", "description", "category"].map((k) => ({ [k]: { $regex: escapeRegex(f.q), $options: "i" } })) });
  if ((taskStatuses as readonly string[]).includes(f.status)) and.push({ status: f.status });
  if ((taskPriorities as readonly string[]).includes(f.priority)) and.push({ priority: f.priority });
  if (f.assignee === "me") and.push({ assigneeId: me._id });
  else if (f.assignee === "none") and.push({ assigneeId: { $exists: false } });
  else if (ObjectId.isValid(f.assignee)) and.push({ assigneeId: new ObjectId(f.assignee) });
  return { $and: and };
}

export const taskSorts = { updated: { updatedAt: -1 }, due: { dueAt: 1, updatedAt: -1 }, created: { createdAt: -1 }, title: { title: 1 } } as const;
export const taskSort = (s: string) => taskSorts[s as keyof typeof taskSorts] ?? taskSorts.updated;

// Counts for the summary cards, within what this admin can see.
export async function taskSummary(db: Db, me: Admin, now = new Date()) {
  const col = db.collection<Task>("tasks");
  const scope = taskScope(me);
  const open = { $and: [scope, { status: { $ne: "done" } }] };
  const [byStatus, overdue, dueSoon, recent] = await Promise.all([
    col.aggregate<{ _id: TaskStatus; n: number }>([{ $match: scope }, { $group: { _id: "$status", n: { $sum: 1 } } }]).toArray(),
    col.countDocuments({ $and: [open, { dueAt: { $lt: now } }] }),
    col.countDocuments({ $and: [open, { dueAt: { $gte: now, $lt: new Date(+now + 7 * 864e5) } }] }),
    col.find(scope, { projection: { title: 1, status: 1, updatedAt: 1 } }).sort({ updatedAt: -1 }).limit(5).toArray(),
  ]);
  const counts = Object.fromEntries(taskStatuses.map((s) => [s, byStatus.find((r) => r._id === s)?.n ?? 0])) as Record<TaskStatus, number>;
  return { total: Object.values(counts).reduce((a, b) => a + b, 0), counts, overdue, dueSoon, recent };
}

// Tasks shown as home page cards (new tasks are public by default): only the fields visitors may see.
export async function publicTargets(db: Db) {
  const rows = await db.collection<Task>("tasks").find({ public: true }).sort({ createdAt: 1 }).toArray();
  return rows.map((t) => ({ slug: String(t._id), title: t.title, text: t.description ?? "", photo: t.photo, goal: t.goal ?? 0, raised: t.raised ?? 0 }));
}
