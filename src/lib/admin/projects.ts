// Projects shown on the public website, managed at /admin/projects.
import { ObjectId, type Db } from "mongodb";
import type { Admin } from "../auth/scope.ts";
import { defaultProjects, donationCauses } from "../content.ts";
import { changes, compact } from "../models.ts";
import { projectSchema } from "../schemas/admin.ts";
import type { FormValues } from "../schemas/public.ts";
import { slugify } from "../slug.ts";
import { fail, invalid, writeAudit, type Fail } from "./core.ts";
import { removePhoto, savePhoto } from "./photos.ts";

// What visitors can see and donate to.
export const liveProject = { published: true, status: { $ne: "archived" } };

// Copies the site's original projects into the database once; the marker keeps deleted ones from coming back.
export async function seedProjects(db: Db) {
  const counters = db.collection<{ _id: string }>("counters");
  if (await counters.findOne({ _id: "projectsSeeded" })) return;
  const now = Date.now();
  await db.collection("projects").bulkWrite(defaultProjects.map(({ slug, title, text, details, photo, goal, raised }, i) => ({
    updateOne: {
      filter: { slug },
      // createdAt is a step apart because the website lists projects in that order.
      update: { $setOnInsert: { title, summary: text, description: details.join("\n\n"), photo, goal, raised, status: "ongoing", published: true, createdAt: new Date(now + i), updatedAt: new Date(now) } },
      upsert: true,
    },
  })));
  await counters.updateOne({ _id: "projectsSeeded" }, { $set: { at: new Date() } }, { upsert: true });
}

// Oldest first, so a new project joins the end of the list. Only the fields visitors may see.
export async function publicProjects(db: Db) {
  const rows = await db.collection("projects").find(liveProject).sort({ createdAt: 1 }).toArray();
  return rows.map((p) => ({
    slug: p.slug as string, title: p.title as string, text: p.summary as string, photo: p.photo as string | undefined,
    location: p.location as string | undefined, status: p.status as string, goal: (p.goal ?? 0) as number, raised: (p.raised ?? 0) as number,
    details: String(p.description ?? "").split("\n").map((l) => l.trim()).filter(Boolean),
  }));
}

// The slug is never typed: it comes from the title on create and then stays fixed so shared links keep working.
const parse = (v: FormValues, slug: string) => projectSchema.safeParse({ description: "", location: "", ...v, slug });

async function uniqueSlug(db: Db, title: string) {
  const base = slugify(title);
  const rows = await db.collection("projects").find({ slug: { $regex: `^${base}(-\\d+)?$` } }, { projection: { slug: 1 } }).toArray();
  const taken = new Set([...donationCauses, ...rows].map((p) => p.slug));
  let slug = base;
  for (let n = 2; taken.has(slug); n++) slug = `${base}-${n}`;
  return slug;
}

export async function createProject(db: Db, me: Admin, v: FormValues): Promise<Fail | { id: string }> {
  const p = parse(v, await uniqueSlug(db, String(v.title ?? "")));
  if (!p.success) return invalid(p.error);
  const { photoData, removePhoto: _, ...data } = p.data;
  const photo = await savePhoto(db, "projects", photoData);
  if (typeof photo === "object") return photo;
  const now = new Date();
  try {
    const { insertedId } = await db.collection("projects").insertOne(compact({ ...data, photo, createdAt: now, updatedAt: now, createdBy: me._id }));
    await writeAudit(db, me, "project.create", `project:${insertedId}`, { title: data.title });
    return { id: String(insertedId) };
  } catch (e) {
    await removePhoto(db, photo);
    if ((e as { code?: number }).code === 11000) return fail("Another project was just created with this title. Try again.", 409, "title");
    throw e;
  }
}

export async function updateProject(db: Db, me: Admin, id: string, v: FormValues): Promise<Fail | { ok: string }> {
  const col = db.collection("projects");
  const before = ObjectId.isValid(id) && (await col.findOne({ _id: new ObjectId(id) }));
  if (!before) return fail("Project not found.", 404);
  const p = parse(v, before.slug);
  if (!p.success) return invalid(p.error);
  const { photoData, removePhoto: remove, ...data } = p.data;
  const newPhoto = await savePhoto(db, "projects", photoData);
  if (typeof newPhoto === "object") return newPhoto;
  const next = { ...data, photo: newPhoto ?? (remove === "on" ? undefined : before.photo) };
  const res = await col.updateOne({ _id: before._id }, changes({ ...next, updatedAt: new Date(), updatedBy: me._id }));
  if (!res.matchedCount) {
    await removePhoto(db, newPhoto);
    return fail("Project not found.", 404);
  }
  // The old upload is no longer used once replaced or removed.
  if (next.photo !== before.photo) await removePhoto(db, before.photo);
  // Record which fields changed, not their full values.
  const changed = Object.entries(next).filter(([k, val]) => (before[k] ?? "") !== (val ?? "")).map(([k]) => k);
  await writeAudit(db, me, "project.update", `project:${id}`, { changed });
  return { ok: "Saved." };
}

// Donations keep their own copy of the project's title, so receipts and totals are not affected.
export async function deleteProject(db: Db, me: Admin, id: string): Promise<Fail | { ok: string }> {
  const p = ObjectId.isValid(id) && (await db.collection("projects").findOneAndDelete({ _id: new ObjectId(id) }));
  if (!p) return fail("Project not found.", 404);
  await removePhoto(db, p.photo);
  await writeAudit(db, me, "project.delete", `project:${id}`, { title: p.title });
  return { ok: "Deleted." };
}
