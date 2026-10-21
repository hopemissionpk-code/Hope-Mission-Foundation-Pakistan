"use server";

import { revalidatePath } from "next/cache";
import { ObjectId } from "mongodb";
import { z } from "zod";
import { db } from "@/lib/db";
import { changes } from "@/lib/models";
import { audit } from "@/lib/audit";
import { requireAdmin } from "@/lib/auth/session";

export type ActionState = { error?: string; ok?: string } | undefined;

const decisionSchema = z.object({
  status: z.enum(["under_review", "approved", "rejected"]),
  reason: z.string().trim().max(500),
});

export async function decideRequest(id: string, _prev: ActionState, form: FormData): Promise<ActionState> {
  const me = await requireAdmin("chapters.approve");
  if (!ObjectId.isValid(id)) return { error: "Invalid record." };
  const p = decisionSchema.safeParse({ reason: "", ...Object.fromEntries(form) });
  if (!p.success) return { error: "Choose a valid decision." };
  const { status, reason } = p.data;
  if (status === "rejected" && reason.length < 5) return { error: "Write a short reason for the rejection." };
  // Only open requests can change; a second click on an already-decided request does nothing.
  const res = await (await db()).collection("chapterRequests").updateOne(
    { _id: new ObjectId(id), status: { $in: ["pending", "under_review"] } },
    changes({ status, decisionReason: reason, reviewedBy: me._id, reviewedByEmail: me.email, reviewedAt: new Date() }),
  );
  if (!res.matchedCount) return { error: "This request was already decided." };
  await audit(me, `chapterRequest.${status}`, `chapterRequest:${id}`, { reason: reason || undefined });
  revalidatePath("/admin/chapter-requests");
  revalidatePath(`/admin/chapter-requests/${id}`);
  return { ok: status === "approved" ? "Approved. Now create the chapter from this request." : "Saved." };
}
