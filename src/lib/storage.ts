// Supabase Storage over its REST API (no extra dependency). Server-only: uses the secret key.
// Off unless NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SECRET_KEY and SUPABASE_BUCKET are all set; callers then
// fall back to storing images in MongoDB.
import { randomUUID } from "node:crypto";

function config() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.replace(/\/+$/, "");
  const key = process.env.SUPABASE_SECRET_KEY;
  const bucket = process.env.SUPABASE_BUCKET;
  // The bucket name may contain spaces ("Hope Mission Foundation Pakistan"), so it is always URL-encoded.
  return url && key && bucket ? { url, key, bucket: encodeURIComponent(bucket) } : null;
}
export const storageEnabled = () => config() !== null;

// New-style keys (sb_secret_...) go only in apikey; legacy service_role JWTs also as the bearer token.
const headers = (key: string): Record<string, string> => (key.startsWith("eyJ") ? { apikey: key, authorization: `Bearer ${key}` } : { apikey: key });
const publicPrefix = (c: NonNullable<ReturnType<typeof config>>) => `${c.url}/storage/v1/object/public/${c.bucket}/`;

// Uploads a WebP under a random name the visitor never chooses; returns its public URL.
export async function putImage(bytes: Buffer, folder: string): Promise<string> {
  const c = config();
  if (!c) throw new Error("Supabase storage is not configured");
  const path = `${folder}/${randomUUID()}.webp`;
  const res = await fetch(`${c.url}/storage/v1/object/${c.bucket}/${path}`, {
    method: "POST",
    headers: { ...headers(c.key), "content-type": "image/webp", "cache-control": "31536000", "x-upsert": "false" },
    body: new Uint8Array(bytes),
  });
  if (!res.ok) throw new Error(`Image upload failed (HTTP ${res.status})`); // body may echo details; not logged
  return publicPrefix(c) + path;
}

// Deletes an image this app uploaded; anything else (other hosts, odd paths) is left alone.
export async function deleteImage(url: string) {
  const c = config();
  if (!c || !url.startsWith(publicPrefix(c))) return;
  const path = url.slice(publicPrefix(c).length);
  if (!/^[a-z-]+\/[0-9a-f-]{36}\.webp$/.test(path)) return;
  await fetch(`${c.url}/storage/v1/object/${c.bucket}/${path}`, { method: "DELETE", headers: headers(c.key) }).catch(() => {});
}

export const isStoredImage = (url?: string) => {
  const c = config();
  return Boolean(c && url?.startsWith(publicPrefix(c)));
};
