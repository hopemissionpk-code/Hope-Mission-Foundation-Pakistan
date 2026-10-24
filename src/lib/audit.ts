import "server-only";
import type { ObjectId } from "mongodb";
import { db } from "@/lib/db";
import { writeAudit } from "@/lib/admin/core";

// Append-only: nothing in the app updates or deletes auditLogs.
export async function audit(actor: { _id: ObjectId; email: string }, action: string, target?: string, meta?: Record<string, unknown>) {
  await writeAudit(await db(), actor, action, target, meta);
}
