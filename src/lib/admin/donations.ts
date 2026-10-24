import { ObjectId, type Db } from "mongodb";
import type { Admin } from "../auth/scope.ts";
import { donationUpdateSchema } from "../schemas/admin.ts";
import type { FormValues } from "../schemas/public.ts";
import { fail, writeAudit, type Fail } from "./core.ts";

// Finance confirms (or rejects) a donation once the payment is matched; the public receipt shows the result.
export async function updateDonation(db: Db, me: Admin, id: string, v: FormValues): Promise<Fail | { ok: string; token: string }> {
  if (!ObjectId.isValid(id)) return fail("Invalid donation.", 404);
  const p = donationUpdateSchema.safeParse({ note: "", ...v });
  if (!p.success) return fail(p.error.issues[0].message);
  const { status, note } = p.data;

  const update: Record<string, unknown> = status === "verified"
    ? { $set: { status, verifiedAt: new Date(), verifiedBy: me.email, updatedAt: new Date() } }
    : { $set: { status, updatedAt: new Date() }, $unset: { verifiedAt: "", verifiedBy: "" } };
  // Notes are private and append-only.
  if (note) update.$push = { notes: { text: note, by: me.email, at: new Date() } };
  const res = await db.collection("donations").findOneAndUpdate({ _id: new ObjectId(id) }, update, { projection: { token: 1 } });
  if (!res) return fail("Donation not found.", 404);
  await writeAudit(db, me, "donation.update", `donation:${id}`, { status, note: Boolean(note) });
  return { ok: "Saved.", token: res.token };
}
