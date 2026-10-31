"use server";

import { revalidatePath } from "next/cache";
import { ObjectId } from "mongodb";
import { db } from "@/lib/db";
import { audit } from "@/lib/audit";
import { requireAdmin } from "@/lib/auth/session";

// Marks a camp or urgent blood request as handled, which clears it from the nav badge.
export async function markHandled(id: string) {
  const me = await requireAdmin("volunteers.manage");
  if (!ObjectId.isValid(id)) return;
  await (await db()).collection("bloodRequests").updateOne({ _id: new ObjectId(id) }, { $set: { status: "handled", handledAt: new Date(), handledBy: me._id } });
  await audit(me, "bloodRequest.handled", id);
  revalidatePath("/admin/blood-donors");
}
