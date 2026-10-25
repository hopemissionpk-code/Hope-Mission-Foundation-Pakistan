// Adversarial probes for gaps the other suites don't cover: the Next /api/track route and
// abuse of the public form limits. Tests marked `todo` reproduce a known bug: they run and
// report, but don't fail the suite until the bug is fixed (then drop the todo).
import { after, before, beforeEach, describe, test } from "node:test";
import assert from "node:assert/strict";
import { register } from "node:module";
import request from "supertest";
import type { Db } from "mongodb";
import { createApp } from "../src/backend/app.ts";
import { applyModels } from "../src/lib/models.ts";
import { testDb } from "./test-db.ts";
import { hooksUrl } from "./stubs/alias-hooks.ts";

register(hooksUrl);
const { setDb } = await import("./stubs/db.ts");
const { POST: track } = await import("../src/app/api/track/route.ts");

const ORIGIN = "http://localhost:3000";
const SECRET = "test-proxy-secret-0123456789abcdef";
let t: Awaited<ReturnType<typeof testDb>>;
let n = 0;
before(async () => (t = await testDb("unused")));
after(() => t?.stop());

async function freshDb(): Promise<Db> {
  const db = t.client.db(`hunt_${++n}`);
  await applyModels(db);
  return db;
}

const UA = "Mozilla/5.0 (X11; Linux x86_64) Firefox/140.0";
const hit = (body: unknown, headers: Record<string, string> = {}) =>
  track(new Request("https://hopemission.org/api/track", {
    method: "POST",
    headers: { "user-agent": UA, "content-type": "application/json", ...headers },
    body: typeof body === "string" ? body : JSON.stringify(body),
  }));
const view = { path: "/donate", sessionId: "s-1", referrer: "" };

describe("POST /api/track", () => {
  let db: Db;
  beforeEach(async () => setDb((db = await freshDb())));
  const views = () => db.collection("pageViews").find().toArray();

  describe("weak", () => {
    test("a valid view is 204 and stored without the IP", async () => {
      assert.equal((await hit(view, { "x-forwarded-for": "203.0.113.9" })).status, 204);
      const [v] = await views();
      assert.equal(v.path, "/donate");
      assert.equal(v.device, "Desktop");
      assert.ok(!JSON.stringify(v).includes("203.0.113.9"));
    });

    test("bots are 204 and nothing is stored", async () => {
      assert.equal((await hit(view, { "user-agent": "Googlebot/2.1" })).status, 204);
      assert.equal((await views()).length, 0);
    });
  });

  describe("normal", () => {
    for (const [name, body] of [
      ["malformed JSON", "{not json"],
      ["empty body", ""],
      ["missing sessionId", { path: "/" }],
      ["missing path", { sessionId: "s" }],
      ["relative path", { path: "donate", sessionId: "s" }],
      ["admin path", { path: "/admin/members", sessionId: "s" }],
      ["array body", [view]],
    ] as const) {
      test(`${name} is 400 and stores nothing`, async () => {
        assert.equal((await hit(body)).status, 400);
        assert.equal((await views()).length, 0);
      });
    }

    test("an outside referrer is stored as the source; our own host is not", async () => {
      await hit({ ...view, referrer: "https://www.facebook.com/x" });
      await hit({ ...view, referrer: "https://hopemission.org/about" });
      assert.deepEqual((await views()).map((v) => v.source), ["facebook.com", undefined]);
    });
  });

  describe("robust", () => {
    test("oversized fields are clipped, not rejected", async () => {
      assert.equal((await hit({ path: `/${"a".repeat(5000)}`, sessionId: "s".repeat(500) })).status, 204);
      const [v] = await views();
      assert.equal(v.path.length, 300);
      assert.equal(v.sessionId.length, 40);
    });

    test("non-string fields (operators, numbers) are 400", async () => {
      assert.equal((await hit({ path: { $ne: "" }, sessionId: "s" })).status, 400);
      assert.equal((await hit({ path: "/", sessionId: 42 })).status, 400);
    });

    test("a malformed percent-encoded geo header does not crash the route", { todo: "BUG: decodeURIComponent throws URIError -> 500" }, async () => {
      assert.equal((await hit(view, { "x-vercel-ip-city": "%E0%A4%A" })).status, 204);
    });

    test("a database failure rejects without storing a partial view", async () => {
      setDb({ collection: () => ({ insertOne: async () => { throw new Error("connection refused 10.0.0.5"); } }) } as unknown as Db);
      await assert.rejects(hit(view));
    });
  });

  describe("strong", () => {
    test("one IP cannot flood the analytics log past 300 views an hour", async () => {
      await Promise.all(Array.from({ length: 400 }, () => hit(view, { "x-forwarded-for": "203.0.113.9" })));
      // Under a parallel burst the limiter may refuse more than needed; it must never let more through.
      const flooded = (await views()).length;
      assert.ok(flooded <= 300, `stored ${flooded}`);
      assert.equal((await hit(view, { "x-forwarded-for": "198.51.100.1" })).status, 204);
      assert.equal((await views()).length, flooded + 1, "another IP still counts");
    });

    test("admin paths are never logged, whatever their case", { todo: "minor: '/Admin' and '//admin' pass the startsWith('/admin') check" }, async () => {
      await hit({ path: "/Admin/members", sessionId: "s" });
      await hit({ path: "//admin/members", sessionId: "s" });
      assert.equal((await views()).length, 0);
    });
  });
});

describe("public form limits under abuse", () => {
  const post = (db: Db, path: string, body: object) =>
    request(createApp({ db, allowedOrigins: [ORIGIN], proxySecret: SECRET })).post(`/api/v1${path}`)
      .set("Origin", ORIGIN).set("x-hm-proxy-secret", SECRET).set("x-hm-client-ip", "203.0.113.7").send(body);
  const contact = { name: "Muhammad Ali", email: "ali@gmail.com", phone: "0300-1234567", topic: "Donation", message: "I would like to know more about your work." };
  const volunteer = {
    kind: "volunteer", name: "Ayesha Khan", email: "ayesha@x.pk", phone: "03001234567", city: "Lahore", province: "Punjab", dateOfBirth: "1995-05-01",
    profession: "Teacher", education: "MA", skills: "Teaching, writing", department: "Finance Team", chapterPreference: "Lahore", availability: "Weekends", experience: "None", consent: "on",
  };

  test("parallel submissions cannot get past the 5-per-hour limit", async () => {
    const db = await freshDb();
    const res = await Promise.all(Array.from({ length: 20 }, () => post(db, "/contact", contact)));
    const stored = await db.collection("messages").countDocuments();
    assert.ok(stored <= 5, `stored ${stored} messages; statuses ${res.map((r) => r.status).join(",")}`);
  });

  test("the duplicate-email check cannot be used to probe emails without limit", async () => {
    const db = await freshDb();
    assert.equal((await post(db, "/applications", volunteer)).status, 201);
    const probes = [];
    for (let i = 0; i < 10; i++) probes.push((await post(db, "/applications", volunteer)).status);
    assert.ok(probes.includes(429), `10 probes, statuses: ${probes.join(",")}`);
  });

  test("a sequential 6th submission is still refused", async () => {
    const db = await freshDb();
    const s = [];
    for (let i = 0; i < 6; i++) s.push((await post(db, "/contact", contact)).status);
    assert.deepEqual(s, [201, 201, 201, 201, 201, 429]);
  });
});
