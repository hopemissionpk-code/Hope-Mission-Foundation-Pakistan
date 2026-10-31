// Admin sessions and login, shared by the Next app and the Express API (no Next imports), so both
// create, read and end exactly the same session records and set the same cookie.
import { createHash, randomBytes } from "node:crypto";
import type { Db, ObjectId } from "mongodb";
import { writeAudit } from "../admin/core.ts";
import { verifyPassword } from "./password.ts";
import type { Admin } from "./scope.ts";

export const SESSION_COOKIE = "hm_admin";
const TTL_MS = 8 * 60 * 60 * 1000; // 8h, sliding is not needed for an admin tool
const MAX_FAILURES = 5; // per email within LOCK_MS
const LOCK_MS = 15 * 60 * 1000; // matches the TTL index on loginAttempts.at, which only cleans up

// Secure in production as before; callers may also force it (e.g. the request arrived over HTTPS).
export const cookieOptions = (expires: Date, secure = process.env.NODE_ENV === "production") => ({ httpOnly: true, secure, sameSite: "lax" as const, path: "/", expires });

// The cookie holds a random token; only its hash is stored, so a DB leak cannot be replayed as a session.
const hash = (token: string) => createHash("sha256").update(token).digest("hex");

export async function startSession(db: Db, adminId: ObjectId) {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + TTL_MS);
  await db.collection("sessions").insertOne({ tokenHash: hash(token), adminId, expiresAt, createdAt: new Date() });
  return { token, expiresAt };
}

export async function endSession(db: Db, token: string) {
  await db.collection("sessions").deleteOne({ tokenHash: hash(token) });
}

// One round trip: the session and its (active) admin together.
export async function sessionAdmin(db: Db, token: string): Promise<Admin | null> {
  const [row] = await db.collection("sessions").aggregate<{ admin: Admin[] }>([
    { $match: { tokenHash: hash(token), expiresAt: { $gt: new Date() } } },
    { $limit: 1 },
    { $lookup: { from: "admins", localField: "adminId", foreignField: "_id", pipeline: [{ $match: { active: true } }, { $project: { passwordHash: 0 } }], as: "admin" } },
  ]).toArray();
  return row?.admin[0] ?? null;
}

// The login check. The caller validates the input (loginSchema), passes the visitor's IP and sets the cookie.
// The lock is per email and IP, so a stranger's wrong guesses cannot lock the real admin out from their own
// network. Each attempt is recorded before counting, so parallel guesses all see each other and cannot slip
// past the limit. Only attempts from the last 15 minutes count, so the lock ends on time.
export async function attemptLogin(db: Db, email: string, password: string, ip: string) {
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

  await attempts.deleteMany(who);
  const session = await startSession(db, admin._id);
  await db.collection("admins").updateOne({ _id: admin._id }, { $set: { lastLoginAt: new Date() } });
  await writeAudit(db, { _id: admin._id, email }, "auth.login");
  return session;
}
