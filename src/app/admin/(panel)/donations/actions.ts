"use server";

import { revalidatePath, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth/session";
import * as core from "@/lib/admin/donations";
import { formValues } from "@/lib/submissions";

export type ActionState = { error?: string; field?: string; ok?: string } | undefined;

// Finance confirms (or rejects) a donation once the payment is matched; the public receipt shows the result.
// The logic lives in src/lib/admin/donations.ts, shared with the Express API.
export async function updateDonation(id: string, _prev: ActionState, form: FormData): Promise<ActionState> {
  const me = await requireAdmin("donations.verify");
  const r = await core.updateDonation(await db(), me, id, formValues(form));
  if ("error" in r) return { error: r.error, field: r.field };
  revalidatePath("/admin/donations");
  revalidatePath(`/admin/donations/${id}`);
  revalidatePath(`/donate/receipt/${r.token}`);
  updateTag("targets"); // blood donation card shows verified totals
  return { ok: r.ok };
}

export async function deleteDonation(id: string): Promise<ActionState> {
  const me = await requireAdmin("donations.verify");
  const r = await core.deleteDonation(await db(), me, id);
  if ("error" in r) return { error: r.error };
  revalidatePath("/admin/donations");
  redirect("/admin/donations");
}
