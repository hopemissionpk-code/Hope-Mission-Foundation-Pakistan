// The /api/images/[id] route that serves photos uploaded from the admin panel.
import { after, before, describe, test } from "node:test";
import assert from "node:assert/strict";
import { register } from "node:module";
import { Binary, ObjectId } from "mongodb";
import { testDb } from "./test-db.ts";
import { hooksUrl } from "./stubs/alias-hooks.ts";

register(hooksUrl);
const { setDb } = await import("./stubs/db.ts");
const { GET } = await import("../src/app/api/images/[id]/route.ts");

let t: Awaited<ReturnType<typeof testDb>>;
before(async () => {
  t = await testDb("images");
  setDb(t.db);
});
after(async () => {
  setDb(null);
  await t?.stop();
});

const get = (id: string) => GET(new Request(`http://x/api/images/${id}`), { params: Promise.resolve({ id }) } as never);

describe("GET /api/images/[id]", () => {
  test("serves the stored bytes as a long-cached JPEG", async () => {
    const bytes = Buffer.from([0xff, 0xd8, 0xff, 1, 2, 3]);
    const { insertedId } = await t.db.collection("images").insertOne({ data: new Binary(bytes), type: "image/jpeg", createdAt: new Date() });
    const res = await get(String(insertedId));
    assert.equal(res.status, 200);
    assert.equal(res.headers.get("content-type"), "image/jpeg");
    assert.match(res.headers.get("cache-control")!, /immutable/);
    assert.deepEqual(Buffer.from(await res.arrayBuffer()), bytes);
  });
  test("404 for an unknown id", async () => assert.equal((await get(String(new ObjectId()))).status, 404));
  test("404 for a malformed id, without querying with it", async () => {
    for (const id of ["nope", "123", "../../admins", '{"$gt":""}']) assert.equal((await get(id)).status, 404, id);
  });
});
