"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth/session";
import * as core from "@/lib/admin/applications";
import { kindPermission, type Kind } from "@/lib/admin/applications";
import { formValues } from "@/lib/submissions";

export type ActionState = { error?: string; field?: string; ok?: string } | undefined;

const base = (kind: Kind) => (kind === "member" ? "/admin/members" : "/admin/volunteers");

function refresh(kind: Kind, id: string) {
  revalidatePath(base(kind));
  revalidatePath(`${base(kind)}/${id}`);
}

// The logic lives in src/lib/admin/applications.ts, shared with the Express API.
export async function decide(kind: Kind, id: string, _prev: ActionState, form: FormData): Promise<ActionState> {
  const me = await requireAdmin(kindPermission[kind]);
  const r = await core.decide(await db(), me, kind, id, formValues(form));
  if ("error" in r) return { error: r.error, field: r.field };
  refresh(kind, id);
  return { ok: r.ok };
}

// Approval and active status are separate: approved people can be active or inactive.
export async function setActive(kind: Kind, id: string, active: boolean) {
  const me = await requireAdmin(kindPermission[kind]);
  await core.setActive(await db(), me, kind, id, active);
  revalidatePath(`${base(kind)}/${id}`);
  revalidatePath(base(kind));
}

export async function editRecord(kind: Kind, id: string, _prev: ActionState, form: FormData): Promise<ActionState> {
  const me = await requireAdmin(kindPermission[kind]);
  const r = await core.editRecord(await db(), me, kind, id, formValues(form));
  if ("error" in r) return { error: r.error, field: r.field };
  refresh(kind, id);
  return { ok: r.ok };
}

export async function deleteRecord(kind: Kind, id: string): Promise<ActionState> {
  const me = await requireAdmin(kindPermission[kind]);
  const r = await core.deleteRecord(await db(), me, kind, id);
  if ("error" in r) return { error: r.error };
  revalidatePath(base(kind));
  redirect(base(kind));
}
