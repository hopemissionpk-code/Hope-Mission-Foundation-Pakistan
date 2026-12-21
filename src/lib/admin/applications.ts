import { ObjectId, type Db } from "mongodb";
import { can } from "../auth/roles.ts";
import { chapterScope, type Admin } from "../auth/scope.ts";
import { changes } from "../models.ts";
import { applicationEditSchema, decisionSchema } from "../schemas/admin.ts";
import type { FormValues } from "../schemas/public.ts";
import { AdminError, fail, invalid, failed, writeAudit, type Fail } from "./core.ts";

export type Kind = "member" | "volunteer";
export const kindPermission = { member: "members.manage", volunteer: "volunteers.manage" } as const;

// Loads an application the admin may act on: right kind, inside their chapter scope.
async function load(db: Db, me: Admin, kind: Kind, id: string) {
  if (!ObjectId.isValid(id)) return fail("Invalid record.", 404);
  const app = await db.collection("applications").findOne({ _id: new ObjectId(id), kind, ...chapterScope(me) });
  if (!app) return fail("Record not found.", 404);
  return { app };
}

// Membership IDs come from an atomic counter, so two approvals can never get the same number.
async function nextMemberId(db: Db) {
  const c = await db.collection<{ _id: string; seq: number }>("counters").findOneAndUpdate({ _id: "memberId" }, { $inc: { seq: 1 } }, { upsert: true, returnDocument: "after" });
  return `HMF-${new Date().getFullYear()}-${String(c!.seq).padStart(5, "0")}`;
}

export async function decide(db: Db, me: Admin, kind: Kind, id: string, v: FormValues): Promise<Fail | { ok: string; memberId?: string }> {
  const r = await load(db, me, kind, id);
  if (failed(r)) return r;
  const { app } = r;
  const p = decisionSchema.safeParse({ reason: "", ...v });
  if (!p.success) return fail("Choose a valid decision.");
  const { status, reason } = p.data;
  if (status === "rejected" && reason.length < 5) return fail("Write a short reason for the rejection.", 400, "reason");
  if (kind === "member" && status === "approved" && !can(me.role, "chapters.approve")) return fail("Only central admins can approve memberships.", 403);

  const set: Record<string, unknown> = { status, decisionReason: reason, reviewedBy: me._id, reviewedByEmail: me.email, reviewedAt: new Date() };
  if (status === "approved" && kind === "member" && !app.memberId) set.memberId = await nextMemberId(db);
  // Only open applications can change; a second click on an already-decided record does nothing.
  const res = await db.collection("applications").updateOne({ _id: app._id, status: { $in: ["pending", "under_review"] } }, changes(set));
  if (!res.modifiedCount) return fail("This application was already decided.", 409);
  await writeAudit(db, me, `${kind}.${status}`, `application:${id}`, { reason: reason || undefined, memberId: set.memberId });
  const memberId = set.memberId as string | undefined;
  return { ok: status === "approved" ? `Approved${memberId ? ` · ID ${memberId}` : ""}. Activate the record when they start.` : "Saved.", memberId };
}

// Approval and active status are separate: approved people can be active or inactive.
export async function setActive(db: Db, me: Admin, kind: Kind, id: string, active: boolean) {
  const r = await load(db, me, kind, id);
  if (failed(r)) throw new AdminError(r.error, r.code);
  if (r.app.status !== "approved") throw new AdminError("Only approved records can be activated.", 409);
  await db.collection("applications").updateOne({ _id: r.app._id }, { $set: { active, ...(active && !r.app.activeSince && { activeSince: new Date() }) } });
  await writeAudit(db, me, `${kind}.${active ? "activate" : "deactivate"}`, `application:${id}`);
}

export async function editRecord(db: Db, me: Admin, kind: Kind, id: string, v: FormValues): Promise<Fail | { ok: string }> {
  const r = await load(db, me, kind, id);
  if (failed(r)) return r;
  const { app } = r;
  const p = applicationEditSchema.safeParse({ name: app.name, chapterId: "", expiresAt: "", ...v });
  if (!p.success) return invalid(p.error);
  const { chapterId, expiresAt, ...fields } = p.data;
  const chapter = await resolveChapter(db, me, chapterId);
  if (chapter === false) return fail("You can only assign people to your own chapter.", 403, "chapterId");
  const update = { ...fields, chapterId: chapter, expiresAt: expiresAt ? new Date(expiresAt) : undefined };
  await db.collection("applications").updateOne({ _id: app._id }, changes(update));
  const changed = Object.keys(update).filter((k) => String(app[k] ?? "") !== String(update[k as keyof typeof update] ?? ""));
  await writeAudit(db, me, `${kind}.edit`, `application:${id}`, { changed });
  return { ok: "Saved." };
}

// Members are deleted by the same central admins who approve them.
export async function deleteRecord(db: Db, me: Admin, kind: Kind, id: string): Promise<Fail | { ok: string }> {
  const r = await load(db, me, kind, id);
  if (failed(r)) return r;
  const { app } = r;
  if (kind === "member" && !can(me.role, "chapters.approve")) return fail("Only central admins can delete members.", 403);
  await db.collection("applications").deleteOne({ _id: app._id });
  await writeAudit(db, me, `${kind}.delete`, `application:${id}`, { name: app.name, status: app.status, memberId: app.memberId });
  return { ok: "Deleted." };
}

async function resolveChapter(db: Db, me: Admin, chapterId: string): Promise<ObjectId | undefined | false> {
  if (!chapterId) return me.role === "chapter_manager" ? false : undefined;
  if (!ObjectId.isValid(chapterId)) return false;
  const _id = new ObjectId(chapterId);
  if (me.role === "chapter_manager" && !me.chapterId?.equals(_id)) return false;
  return (await db.collection("chapters").countDocuments({ _id })) ? _id : false;
}
