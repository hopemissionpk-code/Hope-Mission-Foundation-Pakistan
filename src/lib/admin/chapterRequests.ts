import { ObjectId, type Db } from "mongodb";
import type { Admin } from "../auth/scope.ts";
import { changes } from "../models.ts";
import { decisionSchema } from "../schemas/admin.ts";
import type { FormValues } from "../schemas/public.ts";
import { fail, writeAudit, type Fail } from "./core.ts";

export async function decideRequest(db: Db, me: Admin, id: string, v: FormValues): Promise<Fail | { ok: string }> {
  if (!ObjectId.isValid(id)) return fail("Invalid record.", 404);
  const p = decisionSchema.safeParse({ reason: "", ...v });
  if (!p.success) return fail("Choose a valid decision.");
  const { status, reason } = p.data;
  if (status === "rejected" && reason.length < 5) return fail("Write a short reason for the rejection.", 400, "reason");
  // Only open requests can change; a second click on an already-decided request does nothing.
  const res = await db.collection("chapterRequests").updateOne(
    { _id: new ObjectId(id), status: { $in: ["pending", "under_review"] } },
    changes({ status, decisionReason: reason, reviewedBy: me._id, reviewedByEmail: me.email, reviewedAt: new Date() }),
  );
  if (!res.matchedCount) return fail("This request was already decided.", 409);
  await writeAudit(db, me, `chapterRequest.${status}`, `chapterRequest:${id}`, { reason: reason || undefined });
  return { ok: status === "approved" ? "Approved. Now create the chapter from this request." : "Saved." };
}
