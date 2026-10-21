import "server-only";
import type { ObjectId } from "mongodb";
import { db } from "@/lib/db";
import { compact } from "@/lib/models";

// Append-only: nothing in the app updates or deletes auditLogs.
export async function audit(actor: { _id: ObjectId; email: string }, action: string, target?: string, meta?: Record<string, unknown>) {
  await (await db()).collection("auditLogs").insertOne(compact({ at: new Date(), actorId: actor._id, actorEmail: actor.email, action, target, meta: meta && compact(meta) }));
}
