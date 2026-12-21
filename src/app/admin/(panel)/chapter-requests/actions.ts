"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth/session";
import * as core from "@/lib/admin/chapterRequests";
import { formValues } from "@/lib/submissions";

export type ActionState = { error?: string; field?: string; ok?: string } | undefined;

// The logic lives in src/lib/admin/chapterRequests.ts, shared with the Express API.
export async function decideRequest(id: string, _prev: ActionState, form: FormData): Promise<ActionState> {
  const me = await requireAdmin("chapters.approve");
  const r = await core.decideRequest(await db(), me, id, formValues(form));
  if ("error" in r) return { error: r.error, field: r.field };
  revalidatePath("/admin/chapter-requests");
  revalidatePath(`/admin/chapter-requests/${id}`);
  revalidatePath("/admin/chapters");
  revalidatePath("/chapters");
  return { ok: r.ok };
}

export async function deleteRequest(id: string): Promise<ActionState> {
  const me = await requireAdmin("chapters.approve");
  const r = await core.deleteRequest(await db(), me, id);
  if ("error" in r) return { error: r.error };
  revalidatePath("/admin/chapter-requests");
  redirect("/admin/chapter-requests");
}
