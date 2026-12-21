"use server";

import { revalidatePath, updateTag } from "next/cache";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth/session";
import * as core from "@/lib/admin/hero";
import { formValues } from "@/lib/submissions";

export type FormState = { error?: string; field?: string; ok?: string } | undefined;

export async function updateHeroPhoto(key: string, _prev: FormState, form: FormData): Promise<FormState> {
  const me = await requireAdmin("content.manage");
  const r = await core.updateHeroPhoto(await db(), me, key, formValues(form));
  if ("error" in r) return { error: r.error, field: r.field };
  updateTag("hero");
  revalidatePath("/admin/hero");
  return { ok: r.ok };
}
