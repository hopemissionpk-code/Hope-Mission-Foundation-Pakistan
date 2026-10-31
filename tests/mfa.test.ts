import { after, before, beforeEach, describe, test } from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import type { Db, ObjectId } from "mongodb";
import { createRequiredIndexes, testDb } from "./test-db.ts";
import { applyModels } from "../src/lib/models.ts";
import { createApp } from "../src/backend/app.ts";
import { hashPassword } from "../src/lib/auth/password.ts";
import type { Role } from "../src/lib/auth/roles.ts";
import { attemptLogin, sessionAdmin, startSession } from "../src/lib/auth/sessions.ts";
import { base32Encode, confirmEnrollment, currentStep, decryptSecret, disableMfa, encryptSecret, startEnrollment, totp } from "../src/lib/auth/mfa.ts";
import { codeNow, enrolled, TEST_RECOVERY, TEST_TOTP_SECRET } from "./mfa-fixture.ts";

const ORIGIN = "http://localhost:3000";
const PW = "correct-horse-battery";
let t: Awaited<ReturnType<typeof testDb>>, hashed: string, n = 0;
before(async () => { t = await testDb("unused"); hashed = await hashPassword(PW); });
after(() => t?.stop());

let db: Db;
beforeEach(async () => { db = t.client.db(`mfa_${++n}`); await applyModels(db); await createRequiredIndexes(db); });
const add = async (role: Role, extra: object = {}) => {
  const email = `${role}@x.pk`;
  const _id = (await db.collection("admins").insertOne({ email, name: role, role, active: true, passwordHash: hashed, createdAt: new Date(), ...extra })).insertedId as ObjectId;
  return { _id, email, role };
};
const resetReplay = (_id: ObjectId) => db.collection("admins").updateOne({ _id }, { $set: { "mfa.lastStep": 0 } });
const audit = async () => JSON.stringify(await db.collection("auditLogs").find().toArray());

describe("TOTP and secret storage", () => {
  test("matches the RFC 6238 SHA-1 test vectors", () => {
    const secret = base32Encode(Buffer.from("12345678901234567890"));
    assert.equal(totp(secret, Math.floor(59 / 30)), "287082");
    assert.equal(totp(secret, Math.floor(1111111109 / 30)), "081804");
    assert.equal(totp(secret, Math.floor(2000000000 / 30)), "279037");
  });

  test("secrets are encrypted (random IV, tamper-evident)", () => {
    const a = encryptSecret("JBSWY3DPEHPK3PXP"), b = encryptSecret("JBSWY3DPEHPK3PXP");
    assert.notEqual(a, b);
    assert.ok(!a.includes("JBSWY3DPEHPK3PXP"));
    assert.equal(decryptSecret(a), "JBSWY3DPEHPK3PXP");
    const parts = a.split(".");
    parts[3] = Buffer.from("x".repeat(16)).toString("base64url");
    assert.throws(() => decryptSecret(parts.join(".")));
  });
});

describe("enrollment", () => {
  test("pending until a correct code; 10 single-shown recovery codes stored only as hashes", async () => {
    const me = await add("project_manager");
    const s = await startEnrollment(db, me);
    assert.ok("secret" in s && s.uri.startsWith("otpauth://totp/"));
    assert.deepEqual(await confirmEnrollment(db, me, "000000").then((r) => "error" in r), true);
    assert.equal((await db.collection("admins").findOne({ _id: me._id }))?.mfa?.enabled, undefined);

    const r = await confirmEnrollment(db, me, totp(s.secret, currentStep()));
    assert.ok("recoveryCodes" in r && r.recoveryCodes.length === 10 && new Set(r.recoveryCodes).size === 10);
    const stored = await db.collection("admins").findOne({ _id: me._id });
    assert.equal(stored?.mfa.enabled, true);
    assert.equal(stored?.mfa.pending, undefined);
    const raw = JSON.stringify(stored);
    assert.ok(!raw.includes(s.secret), "secret not stored in plain text");
    for (const c of r.recoveryCodes) assert.ok(!raw.includes(c), "recovery codes not stored in plain text");
    assert.match(await audit(), /auth\.mfa_enabled/);
    assert.ok(!(await audit()).includes(s.secret));
    assert.ok("error" in (await startEnrollment(db, me)), "cannot restart while on");
  });

  test("an expired setup cannot be confirmed", async () => {
    const me = await add("project_manager");
    const s = await startEnrollment(db, me);
    await db.collection("admins").updateOne({ _id: me._id }, { $set: { "mfa.pending.at": new Date(Date.now() - 16 * 60e3) } });
    assert.ok("error" in (await confirmEnrollment(db, me, totp((s as { secret: string }).secret, currentStep()))));
  });
});

