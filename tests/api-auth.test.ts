import { after, before, beforeEach, describe, test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import request from "supertest";
import { ObjectId, type Db } from "mongodb";
import { codeNow, mfaFor } from "./mfa-fixture.ts";
import { createApp } from "../src/backend/app.ts";
import { hashPassword } from "../src/lib/auth/password.ts";
import { can, roles, type Permission, type Role } from "../src/lib/auth/roles.ts";
import { attemptLogin, sessionAdmin, signSessionJwt, startSession, verifySessionJwt } from "../src/lib/auth/sessions.ts";
import { applyModels } from "../src/lib/models.ts";
import { createRequiredIndexes, testDb } from "./test-db.ts";

const ORIGIN = "http://localhost:3000";
const SECRET = "test-proxy-secret-0123456789abcdef";
const PASSWORD = "correct-horse-battery";
let t: Awaited<ReturnType<typeof testDb>>;
let n = 0;
let hashed: string;
before(async () => {
  t = await testDb("unused");
  hashed = await hashPassword(PASSWORD);
});
after(() => t?.stop());

async function freshDb() {
  const db = t.client.db(`auth_${++n}`);
  await applyModels(db);
  await createRequiredIndexes(db);
  return db;
}
const addAdmin = async (db: Db, role: Role, extra: Record<string, unknown> = {}): Promise<ObjectId> =>
  (await db.collection("admins").insertOne({ email: `${role}@x.pk`, name: role, role, active: true, passwordHash: hashed, createdAt: new Date(), ...mfaFor(role), ...extra })).insertedId;

function client(db: Db) {
  const app = createApp({ db, allowedOrigins: [ORIGIN], proxySecret: SECRET });
  const login = async (email: string, password = PASSWORD, origin: string | null = ORIGIN, otp = codeNow()) => {
    await db.collection("admins").updateOne({ email, "mfa.enabled": true }, { $set: { "mfa.lastStep": 0 } });
    let r = request(app).post("/api/v1/admin/login");
    if (origin) r = r.set("Origin", origin);
    return r.send({ email, password, otp });
  };
  const logout = (cookie?: string, origin: string | null = ORIGIN) => {
    let r = request(app).post("/api/v1/admin/logout");
    if (origin) r = r.set("Origin", origin);
    if (cookie) r = r.set("Cookie", cookie);
    return r.send();
  };
  const get = (path: string, cookie?: string) => (cookie ? request(app).get(`/api/v1/admin${path}`).set("Cookie", cookie) : request(app).get(`/api/v1/admin${path}`));
  return { login, logout, get };
}
// "hm_admin=<token>" from a response's Set-Cookie, plus the raw header for attribute checks.
const sessionCookie = (res: request.Response) => {
  const raw = ([] as string[]).concat(res.headers["set-cookie"] ?? []).find((c) => c.startsWith("hm_admin="));
  return { raw, cookie: raw?.split(";")[0] };
};
const tokenOf = (cookie: string) => decodeURIComponent(cookie.slice("hm_admin=".length));
const sha = (s: string) => createHash("sha256").update(s).digest("hex");
// The database stores the hash of the random session id inside the JWT, never the JWT itself.
const sidHash = (jwt: string) => sha(verifySessionJwt(jwt)!.sid);

describe("login", () => {
  let db: Db, api: ReturnType<typeof client>;
  beforeEach(async () => { db = await freshDb(); api = client(db); await addAdmin(db, "admin"); });

  test("success: cookie attributes, hashed session record, lastLoginAt, audit, no secrets in the body", async () => {
    const r = await api.login("admin@x.pk");
    assert.equal(r.status, 200);
    assert.deepEqual(r.body, { ok: true });
    const { raw, cookie } = sessionCookie(r);
    assert.match(raw!, /^hm_admin=[\w-]+\.[\w-]+\.[\w-]{43}; Path=\/; Expires=[^;]+; HttpOnly; SameSite=Lax$/);
    const expires = new Date(raw!.match(/Expires=([^;]+)/)![1]).getTime();
    assert.ok(Math.abs(expires - (Date.now() + 8 * 3600e3)) < 5000, "expires in 8 hours");
    const sessions = await db.collection("sessions").find().toArray();
    assert.equal(sessions.length, 1);
    assert.deepEqual(Object.keys(sessions[0]).sort(), ["_id", "adminId", "createdAt", "expiresAt", "tokenHash"]);
    assert.equal(sessions[0].tokenHash, sidHash(tokenOf(cookie!)));
    assert.ok((await db.collection("admins").findOne({ email: "admin@x.pk" }))?.lastLoginAt instanceof Date);
    assert.equal(await db.collection("auditLogs").countDocuments({ action: "auth.login", actorEmail: "admin@x.pk" }), 1);
  });

  test("Secure is added when NODE_ENV is production", async () => {
    const env = process.env as Record<string, string | undefined>; // NODE_ENV is typed read-only
    const was = env.NODE_ENV;
    env.NODE_ENV = "production";
    try {
      assert.match(sessionCookie(await api.login("admin@x.pk")).raw!, /; Secure;/);
    } finally {
      env.NODE_ENV = was;
    }
  });

  test("wrong password and unknown email: same 401 message, one attempt each", async () => {
    const a = await api.login("admin@x.pk", "wrong-password");
    const b = await api.login("nobody@x.pk", "wrong-password");
    assert.equal(a.status, 401);
    assert.equal(b.status, 401);
    assert.equal(a.body.error, "Email or password is incorrect.");
    assert.equal(b.body.error, a.body.error);
    assert.equal(a.headers["set-cookie"], undefined);
    assert.equal(await db.collection("loginAttempts").countDocuments({ email: "admin@x.pk" }), 1);
    assert.equal(await db.collection("loginAttempts").countDocuments({ email: "nobody@x.pk" }), 1);
  });

  test("a deactivated admin with the right password is refused and counted", async () => {
    await addAdmin(db, "finance_officer", { active: false });
    const r = await api.login("finance_officer@x.pk");
    assert.equal(r.status, 401);
    assert.equal(r.body.error, "Email or password is incorrect.");
    assert.equal(await db.collection("loginAttempts").countDocuments({ email: "finance_officer@x.pk" }), 1);
  });

  test("bad input is 400 and is not counted", async () => {
    const app = createApp({ db, allowedOrigins: [ORIGIN], proxySecret: SECRET });
    for (const body of [{ password: PASSWORD }, { email: { $ne: "" }, password: PASSWORD }, { email: "admin@x.pk", password: { $ne: "" } }, { email: "admin@x.pk", password: "" }]) {
      const r = await request(app).post("/api/v1/admin/login").set("Origin", ORIGIN).send(body);
      assert.equal(r.status, 400, JSON.stringify(body));
      assert.equal(r.body.error, "Enter a valid email and password.");
    }
    assert.equal(await db.collection("loginAttempts").countDocuments(), 0);
  });
});

describe("lockout", () => {
  let db: Db, api: ReturnType<typeof client>;
  beforeEach(async () => { db = await freshDb(); api = client(db); await addAdmin(db, "admin"); });

  test("after 5 failures even the right password is refused, without adding records or a session", async () => {
    for (let i = 0; i < 5; i++) assert.equal((await api.login("admin@x.pk", "wrong")).status, 401);
    const r = await api.login("admin@x.pk");
    assert.equal(r.status, 429);
    assert.equal(r.body.error, "Too many failed attempts. Try again in 15 minutes.");
    assert.equal(await db.collection("loginAttempts").countDocuments({ email: "admin@x.pk" }), 5);
    assert.equal(await db.collection("sessions").countDocuments(), 0);
  });

  test("a success after 4 failures clears the counter", async () => {
    for (let i = 0; i < 4; i++) await api.login("admin@x.pk", "wrong");
    assert.equal((await api.login("admin@x.pk")).status, 200);
    assert.equal(await db.collection("loginAttempts").countDocuments({ email: "admin@x.pk" }), 0);
  });

  test("the lock lifts once the oldest attempt has expired (removed by the TTL index)", async () => {
    for (let i = 0; i < 5; i++) await api.login("admin@x.pk", "wrong");
    assert.equal((await api.login("admin@x.pk")).status, 429);
    const oldest = await db.collection("loginAttempts").find({ email: "admin@x.pk" }).sort({ at: 1 }).limit(1).next();
    await db.collection("loginAttempts").deleteOne({ _id: oldest!._id }); // what the TTL monitor does after 900 s
    assert.equal((await api.login("admin@x.pk")).status, 200);
  });

  test("parallel wrong guesses cannot get past the limit", async () => {
    const results = await Promise.all(Array.from({ length: 20 }, () => attemptLogin(db, "admin@x.pk", "wrong", "203.0.113.9")));
    // Guesses that see each other may all back off, so fewer than 5 can get through, never more.
    const checked = results.filter((r) => "code" in r && r.code === 401).length;
    assert.ok(checked <= 5, `${checked} guesses were checked`);
    assert.equal(await db.collection("loginAttempts").countDocuments({ email: "admin@x.pk" }), checked);
  });

  test("a stranger's failures do not lock the admin out from another IP", async () => {
    for (let i = 0; i < 5; i++) await attemptLogin(db, "admin@x.pk", "wrong", "198.51.100.66");
    assert.equal(((await attemptLogin(db, "admin@x.pk", PASSWORD, "198.51.100.66")) as { code?: number }).code, 429);
    assert.ok("token" in (await attemptLogin(db, "admin@x.pk", PASSWORD, "203.0.113.5", codeNow())));
  });

  test("failed logins are audited without the password or raw IP", async () => {
    await attemptLogin(db, "admin@x.pk", "s3cret-guess", "192.0.2.77");
    const row = await db.collection("auditLogs").findOne({ action: "auth.login_failed", actorEmail: "admin@x.pk" });
    assert.ok(row);
    const text = JSON.stringify(row);
    assert.ok(!text.includes("s3cret-guess") && !text.includes("192.0.2.77"));
  });

  test("the window comes from a 900-second TTL on loginAttempts.at", async () => {
    const ttl = (await db.collection("loginAttempts").indexes()).find((i) => JSON.stringify(i.key) === '{"at":1}');
    assert.equal(ttl?.expireAfterSeconds, 900);
  });

  test("the lockout is per email: another account is unaffected", async () => {
    await addAdmin(db, "project_manager");
    for (let i = 0; i < 5; i++) await api.login("admin@x.pk", "wrong");
    assert.equal((await api.login("project_manager@x.pk")).status, 200);
  });
});

describe("logout and sessions", () => {
  let db: Db, api: ReturnType<typeof client>, adminId: ObjectId;
  beforeEach(async () => { db = await freshDb(); api = client(db); adminId = await addAdmin(db, "admin"); });

  test("logout ends the session, clears the cookie and is audited", async () => {
    const { cookie } = sessionCookie(await api.login("admin@x.pk"));
    assert.equal((await api.get("/me", cookie)).status, 200);
    const r = await api.logout(cookie);
    assert.equal(r.status, 204);
    const cleared = sessionCookie(r).raw!;
    assert.match(cleared, /^hm_admin=; Path=\/; Expires=Thu, 01 Jan 1970 00:00:00 GMT/);
    assert.equal(await db.collection("sessions").countDocuments(), 0);
    assert.equal(await db.collection("auditLogs").countDocuments({ action: "auth.logout" }), 1);
    for (const p of ["/me", "/dashboard", "/messages"]) assert.equal((await api.get(p, cookie)).status, 401, p);
  });

  test("logout without a valid session still clears the cookie and writes no audit", async () => {
    assert.equal((await api.logout()).status, 204);
    assert.equal((await api.logout("hm_admin=fake")).status, 204);
    assert.equal((await api.logout("hm_admin=%")).status, 204);
    assert.equal(await db.collection("auditLogs").countDocuments({ action: "auth.logout" }), 0);
  });

  test("missing, malformed, fake and expired cookies are 401", async () => {
    const { token } = await startSession(db, adminId);
    await db.collection("sessions").updateOne({ tokenHash: sidHash(token) }, { $set: { expiresAt: new Date(Date.now() - 1000) } });
    for (const cookie of [undefined, "hm_admin=%", "hm_admin=%E0%A4%A", "hm_admin=fake-token", `hm_admin=${token}`]) {
      assert.equal((await api.get("/me", cookie)).status, 401, String(cookie));
    }
  });

  test("session JWT: valid one verifies; forged, tampered, alg:none and expired ones are refused", async () => {
    const { token } = await startSession(db, adminId);
    const c = verifySessionJwt(token)!;
    assert.equal(c.sub, String(adminId));
    assert.equal((await api.get("/me", `hm_admin=${token}`)).status, 200);
    const [h, p, s] = token.split(".");
    const claims = JSON.parse(Buffer.from(p, "base64url").toString());
    const b64 = (o: object) => Buffer.from(JSON.stringify(o)).toString("base64url");
    const forged = [
      `${h}.${b64({ ...claims, sub: String(new ObjectId()) })}.${s}`, // payload changed, old signature
      `${b64({ alg: "none", typ: "JWT" })}.${p}.`, // unsigned
      `${h}.${p}.${s.slice(0, -2)}xx`, // signature altered
      `${token}.extra`,
      signSessionJwt(c.sid, adminId, new Date(Date.now() - 1000)), // genuine but expired
    ];
    for (const jwt of forged) {
      assert.equal(verifySessionJwt(jwt), null, jwt);
      assert.equal((await api.get("/me", `hm_admin=${jwt}`)).status, 401, jwt);
    }
    // Signed with the right key for another admin's id: the session record does not match, so still refused.
    assert.equal((await api.get("/me", `hm_admin=${signSessionJwt(c.sid, new ObjectId(), new Date(Date.now() + 60_000))}`)).status, 401);
  });

  test("an admin deactivated after signing in is refused on the next request", async () => {
    const { cookie } = sessionCookie(await api.login("admin@x.pk"));
    await db.collection("admins").updateOne({ _id: adminId }, { $set: { active: false } });
    assert.equal((await api.get("/me", cookie)).status, 401);
  });

  test("/me returns only safe profile fields", async () => {
    const { cookie } = sessionCookie(await api.login("admin@x.pk"));
    const me = (await api.get("/me", cookie)).body.admin;
    assert.deepEqual(Object.keys(me).sort(), ["_id", "active", "email", "name", "role"]);
  });
});

describe("permissions after a real login", () => {
  test("each role gets exactly what roles.ts grants", async () => {
    const db = await freshDb();
    const api = client(db);
    const checks: [string, Permission][] = [["/messages", "messages.manage"], ["/donations", "donations.view"], ["/users", "admins.manage"], ["/audit", "audit.view"], ["/chapter-requests", "chapters.approve"], ["/members", "members.manage"], ["/dashboard", "dashboard.view"]];
    for (const role of roles) {
      await addAdmin(db, role, role === "chapter_manager" ? { chapterId: (await db.collection("chapters").insertOne({ name: "C", city: "Lahore", province: "Punjab", status: "active", leadership: [], published: true, updatedAt: new Date() })).insertedId } : {});
      const { cookie } = sessionCookie(await api.login(`${role}@x.pk`));
      assert.ok(cookie, `${role} signed in`);
      for (const [path, perm] of checks) assert.equal((await api.get(path, cookie)).status, can(role, perm) ? 200 : 403, `${role} ${path}`);
    }
  });
});

describe("CSRF", () => {
  test("login and logout from another site, or with no Origin, are refused", async () => {
    const db = await freshDb();
    const api = client(db);
    await addAdmin(db, "admin");
    assert.equal((await api.login("admin@x.pk", PASSWORD, "https://evil.example")).status, 403);
    assert.equal((await api.login("admin@x.pk", PASSWORD, null)).status, 403);
    assert.equal(await db.collection("sessions").countDocuments(), 0);
    const { cookie } = sessionCookie(await api.login("admin@x.pk"));
    assert.equal((await api.logout(cookie, "https://evil.example")).status, 403);
    assert.equal((await api.logout(cookie, null)).status, 403);
    assert.equal(await db.collection("sessions").countDocuments(), 1, "session still valid");
  });
});

describe("no secrets in responses", () => {
  test("no body ever contains a password hash, token hash or the raw token", async () => {
    const db = await freshDb();
    const api = client(db);
    await addAdmin(db, "super_admin");
    const res = await api.login("super_admin@x.pk");
    const { cookie } = sessionCookie(res);
    const token = tokenOf(cookie!);
    const bodies = [res.text];
    for (const p of ["/me", "/users", "/dashboard", "/audit"]) bodies.push((await api.get(p, cookie)).text);
    for (const b of bodies) {
      assert.ok(!b.includes("passwordHash") && !b.includes("scrypt$"), "no password hash");
      assert.ok(!b.includes("tokenHash") && !b.includes(sidHash(token)), "no token hash");
      assert.ok(!b.includes(token), "no raw token");
    }
  });
});

describe("Next and Express sessions are interchangeable", () => {
  test("an API-issued cookie is accepted by the Next session lookup, and the other way round", async () => {
    const db = await freshDb();
    const api = client(db);
    const id = await addAdmin(db, "admin");
    const { cookie } = sessionCookie(await api.login("admin@x.pk"));
    // currentAdmin() in src/lib/auth/session.ts is sessionAdmin(db, cookieValue).
    assert.equal(String((await sessionAdmin(db, tokenOf(cookie!)))?._id), String(id));
    // The Next login sets the cookie for a startSession() token.
    const { token } = await startSession(db, id);
    assert.equal((await api.get("/me", `hm_admin=${token}`)).status, 200);
  });

  test("the Next login action and the API give the same results", async () => {
    const [a, b] = [await freshDb(), await freshDb()];
    await addAdmin(a, "admin");
    await addAdmin(b, "admin");
    const api = client(b);
    // The Next action is loginSchema + attemptLogin + cookie; run the same sequence both ways.
    const steps = ["wrong", "wrong", PASSWORD];
    for (const pw of steps) {
      const viaAction = await attemptLogin(a, "admin@x.pk", pw, "203.0.113.1", codeNow());
      const viaApi = await api.login("admin@x.pk", pw);
      assert.equal(viaApi.body.error, "error" in viaAction ? viaAction.error : undefined);
    }
    for (const col of ["loginAttempts", "sessions"]) assert.equal(await b.collection(col).countDocuments(), await a.collection(col).countDocuments(), col);
    const actions = async (d: Db) => (await d.collection("auditLogs").find().toArray()).map((x) => x.action);
    assert.deepEqual(await actions(b), await actions(a));
    const keys = async (d: Db) => Object.keys((await d.collection("sessions").findOne())!).sort();
    assert.deepEqual(await keys(b), await keys(a));
  });
});

describe("resolved risks", () => {
  test("the lockout ends exactly 15 minutes after the oldest counted failure, without waiting for the TTL monitor", async () => {
    const db = await freshDb();
    const api = client(db);
    await addAdmin(db, "admin");
    const ago = (min: number) => new Date(Date.now() - min * 60e3);
    // Five failures from 14 minutes ago still lock the account (from the same IP as the real failure).
    await api.login("admin@x.pk", "wrong");
    const { ip } = (await db.collection("loginAttempts").findOne({ email: "admin@x.pk" }))!;
    await db.collection("loginAttempts").insertMany([1, 2, 3, 4].map(() => ({ email: "admin@x.pk", ip, at: ago(14) })));
    await db.collection("loginAttempts").updateMany({ email: "admin@x.pk" }, { $set: { at: ago(14) } });
    assert.equal((await api.login("admin@x.pk")).status, 429);
    // The same failures 16 minutes ago no longer count, even though the TTL monitor has not removed them yet.
    await db.collection("loginAttempts").updateMany({ email: "admin@x.pk" }, { $set: { at: ago(16) } });
    assert.equal(await db.collection("loginAttempts").countDocuments({ email: "admin@x.pk" }), 5);
    assert.equal((await api.login("admin@x.pk")).status, 200);
  });

  test("the cookie is Secure whenever the site was reached over HTTPS, even without NODE_ENV=production", async () => {
    const db = await freshDb();
    await addAdmin(db, "admin");
    const app = createApp({ db, allowedOrigins: [ORIGIN], proxySecret: SECRET });
    const viaHttps = await request(app).post("/api/v1/admin/login").set("Origin", ORIGIN).set("X-Forwarded-Proto", "https").send({ email: "admin@x.pk", password: PASSWORD, otp: codeNow() });
    assert.match(sessionCookie(viaHttps).raw!, /; Secure;/);
    await db.collection("admins").updateOne({ email: "admin@x.pk" }, { $set: { "mfa.lastStep": 0 } }); // a second login in the same 30 s step
    const viaHttp = await request(app).post("/api/v1/admin/login").set("Origin", ORIGIN).send({ email: "admin@x.pk", password: PASSWORD, otp: codeNow() });
    assert.doesNotMatch(sessionCookie(viaHttp).raw!, /Secure/, "plain-http localhost keeps working");
  });
});
