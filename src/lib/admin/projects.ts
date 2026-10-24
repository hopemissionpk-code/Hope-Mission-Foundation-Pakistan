import { ObjectId, type Db } from "mongodb";
import type { Admin } from "../auth/scope.ts";
import { changes, compact } from "../models.ts";
import { projectSchema } from "../schemas/admin.ts";
import type { FormValues } from "../schemas/public.ts";
import { AdminError, fail, writeAudit, type Fail } from "./core.ts";

const parse = (v: FormValues) => projectSchema.safeParse({ ...v, featured: v.featured ?? undefined, published: v.published ?? undefined });

const dupError = (e: unknown) => ((e as { code?: number }).code === 11000 ? fail("Another project already uses this slug.", 409) : null);

export async function createProject(db: Db, me: Admin, v: FormValues): Promise<Fail | { id: string }> {
  const p = parse(v);
  if (!p.success) return fail(p.error.issues[0].message);
  let id: ObjectId;
  try {
    id = (await db.collection("projects").insertOne(compact({ ...p.data, createdAt: new Date(), updatedAt: new Date(), createdBy: me._id }))).insertedId;
  } catch (e) {
    return dupError(e) ?? Promise.reject(e);
  }
  await writeAudit(db, me, "project.create", `project:${id}`, { title: p.data.title });
  return { id: String(id) };
}

export async function updateProject(db: Db, me: Admin, id: string, v: FormValues): Promise<Fail | { id: string }> {
  if (!ObjectId.isValid(id)) return fail("Invalid project.", 404);
  const p = parse(v);
  if (!p.success) return fail(p.error.issues[0].message);
  const col = db.collection("projects");
  const before = await col.findOne({ _id: new ObjectId(id) });
  if (!before) return fail("Project not found.", 404);
  try {
    await col.updateOne({ _id: before._id }, changes({ ...p.data, updatedAt: new Date(), updatedBy: me._id }));
  } catch (e) {
    return dupError(e) ?? Promise.reject(e);
  }
  // Record which fields changed, not their full values.
  const changed = Object.keys(p.data).filter((k) => JSON.stringify(before[k]) !== JSON.stringify(p.data[k as keyof typeof p.data]));
  await writeAudit(db, me, "project.update", `project:${id}`, { changed });
  return { id };
}

// Hard delete only for unpublished projects with no donations; everything else must be archived.
// Returns false when the project does not exist (the admin page then just goes back to the list).
export async function deleteProject(db: Db, me: Admin, id: string): Promise<boolean> {
  if (!ObjectId.isValid(id)) throw new AdminError("Invalid project.", 404);
  const _id = new ObjectId(id);
  const project = await db.collection("projects").findOne({ _id });
  if (!project) return false;
  if (project.published || (await db.collection("donations").countDocuments({ projectId: _id }, { limit: 1 })) > 0) {
    throw new AdminError("Published projects or projects with donations cannot be deleted. Archive it instead.", 409);
  }
  await db.collection("projects").deleteOne({ _id });
  await writeAudit(db, me, "project.delete", `project:${id}`, { title: project.title });
  return true;
}
