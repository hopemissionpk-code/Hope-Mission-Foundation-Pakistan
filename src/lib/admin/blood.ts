// Blood donation admin logic, shared by the admin page's server action and the Express API.
import { ObjectId, type Db } from "mongodb";
import { changes } from "../models.ts";
import { parseBloodDonorEdit, type FormValues } from "../schemas/public.ts";
import { fail, invalid, writeAudit, type Fail } from "./core.ts";

// Marks a camp or urgent blood request as handled, which clears it from the nav badge.
export async function markBloodRequestHandled(db: Db, me: { _id: ObjectId; email: string }, id: string): Promise<{ ok: string } | Fail> {
  if (!ObjectId.isValid(id)) return fail("Request not found.", 404);
  const r = await db.collection("bloodRequests").updateOne({ _id: new ObjectId(id), status: "new" }, { $set: { status: "handled", handledAt: new Date(), handledBy: me._id } });
  if (!r.matchedCount) return fail("Request not found or already handled.", 404);
  await writeAudit(db, me, "bloodRequest.handled", id);
  return { ok: "Marked handled." };
}

export async function deleteBloodRequest(db: Db, me: { _id: ObjectId; email: string }, id: string): Promise<{ ok: string } | Fail> {
  const r = ObjectId.isValid(id) && (await db.collection("bloodRequests").findOneAndDelete({ _id: new ObjectId(id) }));
  if (!r) return fail("Request not found.", 404);
  await writeAudit(db, me, "bloodRequest.delete", id, { type: r.type, name: r.name, status: r.status });
  return { ok: "Deleted." };
}

export async function updateBloodDonor(db: Db, me: { _id: ObjectId; email: string }, id: string, v: FormValues): Promise<{ ok: string } | Fail> {
  if (!ObjectId.isValid(id)) return fail("Donor not found.", 404);
  const p = parseBloodDonorEdit(v);
  if (!p.success) return invalid(p.error);
  try {
    const r = await db.collection("bloodDonors").updateOne({ _id: new ObjectId(id) }, changes(p.data));
    if (!r.matchedCount) return fail("Donor not found.", 404);
  } catch (e) {
    if ((e as { code?: number }).code === 11000) return fail("This CNIC is already registered as a donor.", 409, "cnic");
    throw e;
  }
  await writeAudit(db, me, "bloodDonor.update", id, { name: p.data.name });
  return { ok: "Saved." };
}

export async function deleteBloodDonor(db: Db, me: { _id: ObjectId; email: string }, id: string): Promise<{ ok: string } | Fail> {
  const r = ObjectId.isValid(id) && (await db.collection("bloodDonors").findOneAndDelete({ _id: new ObjectId(id) }));
  if (!r) return fail("Donor not found.", 404);
  await writeAudit(db, me, "bloodDonor.delete", id, { name: r.name, bloodGroup: r.bloodGroup });
  return { ok: "Deleted." };
}
