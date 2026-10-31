import { after, before, describe, test } from "node:test";
import assert from "node:assert/strict";
import { createHash, randomBytes } from "node:crypto";
import express from "express";
import request from "supertest";
import type { Db } from "mongodb";
import { createApp, errorHandler } from "../src/backend/app.ts";
import { requireAdmin } from "../src/backend/auth.ts";
import { checkIndexes, requiredIndexes } from "../src/backend/db.ts";
import { can, roles } from "../src/lib/auth/roles.ts";
import { createRequiredIndexes, testDb } from "./test-db.ts";
import { signSessionJwt } from "../src/lib/auth/sessions.ts";
import { mfaFor } from "./mfa-fixture.ts";

const ORIGIN = "http://localhost:3000";
const SECRET = "test-proxy-secret-0123456789abcdef";
let db: Db;
let stop: () => Promise<void>;

before(async () => ({ db, stop } = await testDb("hope_mission_api_test")));
after(() => stop?.());

async function sessionFor(role: (typeof roles)[number], opts: { active?: boolean; expired?: boolean } = {}) {
  const { insertedId } = await db.collection("admins").insertOne({ email: `${role}-${randomBytes(4).toString("hex")}@x.pk`, name: role, role, active: opts.active ?? true, passwordHash: "x", createdAt: new Date(), ...mfaFor(role) });
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + (opts.expired ? -1000 : 60_000));
  await db.collection("sessions").insertOne({ tokenHash: createHash("sha256").update(token).digest("hex"), adminId: insertedId, expiresAt, createdAt: new Date() });
  return `hm_admin=${signSessionJwt(token, insertedId, expiresAt)}`;
}

describe("express skeleton", () => {
  test("health responds", async () => {
    const r = await request(createApp({ db, allowedOrigins: [ORIGIN], proxySecret: SECRET })).get("/api/v1/health");
    assert.equal(r.status, 200);
    assert.deepEqual(r.body, { ok: true });
  });

  test("POST from another origin, or with no origin, is blocked", async () => {
    const app = createApp({ db, allowedOrigins: [ORIGIN], proxySecret: SECRET });
    assert.equal((await request(app).post("/api/v1/health").set("Origin", "https://evil.example")).status, 403);
    assert.equal((await request(app).post("/api/v1/health")).status, 403);
    assert.equal((await request(app).post("/api/v1/health").set("Origin", ORIGIN)).status, 404); // allowed through, no such route
  });

  test("oversized and malformed bodies are rejected", async () => {
    const app = createApp({ db, allowedOrigins: [ORIGIN], proxySecret: SECRET });
    const big = await request(app).post("/api/v1/x").set("Origin", ORIGIN).set("Content-Type", "application/json").send(JSON.stringify({ a: "x".repeat(200_000) }));
    assert.equal(big.status, 413);
    const bad = await request(app).post("/api/v1/x").set("Origin", ORIGIN).set("Content-Type", "application/json").send("{nope");
    assert.equal(bad.status, 400);
  });

  test("security headers are set and x-powered-by is hidden", async () => {
    const r = await request(createApp({ db, allowedOrigins: [ORIGIN], proxySecret: SECRET })).get("/api/v1/health");
    assert.equal(r.headers["x-content-type-options"], "nosniff");
    assert.equal(r.headers["x-powered-by"], undefined);
  });
});

describe("requireAdmin", () => {
  const appFor = (perm: Parameters<typeof requireAdmin>[1]) => {
    const app = express();
    app.get("/t", requireAdmin(db, perm), (_req, res) => res.json({ role: res.locals.admin.role }));
    app.use(errorHandler);
    return app;
  };

  test("no cookie, unknown token, expired session and deactivated admin are 401", async () => {
    const app = appFor("dashboard.view");
    assert.equal((await request(app).get("/t")).status, 401);
    assert.equal((await request(app).get("/t").set("Cookie", "hm_admin=nope")).status, 401);
    assert.equal((await request(app).get("/t").set("Cookie", await sessionFor("admin", { expired: true }))).status, 401);
    assert.equal((await request(app).get("/t").set("Cookie", await sessionFor("admin", { active: false }))).status, 401);
  });

  test("every role gets exactly the permissions roles.ts grants", async () => {
    const perms = ["dashboard.view", "messages.manage", "donations.verify", "admins.manage", "chapters.approve", "audit.view"] as const;
    for (const role of roles) {
      const cookie = await sessionFor(role);
      for (const perm of perms) {
        const r = await request(appFor(perm)).get("/t").set("Cookie", cookie);
        assert.equal(r.status, can(role, perm) ? 200 : 403, `${role} ${perm}`);
      }
    }
  });
});

describe("startup index check", () => {
  test("reports missing indexes and never creates them", async () => {
    const { db: empty, stop: stopEmpty } = await testDb("hope_mission_empty");
    try {
      const missing = await checkIndexes(empty);
      assert.equal(missing.length, Object.values(requiredIndexes).flat().length);
      assert.deepEqual(await empty.listCollections().toArray(), []); // still nothing created
      // Right keys but no expiry is still refused.
      for (const [name, keys] of Object.entries(requiredIndexes)) for (const key of keys) await empty.collection(name).createIndex(key);
      assert.deepEqual(await checkIndexes(empty), ['sessions {"expiresAt":1} with expireAfterSeconds 0', 'loginAttempts {"at":1} with expireAfterSeconds 900']);
      await empty.dropDatabase();
      await createRequiredIndexes(empty);
      assert.deepEqual(await checkIndexes(empty), []);
    } finally {
      await stopEmpty();
    }
  });
});
