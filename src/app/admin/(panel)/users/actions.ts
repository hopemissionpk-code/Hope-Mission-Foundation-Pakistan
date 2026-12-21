"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth/session";
import * as core from "@/lib/admin/users";
import { formValues } from "@/lib/submissions";

export type FormState = { error?: string; field?: string; ok?: string } | undefined;

// The logic lives in src/lib/admin/users.ts, shared with the Express API.
export async function createAdmin(_prev: FormState, form: FormData): Promise<FormState> {
  const me = await requireAdmin("admins.manage");
  const r = await core.createAdmin(await db(), me, formValues(form));
  if ("error" in r) return { error: r.error, field: r.field };
  revalidatePath("/admin/users");
  return { ok: r.ok };
}

export async function updateAdmin(form: FormData) {
  const me = await requireAdmin("admins.manage");
  await core.updateAdmin(await db(), me, formValues(form));
  revalidatePath("/admin/users");
}

export async function deleteAdmin(id: string): Promise<FormState> {
  const me = await requireAdmin("admins.manage");
  const r = await core.deleteAdmin(await db(), me, id);
  if ("error" in r) return { error: r.error };
  revalidatePath("/admin/users");
  return { ok: r.ok };
}
