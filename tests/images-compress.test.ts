import { test } from "node:test";
import assert from "node:assert/strict";
import sharp from "sharp";
import { compressToWebp, MAX_IMAGE_BYTES, MIN_IMAGE_BYTES } from "../src/lib/images.ts";

// A detailed photo-like JPEG (random noise compresses badly, like a real camera photo).
async function noisyJpeg(w: number, h: number) {
  const raw = Buffer.alloc(w * h * 3);
  for (let i = 0; i < raw.length; i++) raw[i] = (i * 2654435761) >>> 24 ^ (i % w);
  return sharp(raw, { raw: { width: w, height: h, channels: 3 } }).jpeg({ quality: 95 }).toBuffer();
}

test("a large detailed photo becomes WebP within 90-150 KB", async () => {
  const input = await noisyJpeg(3000, 2000);
  assert.ok(input.length > MAX_IMAGE_BYTES * 3, `input ${input.length}`);
  const out = await compressToWebp(input);
  assert.equal((await sharp(out).metadata()).format, "webp");
  assert.ok(out.length <= MAX_IMAGE_BYTES, `out ${out.length}`);
  assert.ok(out.length >= MIN_IMAGE_BYTES, `out ${out.length} should use the budget, not over-compress`);
  const { width, height } = await sharp(out).metadata();
  assert.ok(Math.max(width!, height!) <= 1600);
});

test("a small simple image stays small (never padded or enlarged) and is WebP", async () => {
  const input = await sharp({ create: { width: 200, height: 100, channels: 3, background: "#00703c" } }).jpeg().toBuffer();
  const out = await compressToWebp(input);
  assert.equal((await sharp(out).metadata()).format, "webp");
  assert.equal((await sharp(out).metadata()).width, 200);
  assert.ok(out.length < MIN_IMAGE_BYTES);
});

test("location and other metadata are stripped", async () => {
  const input = await sharp({ create: { width: 400, height: 300, channels: 3, background: "#123456" } }).withMetadata({ exif: { IFD0: { Copyright: "secret-location" } } }).jpeg().toBuffer();
  const out = await compressToWebp(input);
  assert.equal((await sharp(out).metadata()).exif, undefined);
});

test("garbage bytes are rejected", async () => {
  await assert.rejects(compressToWebp(Buffer.from([0xff, 0xd8, 0xff, 1, 2, 3])));
});
