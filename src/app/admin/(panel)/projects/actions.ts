"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { ObjectId } from "mongodb";
import { z } from "zod";
import { db } from "@/lib/db";
import { changes, compact } from "@/lib/models";
import { audit } from "@/lib/audit";
import { requireAdmin } from "@/lib/auth/session";

export type FormState = { error?: string } | undefined;

const statuses = ["planned", "ongoing", "completed", "archived"] as const;
const optInt = z.preprocess((v) => (v === "" || v == null ? undefined : v), z.coerce.number().int().min(0).max(10_000_000_000).optional());
const optDate = z.preprocess((v) => (v === "" || v == null ? undefined : v), z.coerce.date().optional());
const lines = z.string().transform((s) => s.split("\n").map((l) => l.trim()).filter(Boolean));

const projectSchema = z
  .object({
    title: z.string().trim().min(3).max(120),
    slug: z.string().trim().toLowerCase().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "Slug may only use lowercase letters, numbers and dashes."),
    summary: z.string().trim().min(10).max(300),
    description: z.string().trim().max(10_000),
    objectives: lines,
    department: z.string().trim().max(80),
    city: z.string().trim().max(80),
    location: z.string().trim().max(160),
    startDate: optDate,
    endDate: optDate,
    status: z.enum(statuses),
    targetBeneficiaries: optInt,
    actualBeneficiaries: optInt,
    budget: optInt, // whole PKR; integers avoid float rounding
    coverImage: z.union([z.literal(""), z.string().url().max(500)]),
    videoLinks: lines.pipe(z.array(z.string().url()).max(10)),
    featured: z.literal("on").optional().transform(Boolean),
    published: z.literal("on").optional().transform(Boolean),
  })
  .refine((p) => !p.startDate || !p.endDate || p.endDate >= p.startDate, { message: "End date cannot be before start date." });

function parse(form: FormData) {
  return projectSchema.safeParse({ ...Object.fromEntries(form), featured: form.get("featured") ?? undefined, published: form.get("published") ?? undefined });
}

const dupError = (e: unknown) => ((e as { code?: number }).code === 11000 ? { error: "Another project already uses this slug." } : null);

function revalidateProjects() {
  revalidatePath("/admin/projects");
  revalidatePath("/projects");
  revalidatePath("/");
}

export async function createProject(_prev: FormState, form: FormData): Promise<FormState> {
  const me = await requireAdmin("projects.manage");
  const p = parse(form);
  if (!p.success) return { error: p.error.issues[0].message };
  let id: ObjectId;
  try {
    id = (await (await db()).collection("projects").insertOne(compact({ ...p.data, createdAt: new Date(), updatedAt: new Date(), createdBy: me._id }))).insertedId;
  } catch (e) {
    return dupError(e) ?? Promise.reject(e);
  }
  await audit(me, "project.create", `project:${id}`, { title: p.data.title });
  revalidateProjects();
  redirect(`/admin/projects/${id}?saved=1`);
}

export async function updateProject(id: string, _prev: FormState, form: FormData): Promise<FormState> {
  const me = await requireAdmin("projects.manage");
  if (!ObjectId.isValid(id)) return { error: "Invalid project." };
  const p = parse(form);
  if (!p.success) return { error: p.error.issues[0].message };
  const col = (await db()).collection("projects");
  const before = await col.findOne({ _id: new ObjectId(id) });
  if (!before) return { error: "Project not found." };
  try {
    await col.updateOne({ _id: before._id }, changes({ ...p.data, updatedAt: new Date(), updatedBy: me._id }));
  } catch (e) {
    return dupError(e) ?? Promise.reject(e);
  }
  // Record which fields changed, not their full values.
  const changed = Object.keys(p.data).filter((k) => JSON.stringify(before[k]) !== JSON.stringify(p.data[k as keyof typeof p.data]));
  await audit(me, "project.update", `project:${id}`, { changed });
  revalidateProjects();
  redirect(`/admin/projects/${id}?saved=1`);
}

// Hard delete only for unpublished projects with no donations; everything else must be archived.
export async function deleteProject(id: string) {
  const me = await requireAdmin("projects.manage");
  if (!ObjectId.isValid(id)) throw new Error("Invalid project.");
  const d = await db();
  const _id = new ObjectId(id);
  const project = await d.collection("projects").findOne({ _id });
  if (!project) redirect("/admin/projects");
  if (project.published || (await d.collection("donations").countDocuments({ projectId: _id }, { limit: 1 })) > 0) {
    throw new Error("Published projects or projects with donations cannot be deleted. Archive it instead.");
  }
  await d.collection("projects").deleteOne({ _id });
  await audit(me, "project.delete", `project:${id}`, { title: project.title });
  revalidateProjects();
  redirect("/admin/projects");
}
