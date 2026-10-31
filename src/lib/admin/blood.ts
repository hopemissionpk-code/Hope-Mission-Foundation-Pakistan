// Blood donation admin logic, shared by the admin page's server action and the Express API.
import { ObjectId, type Db } from "mongodb";
import { fail, writeAudit, type Fail } from "./core.ts";

// Marks a camp or urgent blood request as handled, which clears it from the nav badge.
export async function markBloodRequestHandled(db: Db, me: { _id: ObjectId; email: string }, id: string): Promise<{ ok: string } | Fail> {
  if (!ObjectId.isValid(id)) return fail("Request not found.", 404);
  const r = await db.collection("bloodRequests").updateOne({ _id: new ObjectId(id), status: "new" }, { $set: { status: "handled", handledAt: new Date(), handledBy: me._id } });
  if (!r.matchedCount) return fail("Request not found or already handled.", 404);
  await writeAudit(db, me, "bloodRequest.handled", id);
  return { ok: "Marked handled." };
}
