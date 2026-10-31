"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth/session";
import { markBloodRequestHandled } from "@/lib/admin/blood";

// The logic lives in src/lib/admin/blood.ts, shared with the Express API.
export async function markHandled(id: string) {
  const me = await requireAdmin("volunteers.manage");
  await markBloodRequestHandled(await db(), me, id);
  revalidatePath("/admin/blood-donors");
}