describe("login with MFA", () => {
  test("password alone is not enough, and asking for the code is not a failure", async () => {
    await add("admin", enrolled());
    const r = await attemptLogin(db, "admin@x.pk", PW, "203.0.113.1");
    assert.ok("mfaRequired" in r && !("token" in r));
    assert.equal(await db.collection("sessions").countDocuments(), 0);
    assert.equal(await db.collection("loginAttempts").countDocuments(), 0);
  });

  test("wrong code fails (audited without the code); right code signs in; the same code cannot be replayed", async () => {
    const me = await add("admin", enrolled());
    const bad = await attemptLogin(db, me.email, PW, "203.0.113.1", "123123");
    assert.ok("mfaRequired" in bad);
    assert.match(await audit(), /auth\.mfa_failed/);
    assert.ok(!(await audit()).includes("123123"));
    const code = codeNow();
    assert.ok("token" in (await attemptLogin(db, me.email, PW, "203.0.113.1", code)));
    assert.ok("error" in (await attemptLogin(db, me.email, PW, "203.0.113.1", code)), "replay refused");
  });

  test("a wrong password with a right code is still refused", async () => {
    await add("admin", enrolled());
    assert.equal((await attemptLogin(db, "admin@x.pk", "nope", "203.0.113.1", codeNow()) as { code: number }).code, 401);
  });

  test("a recovery code works exactly once", async () => {
    const me = await add("admin", enrolled());
    assert.ok("token" in (await attemptLogin(db, me.email, PW, "203.0.113.1", TEST_RECOVERY.toLowerCase())));
    assert.ok("error" in (await attemptLogin(db, me.email, PW, "203.0.113.1", TEST_RECOVERY)));
    assert.match(await audit(), /auth\.mfa_recovery_used/);
    assert.ok(!(await audit()).includes(TEST_RECOVERY));
  });

  test("code guessing hits the same 5-per-15-minutes lock", async () => {
    const me = await add("admin", enrolled());
    for (let i = 0; i < 5; i++) await attemptLogin(db, me.email, PW, "203.0.113.9", "000000");
    await resetReplay(me._id);
    assert.equal((await attemptLogin(db, me.email, PW, "203.0.113.9", codeNow()) as { code: number }).code, 429);
  });

  test("the API login needs the code too (no bypass), and sends no cookie without it", async () => {
    await add("admin", enrolled());
    const app = createApp({ db, allowedOrigins: [ORIGIN], proxySecret: "s".repeat(32) });
    const r = await request(app).post("/api/v1/admin/login").set("Origin", ORIGIN).send({ email: "admin@x.pk", password: PW });
    assert.equal(r.status, 401);
    assert.equal(r.body.mfaRequired, true);
    assert.equal(r.headers["set-cookie"], undefined);
    const ok = await request(app).post("/api/v1/admin/login").set("Origin", ORIGIN).send({ email: "admin@x.pk", password: PW, otp: codeNow() });
    assert.equal(ok.status, 200);
    const bad = await request(app).post("/api/v1/admin/login").set("Origin", ORIGIN).send({ email: "admin@x.pk", password: PW, otp: { $ne: "" } });
    assert.equal(bad.status, 400, "object otp rejected");
  });
});

describe("enforcement and exposure", () => {
  test("super and central admins without MFA get nothing from the API until they enrol", async () => {
    const app = createApp({ db, allowedOrigins: [ORIGIN], proxySecret: "s".repeat(32) });
    for (const role of ["super_admin", "admin"] as const) {
      const me = await add(role);
      const { token } = await startSession(db, me._id);
      const r = await request(app).get("/api/v1/admin/me").set("Cookie", `hm_admin=${token}`);
      assert.equal(r.status, 403, role);
      assert.equal(r.body.mfaSetupRequired, true);
      await db.collection("admins").updateOne({ _id: me._id }, { $set: enrolled() });
      assert.equal((await request(app).get("/api/v1/admin/me").set("Cookie", `hm_admin=${token}`)).status, 200, role);
    }
    const pm = await add("project_manager");
    const { token } = await startSession(db, pm._id);
    assert.equal((await request(app).get("/api/v1/admin/me").set("Cookie", `hm_admin=${token}`)).status, 200, "optional for other roles");
  });

  test("session lookups and the admin list never include MFA secrets", async () => {
    const me = await add("super_admin", enrolled());
    const { token } = await startSession(db, me._id);
    const a = await sessionAdmin(db, token);
    assert.equal(a?.mfa?.enabled, true);
    const app = createApp({ db, allowedOrigins: [ORIGIN], proxySecret: "s".repeat(32) });
    const r = await request(app).get("/api/v1/admin/users").set("Cookie", `hm_admin=${token}`);
    assert.equal(r.status, 200);
    for (const text of [JSON.stringify(a), r.text]) {
      assert.ok(!text.includes("recoveryHashes") && !text.includes("\"secret\"") && !text.includes("passwordHash"), text.slice(0, 200));
    }
    assert.ok(!r.text.includes(TEST_TOTP_SECRET));
  });
});

describe("disable", () => {
  test("required roles cannot turn MFA off", async () => {
    const me = await add("admin", enrolled());
    assert.ok("error" in (await disableMfa(db, me, PW, codeNow())));
    assert.equal((await db.collection("admins").findOne({ _id: me._id }))?.mfa.enabled, true);
  });

  test("needs both the password and a valid code; audited either way", async () => {
    const me = await add("finance_officer", enrolled());
    assert.ok("error" in (await disableMfa(db, me, "wrong", codeNow())));
    assert.ok("error" in (await disableMfa(db, me, PW, "000000")));
    assert.equal((await db.collection("admins").findOne({ _id: me._id }))?.mfa.enabled, true);
    await resetReplay(me._id);
    assert.ok("ok" in (await disableMfa(db, me, PW, codeNow())));
    assert.equal((await db.collection("admins").findOne({ _id: me._id }))?.mfa, undefined);
    const log = await audit();
    assert.match(log, /auth\.mfa_disable_failed/);
    assert.match(log, /auth\.mfa_disabled/);
    assert.ok(!log.includes(PW));
  });
});
