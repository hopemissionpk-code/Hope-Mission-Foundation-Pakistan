"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth/session";
import { saveChapter } from "@/lib/admin/chapters";
import { formValues } from "@/lib/submissions";

export type FormState = { error?: string; field?: string } | undefined;

// The logic lives in src/lib/admin/chapters.ts, shared with the Express API.
async function save(id: string | null, form: FormData): Promise<FormState> {
  // New chapters need central approval rights; chapter admins may only edit their own chapter.
  const me = await requireAdmin(id ? "chapters.manage" : "chapters.approve");
  const r = await saveChapter(await db(), me, id, formValues(form));
  if ("error" in r) return { error: r.error, field: r.field };
  revalidatePath("/admin/chapters");
  revalidatePath("/chapters");
  // New chapters go back to the list; edits stay on the chapter.
  redirect(id ? `/admin/chapters/${r.id}?saved=1` : "/admin/chapters");
}

export async function createChapter(_prev: FormState, form: FormData) {
  return save(null, form);
}

export async function updateChapter(id: string, _prev: FormState, form: FormData) {
  return save(id, form);
}
