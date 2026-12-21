"use server";

import { revalidatePath, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth/session";
import * as core from "@/lib/admin/projects";
import { formValues } from "@/lib/submissions";

export type FormState = { error?: string; field?: string; ok?: string } | undefined;

// Every public page reads projects through the "projects" cache tag.
function refresh() {
  revalidatePath("/admin/projects");
  updateTag("projects");
}

// The logic lives in src/lib/admin/projects.ts, shared with the Express API.
export async function createProject(_prev: FormState, form: FormData): Promise<FormState> {
  const me = await requireAdmin("projects.manage");
  const r = await core.createProject(await db(), me, formValues(form));
  if ("error" in r) return { error: r.error, field: r.field };
  refresh();
  redirect("/admin/projects");
}

export async function updateProject(id: string, _prev: FormState, form: FormData): Promise<FormState> {
  const me = await requireAdmin("projects.manage");
  const r = await core.updateProject(await db(), me, id, formValues(form));
  if ("error" in r) return { error: r.error, field: r.field };
  refresh();
  revalidatePath(`/admin/projects/${id}`);
  return { ok: r.ok };
}

export async function deleteProject(id: string): Promise<FormState> {
  const me = await requireAdmin("projects.manage");
  const r = await core.deleteProject(await db(), me, id);
  if ("error" in r) return { error: r.error };
  refresh();
  redirect("/admin/projects");
}
