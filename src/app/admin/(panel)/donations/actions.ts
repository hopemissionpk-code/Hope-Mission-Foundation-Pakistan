"use server";

import { revalidatePath } from "next/cache";
import { ObjectId } from "mongodb";
import { z } from "zod";
import { db } from "@/lib/db";
import { audit } from "@/lib/audit";
import { requireAdmin } from "@/lib/auth/session";

export type ActionState = { error?: string; ok?: string } | undefined;

const schema = z.object({
  status: z.enum(["pending", "verified", "rejected"]),
  note: z.string().trim().max(2000),
});

// Finance confirms (or rejects) a donation once the payment is matched; the public receipt shows the result.
export async function updateDonation(id: string, _prev: ActionState, form: FormData): Promise<ActionState> {
  const me = await requireAdmin("donations.verify");
  if (!ObjectId.isValid(id)) return { error: "Invalid donation." };
  const p = schema.safeParse({ note: "", ...Object.fromEntries(form) });
  if (!p.success) return { error: p.error.issues[0].message };
  const { status, note } = p.data;

  const update: Record<string, unknown> = status === "verified"
    ? { $set: { status, verifiedAt: new Date(), verifiedBy: me.email, updatedAt: new Date() } }
    : { $set: { status, updatedAt: new Date() }, $unset: { verifiedAt: "", verifiedBy: "" } };
  // Notes are private and append-only.
  if (note) update.$push = { notes: { text: note, by: me.email, at: new Date() } };
  const res = await (await db()).collection("donations").findOneAndUpdate({ _id: new ObjectId(id) }, update, { projection: { token: 1 } });
  if (!res) return { error: "Donation not found." };
  await audit(me, "donation.update", `donation:${id}`, { status, note: Boolean(note) });
  revalidatePath("/admin/donations");
  revalidatePath(`/admin/donations/${id}`);
  revalidatePath(`/donate/receipt/${res.token}`);
  return { ok: "Saved." };
}
