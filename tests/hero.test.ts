import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { ObjectId } from "mongodb";
import sharp from "sharp";
import type { Admin } from "../src/lib/auth/scope.ts";
import { publicHeroPhotos, updateHeroPhoto } from "../src/lib/admin/hero.ts";
import { applyModels } from "../src/lib/models.ts";
import { testDb } from "./test-db.ts";

let t: Awaited<ReturnType<typeof testDb>>;
before(async () => applyModels((t = await testDb("hero")).db));
after(() => t?.stop());

const me = { _id: new ObjectId(), email: "c@x.pk", name: "C", role: "content_manager", active: true } as Admin;
const jpeg = async (r: number) => `data:image/jpeg;base64,${(await sharp({ create: { width: 8, height: 8, channels: 3, background: { r, g: 80, b: 60 } } }).jpeg().toBuffer()).toString("base64")}`;

test("hero photo: upload, replace and reset one slide; old uploads are deleted, bad input is refused", async () => {
  const images = () => t.db.collection("images").countDocuments();
  assert.ok("ok" in (await updateHeroPhoto(t.db, me, "welcome", { photoData: await jpeg(20) })));
  const one = (await publicHeroPhotos(t.db)).welcome;
  assert.match(one, /^\/api\/images\/[0-9a-f]{24}$/);

  assert.ok("error" in (await updateHeroPhoto(t.db, me, "welcome", { photoData: "" })), "nothing chosen");
  assert.ok("error" in (await updateHeroPhoto(t.db, me, "nope", { photoData: await jpeg(20) })), "unknown slide");
  assert.deepEqual(await publicHeroPhotos(t.db), { welcome: one });

  await updateHeroPhoto(t.db, me, "welcome", { photoData: await jpeg(200) });
  assert.notEqual((await publicHeroPhotos(t.db)).welcome, one);
  assert.equal(await images(), 1);

  assert.ok("ok" in (await updateHeroPhoto(t.db, me, "welcome", { removePhoto: "on" })));
  assert.deepEqual(await publicHeroPhotos(t.db), {});
  assert.equal(await images(), 0);
});
