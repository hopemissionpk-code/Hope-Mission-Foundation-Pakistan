"use server";

import { revalidatePath } from "next/cache";
import { ObjectId } from "mongodb";
import { z } from "zod";
import { db } from "@/lib/db";
import { changes } from "@/lib/models";
import { audit } from "@/lib/audit";
import { chapterScope, requireAdmin, type Admin } from "@/lib/auth/session";
import { can } from "@/lib/auth/roles";
import { departments } from "@/lib/content";

export type ActionState = { error?: string; ok?: string } | undefined;
type Kind = "member" | "volunteer";

const base = (kind: Kind) => (kind === "member" ? "/admin/members" : "/admin/volunteers");

// Loads an application the current admin may act on, or explains why not.
async function load(kind: Kind, id: string) {
  const me = await requireAdmin(kind === "member" ? "members.manage" : "volunteers.manage");
  if (!ObjectId.isValid(id)) return { error: "Invalid record." } as const;
  const col = (await db()).collection("applications");
  const app = await col.findOne({ _id: new ObjectId(id), kind, ...chapterScope(me) });
  if (!app) return { error: "Record not found." } as const;
  return { me, col, app } as const;
}

function done(kind: Kind, id: string, ok: string): ActionState {
  revalidatePath(base(kind));
  revalidatePath(`${base(kind)}/${id}`);
  return { ok };
}

// Membership IDs come from an atomic counter, so two approvals can never get the same number.
async function nextMemberId() {
  const c = await (await db()).collection<{ _id: string; seq: number }>("counters").findOneAndUpdate({ _id: "memberId" }, { $inc: { seq: 1 } }, { upsert: true, returnDocument: "after" });
  return `HMF-${new Date().getFullYear()}-${String(c!.seq).padStart(5, "0")}`;
}

const decisionSchema = z.object({
  status: z.enum(["under_review", "approved", "rejected"]),
  reason: z.string().trim().max(500),
});

export async function decide(kind: Kind, id: string, _prev: ActionState, form: FormData): Promise<ActionState> {
  const r = await load(kind, id);
  if ("error" in r) return r;
  const { me, col, app } = r;
  const p = decisionSchema.safeParse({ reason: "", ...Object.fromEntries(form) });
  if (!p.success) return { error: "Choose a valid decision." };
  const { status, reason } = p.data;
  if (status === "rejected" && reason.length < 5) return { error: "Write a short reason for the rejection." };
  if (kind === "member" && status === "approved" && !can(me.role, "chapters.approve")) return { error: "Only central admins can approve memberships." };

  const set: Record<string, unknown> = { status, decisionReason: reason, reviewedBy: me._id, reviewedByEmail: me.email, reviewedAt: new Date() };
  if (status === "approved" && kind === "member" && !app.memberId) set.memberId = await nextMemberId();
  // Only open applications can change; a second click on an already-decided record does nothing.
  const res = await col.updateOne({ _id: app._id, status: { $in: ["pending", "under_review"] } }, changes(set));
  if (!res.modifiedCount) return { error: "This application was already decided." };
  await audit(me, `${kind}.${status}`, `application:${id}`, { reason: reason || undefined, memberId: set.memberId });
  return done(kind, id, status === "approved" ? `Approved${set.memberId ? ` · ID ${set.memberId}` : ""}. Activate the record when they start.` : "Saved.");
}

// Approval and active status are separate: approved people can be active or inactive.
export async function setActive(kind: Kind, id: string, active: boolean) {
  const r = await load(kind, id);
  if ("error" in r) throw new Error(r.error);
  if (r.app.status !== "approved") throw new Error("Only approved records can be activated.");
  await r.col.updateOne({ _id: r.app._id }, { $set: { active, ...(active && !r.app.activeSince && { activeSince: new Date() }) } });
  await audit(r.me, `${kind}.${active ? "activate" : "deactivate"}`, `application:${id}`);
  revalidatePath(`${base(kind)}/${id}`);
  revalidatePath(base(kind));
}

const editSchema = z.object({
  phone: z.string().trim().min(7).max(20),
  email: z.string().trim().toLowerCase().email(),
  city: z.string().trim().min(2).max(80),
  department: z.enum(departments as [string, ...string[]]),
  chapterId: z.string(),
  expiresAt: z.string(),
});

export async function editRecord(kind: Kind, id: string, _prev: ActionState, form: FormData): Promise<ActionState> {
  const r = await load(kind, id);
  if ("error" in r) return r;
  const { me, col, app } = r;
  const p = editSchema.safeParse({ chapterId: "", expiresAt: "", ...Object.fromEntries(form) });
  if (!p.success) return { error: p.error.issues[0].message };
  const { chapterId, expiresAt, ...fields } = p.data;
  const chapter = await resolveChapter(me, chapterId);
  if (chapter === false) return { error: "You can only assign people to your own chapter." };
  const update = { ...fields, chapterId: chapter, expiresAt: expiresAt ? new Date(expiresAt) : undefined };
  await col.updateOne({ _id: app._id }, changes(update));
  const changed = Object.keys(update).filter((k) => String(app[k] ?? "") !== String(update[k as keyof typeof update] ?? ""));
  await audit(me, `${kind}.edit`, `application:${id}`, { changed });
  return done(kind, id, "Saved.");
}

async function resolveChapter(me: Admin, chapterId: string): Promise<ObjectId | undefined | false> {
  if (!chapterId) return me.role === "chapter_manager" ? false : undefined;
  if (!ObjectId.isValid(chapterId)) return false;
  const _id = new ObjectId(chapterId);
  if (me.role === "chapter_manager" && !me.chapterId?.equals(_id)) return false;
  return (await (await db()).collection("chapters").countDocuments({ _id })) ? _id : false;
}
