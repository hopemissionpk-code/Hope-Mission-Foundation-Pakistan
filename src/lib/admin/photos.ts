// Photos uploaded from admin forms (task cards, projects, home page slides).
import { Binary, ObjectId, type Db } from "mongodb";
import { compressToWebp } from "../images.ts";
import { deleteImage, putImage, storageEnabled } from "../storage.ts";
import { fail, type Fail } from "./core.ts";

// Saves an uploaded photo and returns its URL. Undefined: no new photo. A Fail: not a real JPEG.
// Re-encoded to WebP (90-150 KB) by sharp, which also drops any non-image content. Stored in Supabase
// Storage when configured, otherwise in MongoDB.
export async function savePhoto(db: Db, folder: "tasks" | "projects" | "hero", dataUrl?: string): Promise<Fail | string | undefined> {
  if (!dataUrl) return undefined;
  const bytes = Buffer.from(dataUrl.slice(dataUrl.indexOf(",") + 1), "base64");
  if (bytes[0] !== 0xff || bytes[1] !== 0xd8 || bytes[2] !== 0xff) return fail("Photo must be a JPEG image.");
  let webp: Buffer;
  try {
    webp = await compressToWebp(bytes);
  } catch {
    return fail("That photo could not be read. Try another image.");
  }
  if (storageEnabled()) return putImage(webp, folder);
  const { insertedId } = await db.collection("images").insertOne({ data: new Binary(webp), type: "image/webp", createdAt: new Date() });
  return `/api/images/${insertedId}`;
}
const uploaded = (photo?: string) => photo?.match(/^\/api\/images\/([0-9a-f]{24})$/)?.[1];
// Removes a photo this app stored, wherever it lives.
export async function removePhoto(db: Db, photo?: string) {
  if (!photo) return;
  if (uploaded(photo)) await db.collection("images").deleteOne({ _id: new ObjectId(uploaded(photo)) });
  else await deleteImage(photo);
}
