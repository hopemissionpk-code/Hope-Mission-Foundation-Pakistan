"use server";

import { revalidatePath } from "next/cache";
import { ObjectId } from "mongodb";
import { z } from "zod";
import { db } from "@/lib/db";
import { changes, compact } from "@/lib/models";
import { audit } from "@/lib/audit";
import { hashPassword } from "@/lib/auth/password";
import { requireAdmin } from "@/lib/auth/session";
import { roles } from "@/lib/auth/roles";

export type FormState = { error?: string; ok?: string } | undefined;

const createSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().toLowerCase().email(),
  role: z.enum(roles),
  password: z.string().min(12, "Temporary password must be at least 12 characters.").max(200),
  chapterId: z.string(),
});

// Only chapter admins carry a chapter; the id must be a real chapter.
async function resolveChapter(role: string, chapterId: string) {
  if (role !== "chapter_manager" || !chapterId) return undefined;
  if (!ObjectId.isValid(chapterId)) throw new Error("Invalid chapter.");
  const c = await (await db()).collection("chapters").findOne({ _id: new ObjectId(chapterId) }, { projection: { _id: 1 } });
  if (!c) throw new Error("Chapter not found.");
  return c._id;
}

export async function createAdmin(_prev: FormState, form: FormData): Promise<FormState> {
  const me = await requireAdmin("admins.manage");
  const parsed = createSchema.safeParse({ chapterId: "", ...Object.fromEntries(form) });
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const { password, chapterId, ...rest } = parsed.data;
  try {
    await (await db()).collection("admins").insertOne(compact({ ...rest, chapterId: await resolveChapter(rest.role, chapterId), passwordHash: await hashPassword(password), active: true, createdAt: new Date(), createdBy: me._id }));
  } catch (e) {
    if ((e as { code?: number }).code === 11000) return { error: "An admin with this email already exists." };
    throw e;
  }
  await audit(me, "admin.create", rest.email, { role: rest.role });
  revalidatePath("/admin/users");
  return { ok: `Created ${rest.email}. Share the temporary password privately.` };
}

const updateSchema = z.object({ id: z.string().refine(ObjectId.isValid), role: z.enum(roles), active: z.enum(["true", "false"]), chapterId: z.string() });

export async function updateAdmin(form: FormData) {
  const me = await requireAdmin("admins.manage");
  const { id, role, active, chapterId: chapterInput } = updateSchema.parse({ chapterId: "", ...Object.fromEntries(form) });
  const chapterId = await resolveChapter(role, chapterInput);
  const _id = new ObjectId(id);
  if (_id.equals(me._id)) throw new Error("You cannot change your own role or status.");

  const d = await db();
  const target = await d.collection("admins").findOne({ _id });
  if (!target) throw new Error("Admin not found.");
  await d.collection("admins").updateOne({ _id }, changes({ role, active: active === "true", chapterId }));
  // Deactivation ends existing sessions immediately.
  if (active === "false") await d.collection("sessions").deleteMany({ adminId: _id });
  await audit(me, "admin.update", target.email, { from: { role: target.role, active: target.active }, to: { role, active: active === "true", chapterId } });
  revalidatePath("/admin/users");
}
