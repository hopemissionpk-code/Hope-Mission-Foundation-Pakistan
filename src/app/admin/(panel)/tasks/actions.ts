"use server";

import { revalidatePath, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth/session";
import * as core from "@/lib/admin/tasks";
import { formValues } from "@/lib/submissions";

export type ActionState = { error?: string; field?: string; ok?: string } | undefined;

// The rules live in src/lib/admin/tasks.ts; every action re-checks the signed-in admin there.
export async function createTask(_prev: ActionState, form: FormData): Promise<ActionState> {
  const me = await requireAdmin("tasks.use");
  const r = await core.createTask(await db(), me, formValues(form));
  if ("error" in r) return { error: r.error, field: r.field };
  revalidatePath("/admin/tasks");
  updateTag("targets");
  // A public task goes live on the website: the list page shows a pop-up saying so.
  const v = formValues(form);
  redirect(v.public === "on" ? `/admin/tasks?live=${encodeURIComponent(String(v.title ?? "").trim().slice(0, 140))}` : "/admin/tasks");
}

export async function updateTask(id: string, _prev: ActionState, form: FormData): Promise<ActionState> {
  const me = await requireAdmin("tasks.use");
  const r = await core.updateTask(await db(), me, id, formValues(form));
  if ("error" in r) return { error: r.error, field: r.field };
  revalidatePath("/admin/tasks");
  updateTag("targets");
  revalidatePath(`/admin/tasks/${id}`);
  return { ok: r.ok };
}

export async function setTaskStatus(id: string, _prev: ActionState, form: FormData): Promise<ActionState> {
  const me = await requireAdmin("tasks.use");
  const r = await core.setTaskStatus(await db(), me, id, formValues(form));
  if ("error" in r) return { error: r.error, field: r.field };
  revalidatePath("/admin/tasks");
  updateTag("targets");
  revalidatePath(`/admin/tasks/${id}`);
  return { ok: r.ok };
}

export async function commentTask(id: string, _prev: ActionState, form: FormData): Promise<ActionState> {
  const me = await requireAdmin("tasks.use");
  const r = await core.commentTask(await db(), me, id, formValues(form));
  if ("error" in r) return { error: r.error, field: r.field };
  revalidatePath(`/admin/tasks/${id}`);
  return { ok: r.ok };
}

export async function deleteTask(id: string): Promise<ActionState> {
  const me = await requireAdmin("tasks.use");
  const r = await core.deleteTask(await db(), me, id);
  if ("error" in r) return { error: r.error, field: r.field };
  revalidatePath("/admin/tasks");
  updateTag("targets");
  redirect("/admin/tasks");
}
