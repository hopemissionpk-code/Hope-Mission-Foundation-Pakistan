"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth/session";
import * as core from "@/lib/admin/messages";
import { formValues } from "@/lib/submissions";

export type ActionState = { error?: string; field?: string; ok?: string } | undefined;

// The logic lives in src/lib/admin/messages.ts, shared with the Express API.
export async function updateMessage(id: string, _prev: ActionState, form: FormData): Promise<ActionState> {
  const me = await requireAdmin("messages.manage");
  const r = await core.updateMessage(await db(), me, id, formValues(form));
  if ("error" in r) return { error: r.error, field: r.field };
  revalidatePath("/admin/messages");
  revalidatePath(`/admin/messages/${id}`);
  return { ok: r.ok };
}

// Retention policy: only messages already marked as spam can be deleted.
export async function deleteSpam(id: string) {
  const me = await requireAdmin("messages.manage");
  await core.deleteSpam(await db(), me, id);
  revalidatePath("/admin/messages");
  redirect("/admin/messages");
}
