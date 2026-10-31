// Admin sessions and login, shared by the Next app and the Express API (no Next imports), so both
// create, read and end exactly the same session records and set the same cookie.
import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { ObjectId, type Db } from "mongodb";
import { writeAudit } from "../admin/core.ts";
import { verifyPassword } from "./password.ts";
import { adminSecretsProjection, verifySecondFactor, type MfaRecord } from "./mfa.ts";
import type { Admin } from "./scope.ts";

export const SESSION_COOKIE = "hm_admin";
const TTL_MS = 8 * 60 * 60 * 1000; // 8h, sliding is not needed for an admin tool
const MAX_FAILURES = 5; // per email within LOCK_MS
const LOCK_MS = 15 * 60 * 1000; // matches the TTL index on loginAttempts.at, which only cleans up

// Secure in production as before; callers may also force it (e.g. the request arrived over HTTPS).
export const cookieOptions = (expires: Date, secure = process.env.NODE_ENV === "production") => ({ httpOnly: true, secure, sameSite: "lax" as const, path: "/", expires });

// The cookie is a JWT (HS256, signed with JWT_SECRET) holding a random session id, the admin id and the expiry.
// Signed, not encrypted: it carries no secrets. A valid signature is not enough on its own: the session must
// also still exist in the database (only its hash is stored), so logout and deactivation take effect at once.
const hash = (sid: string) => createHash("sha256").update(sid).digest("hex");

function jwtSecret() {
  const s = process.env.JWT_SECRET ?? "";
  if (s.length < 32) throw new Error("JWT_SECRET must be set to at least 32 characters");
  return s;
}
const b64 = (v: string) => Buffer.from(v).toString("base64url");
const sign = (data: string) => createHmac("sha256", jwtSecret()).update(data).digest("base64url");
// Fixed header: a token claiming any other algorithm (e.g. "none") never matches.
const HEADER = b64(JSON.stringify({ alg: "HS256", typ: "JWT" }));
type Claims = { sid: string; sub: string; iat: number; exp: number };

export function signSessionJwt(sid: string, adminId: ObjectId, expiresAt: Date) {
  const body = `${HEADER}.${b64(JSON.stringify({ sid, sub: String(adminId), iat: Math.floor(Date.now() / 1000), exp: Math.floor(expiresAt.getTime() / 1000) }))}`;
  return `${body}.${sign(body)}`;
}

// The claims of a genuine, unexpired session JWT; null for anything forged, altered, malformed or expired.
export function verifySessionJwt(jwt: string, now = Date.now()): Claims | null {
  const [h, p, sig, ...extra] = jwt.split(".");
  if (extra.length || h !== HEADER || !p || !sig) return null;
  const given = Buffer.from(sig);
  const expected = Buffer.from(sign(`${h}.${p}`));
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return null;
  try {
    const c = JSON.parse(Buffer.from(p, "base64url").toString());
    if (typeof c.sid !== "string" || !ObjectId.isValid(c.sub) || typeof c.exp !== "number" || c.exp * 1000 <= now) return null;
    return c;
  } catch {
    return null;
  }
}

export async function startSession(db: Db, adminId: ObjectId) {
  const sid = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + TTL_MS);
  await db.collection("sessions").insertOne({ tokenHash: hash(sid), adminId, expiresAt, createdAt: new Date() });
  return { token: signSessionJwt(sid, adminId, expiresAt), expiresAt };
}

export async function endSession(db: Db, token: string) {
  const c = verifySessionJwt(token);
  if (c) await db.collection("sessions").deleteOne({ tokenHash: hash(c.sid) });
}

// One round trip: the session and its (active) admin together.
export async function sessionAdmin(db: Db, token: string): Promise<Admin | null> {
  const c = verifySessionJwt(token);
  if (!c) return null;
  const [row] = await db.collection("sessions").aggregate<{ admin: Admin[] }>([
    { $match: { tokenHash: hash(c.sid), adminId: new ObjectId(c.sub), expiresAt: { $gt: new Date() } } },
    { $limit: 1 },
    { $lookup: { from: "admins", localField: "adminId", foreignField: "_id", pipeline: [{ $match: { active: true } }, { $project: adminSecretsProjection }], as: "admin" } },
  ]).toArray();
  return row?.admin[0] ?? null;
}

// The login check. The caller validates the input (loginSchema), passes the visitor's IP and sets the cookie.
// The lock is per email and IP, so a stranger's wrong guesses cannot lock the real admin out from their own
// network. Each attempt is recorded before counting, so parallel guesses all see each other and cannot slip
// past the limit. Only attempts from the last 15 minutes count, so the lock ends on time.
// With MFA on, the password alone is not enough: the response says a code is needed (mfaRequired), and a wrong
// code counts as a failed attempt, so the same 5-per-15-minutes lock limits code guessing too.
export async function attemptLogin(db: Db, email: string, password: string, ip: string, otp = "") {
  const attempts = db.collection("loginAttempts");
  const who = { email, ip: hash(ip) };
  const { insertedId } = await attempts.insertOne({ ...who, at: new Date() });
  if ((await attempts.countDocuments({ ...who, at: { $gt: new Date(Date.now() - LOCK_MS) } })) > MAX_FAILURES) {
    await attempts.deleteOne({ _id: insertedId });
    return { error: "Too many failed attempts. Try again in 15 minutes.", code: 429 } as const;
  }

  const admin = await db.collection("admins").findOne({ email, active: true });
  // Same message for unknown email and wrong password, so accounts cannot be enumerated.
  if (!admin || !(await verifyPassword(password, admin.passwordHash))) {
    // Wrong passwords on a real account are audited (only an IP hash, never the password). Unknown emails are not:
    // the auditLogs model requires an actorId. Locked-out (429) tries are not logged, which also caps the growth.
    if (admin) await writeAudit(db, { _id: admin._id, email }, "auth.login_failed", undefined, { ipHash: who.ip });
    return { error: "Email or password is incorrect.", code: 401 } as const;
  }

  const mfa = admin.mfa as MfaRecord | undefined;
  if (mfa?.enabled) {
    if (!otp.trim()) {
      await attempts.deleteOne({ _id: insertedId }); // the password was right; asking for the code is not a failure
      return { error: "Enter the 6-digit code from your authenticator app, or a recovery code.", code: 401, mfaRequired: true } as const;
    }
    const used = await verifySecondFactor(db, admin._id, mfa, otp);
    if (!used) {
      await writeAudit(db, { _id: admin._id, email }, "auth.mfa_failed", undefined, { ipHash: who.ip });
      return { error: "That code is not valid. Try the current code from your app.", code: 401, mfaRequired: true } as const;
    }
    if (used === "recovery") await writeAudit(db, { _id: admin._id, email }, "auth.mfa_recovery_used", undefined, { left: mfa.recoveryHashes.length - 1 });
  }

  await attempts.deleteMany(who);
  const session = await startSession(db, admin._id);
  await db.collection("admins").updateOne({ _id: admin._id }, { $set: { lastLoginAt: new Date() } });
  await writeAudit(db, { _id: admin._id, email }, "auth.login");
  return session;
}
