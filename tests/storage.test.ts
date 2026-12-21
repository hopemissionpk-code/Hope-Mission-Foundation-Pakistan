import { afterEach, beforeEach, test } from "node:test";
import assert from "node:assert/strict";
import { deleteImage, isStoredImage, putImage, storageEnabled } from "../src/lib/storage.ts";

const BASE = "https://abc.supabase.co";
const calls: { url: string; init: RequestInit }[] = [];
const realFetch = globalThis.fetch;
beforeEach(() => {
  Object.assign(process.env, { NEXT_PUBLIC_SUPABASE_URL: `${BASE}/`, SUPABASE_SECRET_KEY: "sb_secret_test", SUPABASE_BUCKET: "media" });
  calls.length = 0;
  globalThis.fetch = (async (url: string, init: RequestInit) => { calls.push({ url, init }); return new Response("{}", { status: 200 }); }) as typeof fetch;
});
afterEach(() => { globalThis.fetch = realFetch; delete process.env.SUPABASE_SECRET_KEY; delete process.env.SUPABASE_BUCKET; });

test("uploads WebP under a random server-chosen name and returns the public URL", async () => {
  const url = await putImage(Buffer.from("webp"), "tasks");
  assert.match(url, /^https:\/\/abc\.supabase\.co\/storage\/v1\/object\/public\/media\/tasks\/[0-9a-f-]{36}\.webp$/);
  assert.equal(calls[0].url, url.replace("/object/public/", "/object/"));
  const h = calls[0].init.headers as Record<string, string>;
  assert.equal(h["content-type"], "image/webp");
  assert.equal(h.apikey, "sb_secret_test");
  assert.equal(h.authorization, undefined, "new-style keys are not sent as a bearer token");
  assert.equal(h["x-upsert"], "false");
  assert.ok(isStoredImage(url));
});

test("a failed upload throws without echoing the response", async () => {
  globalThis.fetch = (async () => new Response("details", { status: 403 })) as unknown as typeof fetch;
  await assert.rejects(putImage(Buffer.from("x"), "tasks"), /HTTP 403/);
});

test("deletes only images this app uploaded", async () => {
  const mine = `${BASE}/storage/v1/object/public/media/tasks/${"0".repeat(8)}-0000-4000-8000-${"0".repeat(12)}.webp`;
  await deleteImage(mine);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].init.method, "DELETE");
  for (const other of ["https://evil.example/x.webp", `${BASE}/storage/v1/object/public/media/../secret`, `${BASE}/storage/v1/object/public/other/tasks/a.webp`, "/api/images/abc"]) await deleteImage(other);
  assert.equal(calls.length, 1, "nothing else deleted");
});

test("a bucket name with spaces is URL-encoded", async () => {
  process.env.SUPABASE_BUCKET = "Hope Mission Foundation Pakistan";
  const url = await putImage(Buffer.from("x"), "tasks");
  assert.match(url, /\/public\/Hope%20Mission%20Foundation%20Pakistan\/tasks\//);
  assert.match(calls[0].url, /\/object\/Hope%20Mission%20Foundation%20Pakistan\/tasks\//);
  await deleteImage(url);
  assert.equal(calls.length, 2, "its own upload can still be deleted");
});

test("off unless fully configured", () => {
  delete process.env.SUPABASE_BUCKET;
  assert.equal(storageEnabled(), false);
});
