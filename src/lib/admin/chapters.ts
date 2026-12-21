import { ObjectId, type Db } from "mongodb";
import { positions } from "../../app/admin/(panel)/chapters/options.ts";
import { can } from "../auth/roles.ts";
import type { Admin } from "../auth/scope.ts";
import { changes, compact } from "../models.ts";
import { chapterSchema } from "../schemas/admin.ts";
import type { FormValues } from "../schemas/public.ts";
import { fail, invalid, writeAudit, type Fail } from "./core.ts";

// Leadership arrives as lead_name_<i> / lead_phone_<i>, one pair per position.
function parse(v: FormValues) {
  const leadership = positions
    .map((position, i) => ({ position, name: String(v[`lead_name_${i}`] ?? "").trim().slice(0, 80), phone: String(v[`lead_phone_${i}`] ?? "").trim().slice(0, 30) }))
    .filter((l) => l.name)
    .map(compact);
  const base = chapterSchema.safeParse({
    ...Object.fromEntries(Object.entries(v).filter(([k]) => !k.startsWith("lead_"))),
    duplicateException: v.duplicateException ?? undefined,
    published: v.published ?? undefined,
  });
  return { base, leadership };
}

// cityLock drives the unique index: present only when this chapter must be the city's only active one.
const cityLock = (c: { city: string; status: string; duplicateException: boolean }) =>
  c.status === "active" && !c.duplicateException ? c.city.toLowerCase().replace(/\s+/g, " ") : undefined;

const dupError = (e: unknown) => ((e as { code?: number }).code === 11000 ? fail("This city already has an active chapter. A Super Admin or Admin can allow an exception.", 409, "city") : null);

// id null creates (callers require chapters.approve); otherwise updates (chapters.manage).
export async function saveChapter(db: Db, me: Admin, id: string | null, v: FormValues): Promise<Fail | { id: string }> {
  // Chapter admins may only edit their own chapter.
  if (id && me.role === "chapter_manager" && String(me.chapterId) !== id) return fail("You can only edit your own chapter.", 403);
  const { base, leadership } = parse(v);
  if (!base.success) return invalid(base.error);
  const data = base.data;
  // Only senior roles may approve a second active chapter in one city.
  const col = db.collection("chapters");
  if (!can(me.role, "settings.manage")) {
    if (data.duplicateException) return fail("Only an Admin or Super Admin can allow a duplicate-city exception.", 403, "duplicateException");
    // The checkbox is hidden for this role, so keep whatever exception was already granted.
    if (id && ObjectId.isValid(id)) data.duplicateException = Boolean((await col.findOne({ _id: new ObjectId(id) }, { projection: { duplicateException: 1 } }))?.duplicateException);
  }
  const lock = cityLock(data);
  const doc = { ...data, leadership, updatedAt: new Date(), updatedBy: me._id };
  let targetId = id;
  try {
    if (id) {
      if (!ObjectId.isValid(id)) return fail("Invalid chapter.", 404);
      const res = await col.updateOne({ _id: new ObjectId(id) }, changes({ ...doc, cityLock: lock }));
      if (!res.matchedCount) return fail("Chapter not found.", 404);
    } else {
      targetId = String((await col.insertOne(compact({ ...doc, cityLock: lock, createdAt: new Date(), createdBy: me._id }))).insertedId);
    }
  } catch (e) {
    return dupError(e) ?? Promise.reject(e);
  }
  await writeAudit(db, me, id ? "chapter.update" : "chapter.create", `chapter:${targetId}`, { name: data.name, status: data.status, leaders: leadership.length, duplicateException: data.duplicateException });
  return { id: targetId! };
}

// Deleting is central only (callers require chapters.approve). People, tasks and requests stay; only their link to the chapter goes.
export async function deleteChapter(db: Db, me: Admin, id: string): Promise<Fail | { ok: string }> {
  const _id = ObjectId.isValid(id) ? new ObjectId(id) : null;
  const c = _id && (await db.collection("chapters").findOne({ _id }, { projection: { name: 1, city: 1 } }));
  if (!c) return fail("Chapter not found.", 404);
  // Unlink first: if this stops halfway, the chapter is still there to delete again.
  await Promise.all(["applications", "tasks", "admins", "chapterRequests"].map((col) => db.collection(col).updateMany({ chapterId: c._id }, { $unset: { chapterId: "" } })));
  await db.collection("chapters").deleteOne({ _id: c._id });
  await writeAudit(db, me, "chapter.delete", `chapter:${id}`, { name: c.name, city: c.city });
  return { ok: "Deleted." };
}
