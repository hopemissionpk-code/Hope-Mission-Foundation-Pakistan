"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { ObjectId } from "mongodb";
import { z } from "zod";
import { db } from "@/lib/db";
import { changes, compact } from "@/lib/models";
import { audit } from "@/lib/audit";
import { requireAdmin } from "@/lib/auth/session";
import { can } from "@/lib/auth/roles";
import { positions, provinces } from "./options";

export type FormState = { error?: string } | undefined;

const chapterSchema = z.object({
  name: z.string().trim().min(3).max(120),
  city: z.string().trim().min(2).max(80),
  province: z.enum(provinces),
  address: z.string().trim().max(300),
  phone: z.string().trim().max(30),
  email: z.union([z.literal(""), z.string().trim().email()]),
  establishedAt: z.preprocess((v) => (v === "" ? undefined : v), z.coerce.date().optional()),
  status: z.enum(["active", "inactive"]),
  duplicateException: z.literal("on").optional().transform(Boolean),
  published: z.literal("on").optional().transform(Boolean),
});

function parse(form: FormData) {
  const leadership = positions
    .map((position, i) => ({ position, name: String(form.get(`lead_name_${i}`) ?? "").trim().slice(0, 80), phone: String(form.get(`lead_phone_${i}`) ?? "").trim().slice(0, 30) }))
    .filter((l) => l.name)
    .map(compact);
  const base = chapterSchema.safeParse({
    ...Object.fromEntries([...form].filter(([k]) => !k.startsWith("lead_"))),
    duplicateException: form.get("duplicateException") ?? undefined,
    published: form.get("published") ?? undefined,
  });
  return { base, leadership };
}

// cityLock drives the unique index: present only when this chapter must be the city's only active one.
const cityLock = (c: { city: string; status: string; duplicateException: boolean }) =>
  c.status === "active" && !c.duplicateException ? c.city.toLowerCase().replace(/\s+/g, " ") : undefined;

const dupError = (e: unknown) => ((e as { code?: number }).code === 11000 ? { error: "This city already has an active chapter. A Super Admin or Admin can allow an exception." } : null);

function revalidateChapters() {
  revalidatePath("/admin/chapters");
  revalidatePath("/chapters");
}

async function save(id: string | null, form: FormData): Promise<FormState> {
  // New chapters need central approval rights; chapter admins may only edit their own chapter.
  const me = await requireAdmin(id ? "chapters.manage" : "chapters.approve");
  if (id && me.role === "chapter_manager" && String(me.chapterId) !== id) return { error: "You can only edit your own chapter." };
  const { base, leadership } = parse(form);
  if (!base.success) return { error: base.error.issues[0].message };
  const data = base.data;
  // Only senior roles may approve a second active chapter in one city.
  const col = (await db()).collection("chapters");
  if (!can(me.role, "settings.manage")) {
    if (data.duplicateException) return { error: "Only an Admin or Super Admin can allow a duplicate-city exception." };
    // The checkbox is hidden for this role, so keep whatever exception was already granted.
    if (id && ObjectId.isValid(id)) data.duplicateException = Boolean((await col.findOne({ _id: new ObjectId(id) }, { projection: { duplicateException: 1 } }))?.duplicateException);
  }
  const lock = cityLock(data);
  const doc = { ...data, leadership, updatedAt: new Date(), updatedBy: me._id };
  let targetId = id;
  try {
    if (id) {
      if (!ObjectId.isValid(id)) return { error: "Invalid chapter." };
      const res = await col.updateOne({ _id: new ObjectId(id) }, changes({ ...doc, cityLock: lock }));
      if (!res.matchedCount) return { error: "Chapter not found." };
    } else {
      targetId = String((await col.insertOne(compact({ ...doc, cityLock: lock, createdAt: new Date(), createdBy: me._id }))).insertedId);
    }
  } catch (e) {
    return dupError(e) ?? Promise.reject(e);
  }
  await audit(me, id ? "chapter.update" : "chapter.create", `chapter:${targetId}`, { name: data.name, status: data.status, leaders: leadership.length, duplicateException: data.duplicateException });
  revalidateChapters();
  redirect(`/admin/chapters/${targetId}?saved=1`);
}

export async function createChapter(_prev: FormState, form: FormData) {
  return save(null, form);
}

export async function updateChapter(id: string, _prev: FormState, form: FormData) {
  return save(id, form);
}
