import { ObjectId, type Db } from "mongodb";
import type { Admin } from "../auth/scope.ts";
import { changes } from "../models.ts";
import { messageUpdateSchema } from "../schemas/admin.ts";
import type { FormValues } from "../schemas/public.ts";
import { AdminError, fail, invalid, writeAudit, type Fail } from "./core.ts";

export async function updateMessage(db: Db, me: Admin, id: string, v: FormValues): Promise<Fail | { ok: string }> {
  if (!ObjectId.isValid(id)) return fail("Invalid message.", 404);
  const p = messageUpdateSchema.safeParse({ assignedTo: "", note: "", read: "true", ...v });
  if (!p.success) return invalid(p.error);
  const { status, assignedTo, note, read } = p.data;
  if (assignedTo && !ObjectId.isValid(assignedTo)) return fail("Invalid admin.", 400, "assignedTo");

  const update: Record<string, unknown> = changes({ status, read: read === "true", assignedTo: assignedTo ? new ObjectId(assignedTo) : undefined, updatedAt: new Date() });
  // Notes are private and append-only.
  if (note) update.$push = { notes: { text: note, by: me.email, at: new Date() } };
  const res = await db.collection("messages").updateOne({ _id: new ObjectId(id) }, update);
  if (!res.matchedCount) return fail("Message not found.", 404);
  await writeAudit(db, me, "message.update", `message:${id}`, { status, note: Boolean(note) });
  return { ok: "Saved." };
}

// Retention policy: only messages already marked as spam can be deleted.
export async function deleteSpam(db: Db, me: Admin, id: string) {
  if (!ObjectId.isValid(id)) throw new AdminError("Invalid message.", 404);
  const res = await db.collection("messages").deleteOne({ _id: new ObjectId(id), status: "spam" });
  if (!res.deletedCount) throw new AdminError("Only messages marked as spam can be deleted.", 409);
  await writeAudit(db, me, "message.delete_spam", `message:${id}`);
}
