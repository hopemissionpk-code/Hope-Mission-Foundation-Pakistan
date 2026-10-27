"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth/session";
import * as core from "@/lib/admin/projects";
import { formValues } from "@/lib/submissions";

export type FormState = { error?: string; field?: string } | undefined;

function revalidateProjects() {
  revalidatePath("/admin/projects");
  revalidatePath("/projects");
  revalidatePath("/");
}

// The logic lives in src/lib/admin/projects.ts, shared with the Express API.
export async function createProject(_prev: FormState, form: FormData): Promise<FormState> {
  const me = await requireAdmin("projects.manage");
  const r = await core.createProject(await db(), me, formValues(form));
  if ("error" in r) return { error: r.error, field: r.field };
  revalidateProjects();
  redirect("/admin/projects");
}

export async function updateProject(id: string, _prev: FormState, form: FormData): Promise<FormState> {
  const me = await requireAdmin("projects.manage");
  const r = await core.updateProject(await db(), me, id, formValues(form));
  if ("error" in r) return { error: r.error, field: r.field };
  revalidateProjects();
  redirect(`/admin/projects/${id}?saved=1`);
}

// Hard delete only for unpublished projects with no donations; everything else must be archived.
export async function deleteProject(id: string) {
  const me = await requireAdmin("projects.manage");
  if (!(await core.deleteProject(await db(), me, id))) redirect("/admin/projects");
  revalidateProjects();
  redirect("/admin/projects");
}
