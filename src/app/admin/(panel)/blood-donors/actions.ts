"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth/session";
import { deleteBloodDonor, deleteBloodRequest, markBloodRequestHandled, updateBloodDonor } from "@/lib/admin/blood";
import { writeAudit } from "@/lib/admin/core";
import { addBloodDonor, formValues } from "@/lib/submissions";
import type { PublicFormState } from "@/app/(site)/actions";

// The logic lives in src/lib/admin/blood.ts, shared with the Express API.
export async function markHandled(id: string) {
  const me = await requireAdmin("volunteers.manage");
  await markBloodRequestHandled(await db(), me, id);
  revalidatePath("/admin/blood-donors");
}

// Admin-added donors go straight into the public donor directory.
export async function addDonor(_prev: PublicFormState, form: FormData): Promise<PublicFormState> {
  const me = await requireAdmin("volunteers.manage");
  const d = await db();
  const r = await addBloodDonor(d, formValues(form));
  if (!r.ok) return { error: r.error, fieldErrors: r.fieldErrors, values: r.values };
  await writeAudit(d, me, "bloodDonor.create", undefined, { name: form.get("name"), bloodGroup: form.get("bloodGroup") });
  revalidatePath("/admin/blood-donors");
  revalidatePath("/blood-donation/need-blood");
  return { ok: true };
}

export async function updateDonor(id: string, _prev: PublicFormState, form: FormData): Promise<PublicFormState> {
  const me = await requireAdmin("volunteers.manage");
  const values = formValues(form);
  const r = await updateBloodDonor(await db(), me, id, values);
  if ("error" in r) return { error: r.error, fieldErrors: r.field ? { [r.field]: [r.error] } : undefined, values };
  revalidatePath("/admin/blood-donors");
  revalidatePath("/blood-donation/need-blood");
  return { ok: true };
}

export async function deleteDonor(id: string): Promise<{ error?: string } | undefined> {
  const me = await requireAdmin("volunteers.manage");
  const r = await deleteBloodDonor(await db(), me, id);
  if ("error" in r) return { error: r.error };
  revalidatePath("/admin/blood-donors");
  revalidatePath("/blood-donation/need-blood");
}

export async function deleteRequest(id: string): Promise<{ error?: string } | undefined> {
  const me = await requireAdmin("volunteers.manage");
  const r = await deleteBloodRequest(await db(), me, id);
  if ("error" in r) return { error: r.error };
  revalidatePath("/admin/blood-donors");
}
