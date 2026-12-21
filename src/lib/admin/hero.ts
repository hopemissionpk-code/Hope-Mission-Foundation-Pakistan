// Photos chosen for the home page hero slides, managed at /admin/hero. A slide without one shows its original photo.
import type { Db } from "mongodb";
import type { Admin } from "../auth/scope.ts";
import { heroPhotoSchema } from "../schemas/admin.ts";
import type { FormValues } from "../schemas/public.ts";
import { fail, invalid, writeAudit, type Fail } from "./core.ts";
import { removePhoto, savePhoto } from "./photos.ts";

type HeroPhoto = { _id: string; photo: string; updatedAt: Date };

export async function publicHeroPhotos(db: Db): Promise<Record<string, string>> {
  const rows = await db.collection<HeroPhoto>("heroPhotos").find().toArray();
  return Object.fromEntries(rows.map((r) => [r._id, r.photo]));
}

export async function updateHeroPhoto(db: Db, me: Admin, key: string, v: FormValues): Promise<Fail | { ok: string }> {
  const p = heroPhotoSchema.safeParse({ ...v, key });
  if (!p.success) return invalid(p.error);
  const col = db.collection<HeroPhoto>("heroPhotos");
  const photo = await savePhoto(db, "hero", p.data.photoData);
  if (typeof photo === "object") return photo;
  if (!photo && p.data.removePhoto !== "on") return fail("Choose a photo first.");
  const _id = p.data.key;
  let before: HeroPhoto | null;
  try {
    before = photo ? await col.findOneAndUpdate({ _id }, { $set: { photo, updatedAt: new Date() } }, { upsert: true }) : await col.findOneAndDelete({ _id });
  } catch (e) {
    await removePhoto(db, photo);
    throw e;
  }
  // The old upload is no longer used once replaced or removed.
  await removePhoto(db, before?.photo);
  await writeAudit(db, me, photo ? "hero.photo.update" : "hero.photo.reset", `hero:${_id}`);
  return { ok: "Saved." };
}
