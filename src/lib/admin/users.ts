import { ObjectId, type Db } from "mongodb";
import { hashPassword } from "../auth/password.ts";
import type { Admin } from "../auth/scope.ts";
import { changes, compact } from "../models.ts";
import { adminCreateSchema, adminUpdateSchema } from "../schemas/admin.ts";
import type { FormValues } from "../schemas/public.ts";
import { AdminError, fail, invalid, writeAudit, type Fail } from "./core.ts";

// Only chapter admins carry a chapter; the id must be a real chapter.
async function resolveChapter(db: Db, role: string, chapterId: string) {
  if (role !== "chapter_manager" || !chapterId) return undefined;
  if (!ObjectId.isValid(chapterId)) throw new AdminError("Invalid chapter.");
  const c = await db.collection("chapters").findOne({ _id: new ObjectId(chapterId) }, { projection: { _id: 1 } });
  if (!c) throw new AdminError("Chapter not found.", 404);
  return c._id;
}

export async function createAdmin(db: Db, me: Admin, v: FormValues): Promise<Fail | { ok: string }> {
  const parsed = adminCreateSchema.safeParse({ chapterId: "", ...v });
  if (!parsed.success) return invalid(parsed.error);
  const { password, chapterId, ...rest } = parsed.data;
  try {
    await db.collection("admins").insertOne(compact({ ...rest, chapterId: await resolveChapter(db, rest.role, chapterId), passwordHash: await hashPassword(password), active: true, createdAt: new Date(), createdBy: me._id }));
  } catch (e) {
    if ((e as { code?: number }).code === 11000) return fail("An admin with this email already exists.", 409, "email");
    throw e;
  }
  await writeAudit(db, me, "admin.create", rest.email, { role: rest.role });
  return { ok: `Created ${rest.email}. Share the temporary password privately.` };
}

// Throws on any failure, as the users page has always done (plain form, no error state).
export async function updateAdmin(db: Db, me: Admin, v: FormValues) {
  const { id, name, role, active, chapterId: chapterInput } = adminUpdateSchema.parse({ chapterId: "", ...v });
  const chapterId = await resolveChapter(db, role, chapterInput);
  const _id = new ObjectId(id);
  if (_id.equals(me._id)) throw new AdminError("You cannot change your own role or status.", 403);

  const target = await db.collection("admins").findOne({ _id });
  if (!target) throw new AdminError("Admin not found.", 404);
  await db.collection("admins").updateOne({ _id }, changes({ role, active: active === "true", chapterId, ...(name && { name }) }));
  // Deactivation ends existing sessions immediately.
  if (active === "false") await db.collection("sessions").deleteMany({ adminId: _id });
  await writeAudit(db, me, "admin.update", target.email, { from: { role: target.role, active: target.active }, to: { role, active: active === "true", chapterId } });
}

export async function deleteAdmin(db: Db, me: Admin, id: string): Promise<Fail | { ok: string }> {
  if (!ObjectId.isValid(id)) return fail("Admin not found.", 404);
  const _id = new ObjectId(id);
  // Also guarantees one super admin always remains.
  if (_id.equals(me._id)) return fail("You cannot delete your own account.", 403);
  const a = await db.collection("admins").findOneAndDelete({ _id });
  if (!a) return fail("Admin not found.", 404);
  await db.collection("sessions").deleteMany({ adminId: _id });
  await writeAudit(db, me, "admin.delete", a.email, { role: a.role });
  return { ok: "Deleted." };
}
