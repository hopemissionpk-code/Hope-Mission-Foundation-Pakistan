"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { ObjectId } from "mongodb";
import { z } from "zod";
import { db } from "@/lib/db";
import { changes } from "@/lib/models";
import { audit } from "@/lib/audit";
import { requireAdmin } from "@/lib/auth/session";

export type ActionState = { error?: string; ok?: string } | undefined;
const messageStatuses = ["new", "in_progress", "resolved", "spam"] as const;

const schema = z.object({
  status: z.enum(messageStatuses),
  assignedTo: z.string(),
  note: z.string().trim().max(2000),
  read: z.enum(["true", "false"]),
});

export async function updateMessage(id: string, _prev: ActionState, form: FormData): Promise<ActionState> {
  const me = await requireAdmin("messages.manage");
  if (!ObjectId.isValid(id)) return { error: "Invalid message." };
  const p = schema.safeParse({ assignedTo: "", note: "", read: "true", ...Object.fromEntries(form) });
  if (!p.success) return { error: p.error.issues[0].message };
  const { status, assignedTo, note, read } = p.data;
  if (assignedTo && !ObjectId.isValid(assignedTo)) return { error: "Invalid admin." };

  const col = (await db()).collection("messages");
  const update: Record<string, unknown> = changes({ status, read: read === "true", assignedTo: assignedTo ? new ObjectId(assignedTo) : undefined, updatedAt: new Date() });
  // Notes are private and append-only.
  if (note) update.$push = { notes: { text: note, by: me.email, at: new Date() } };
  const res = await col.updateOne({ _id: new ObjectId(id) }, update);
  if (!res.matchedCount) return { error: "Message not found." };
  await audit(me, "message.update", `message:${id}`, { status, note: Boolean(note) });
  revalidatePath("/admin/messages");
  revalidatePath(`/admin/messages/${id}`);
  return { ok: "Saved." };
}

// Retention policy: only messages already marked as spam can be deleted.
export async function deleteSpam(id: string) {
  const me = await requireAdmin("messages.manage");
  if (!ObjectId.isValid(id)) throw new Error("Invalid message.");
  const res = await (await db()).collection("messages").deleteOne({ _id: new ObjectId(id), status: "spam" });
  if (!res.deletedCount) throw new Error("Only messages marked as spam can be deleted.");
  await audit(me, "message.delete_spam", `message:${id}`);
  revalidatePath("/admin/messages");
  redirect("/admin/messages");
}
