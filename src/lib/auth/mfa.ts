// TOTP two-factor authentication (RFC 6238: SHA-1, 6 digits, 30 s), shared by the Next app and the Express API.
// The TOTP secret is stored encrypted (AES-256-GCM, key MFA_ENCRYPTION_KEY); recovery codes only as SHA-256 hashes.
// Never log a secret, an OTP code or a recovery code.
import { createCipheriv, createDecipheriv, createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import type { Db, ObjectId } from "mongodb";
import type { Role } from "./roles.ts";
import { verifyPassword } from "./password.ts";
import { writeAudit } from "../admin/core.ts";

export const MFA_REQUIRED_ROLES: readonly Role[] = ["super_admin", "admin"];
// Optional only under `next dev` (local testing); the live site and the API always require it.
export const mfaRequired = (role: Role) => process.env.NODE_ENV !== "development" && MFA_REQUIRED_ROLES.includes(role);

export type MfaRecord = { enabled: true; secret: string; recoveryHashes: string[]; lastStep: number; enabledAt: Date };

// ---- encryption of the stored secret ----
function key() {
  const k = Buffer.from(process.env.MFA_ENCRYPTION_KEY ?? "", "base64");
  if (k.length !== 32) throw new Error("MFA_ENCRYPTION_KEY must be 32 random bytes, base64-encoded");
  return k;
}
export function encryptSecret(plain: string) {
  const iv = randomBytes(12);
  const c = createCipheriv("aes-256-gcm", key(), iv);
  const data = Buffer.concat([c.update(plain, "utf8"), c.final()]);
  return ["v1", iv.toString("base64url"), c.getAuthTag().toString("base64url"), data.toString("base64url")].join(".");
}
export function decryptSecret(stored: string) {
  const [v, iv, tag, data] = stored.split(".");
  if (v !== "v1") throw new Error("Unknown MFA secret format");
  const d = createDecipheriv("aes-256-gcm", key(), Buffer.from(iv, "base64url"));
  d.setAuthTag(Buffer.from(tag, "base64url"));
  return Buffer.concat([d.update(Buffer.from(data, "base64url")), d.final()]).toString("utf8");
}

// ---- TOTP ----
const B32 = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
export function base32Encode(buf: Buffer) {
  let bits = 0, value = 0, out = "";
  for (const byte of buf) {
    value = (value << 8) | byte;
    bits += 8;
    while (bits >= 5) { out += B32[(value >>> (bits - 5)) & 31]; bits -= 5; }
  }
  return bits > 0 ? out + B32[(value << (5 - bits)) & 31] : out;
}
function base32Decode(s: string) {
  let bits = 0, value = 0;
  const out: number[] = [];
  for (const ch of s.replace(/=+$/, "").toUpperCase()) {
    const i = B32.indexOf(ch);
    if (i < 0) throw new Error("bad base32");
    value = (value << 5) | i;
    bits += 5;
    if (bits >= 8) { out.push((value >>> (bits - 8)) & 255); bits -= 8; }
  }
  return Buffer.from(out);
}

export const newSecret = () => base32Encode(randomBytes(20));
export const currentStep = (now = Date.now()) => Math.floor(now / 30_000);

export function totp(secret: string, step: number) {
  const msg = Buffer.alloc(8);
  msg.writeBigUInt64BE(BigInt(step));
  const h = createHmac("sha1", base32Decode(secret)).update(msg).digest();
  const o = h[h.length - 1] & 15;
  return String((h.readUInt32BE(o) & 0x7fffffff) % 1_000_000).padStart(6, "0");
}

// The matching time step (current ±1 for clock drift), or null.
export function matchStep(secret: string, code: string, now = Date.now()): number | null {
  if (!/^\d{6}$/.test(code)) return null;
  const step = currentStep(now);
  for (const s of [step - 1, step, step + 1]) {
    if (timingSafeEqual(Buffer.from(totp(secret, s)), Buffer.from(code))) return s;
  }
  return null;
}

export const otpauthUri = (email: string, secret: string) =>
  `otpauth://totp/${encodeURIComponent(`Hope Mission:${email}`)}?secret=${secret}&issuer=${encodeURIComponent("Hope Mission")}&algorithm=SHA1&digits=6&period=30`;

// ---- recovery codes ----
const normalize = (code: string) => code.replace(/[\s-]/g, "").toUpperCase();
export const hashRecovery = (code: string) => createHash("sha256").update(normalize(code)).digest("hex");
// 10 codes of 40 random bits each, shown once as XXXX-XXXX.
export function newRecoveryCodes() {
  return Array.from({ length: 10 }, () => base32Encode(randomBytes(5)).replace(/^(.{4})/, "$1-"));
}

// Checks a TOTP code (no reuse of a step already accepted) or a recovery code (consumed on use).
// Both updates are atomic, so the same code cannot be accepted twice by parallel requests.
export async function verifySecondFactor(db: Db, adminId: ObjectId, mfa: MfaRecord, input: string): Promise<"totp" | "recovery" | null> {
  const code = input.trim();
  const step = matchStep(decryptSecret(mfa.secret), code.replace(/\s/g, ""));
  if (step !== null) {
    const r = await db.collection("admins").updateOne({ _id: adminId, "mfa.lastStep": { $lt: step } }, { $set: { "mfa.lastStep": step } });
    return r.modifiedCount === 1 ? "totp" : null;
  }
  if (normalize(code).length !== 8) return null;
  const h = hashRecovery(code);
  const r = await db.collection("admins").updateOne({ _id: adminId, "mfa.recoveryHashes": h }, { $pull: { "mfa.recoveryHashes": h } } as object);
  return r.modifiedCount === 1 ? "recovery" : null;
}

// What every admin read must leave out: the password hash and all MFA secrets (mfa.enabled stays).
export const adminSecretsProjection = { passwordHash: 0, "mfa.secret": 0, "mfa.recoveryHashes": 0, "mfa.pending": 0 } as const;

// ---- enrollment and disable (callers check the session; these check everything else) ----
type Who = { _id: ObjectId; email: string; role: Role };
type Fail = { error: string };
const PENDING_MS = 15 * 60 * 1000;

// A fresh secret, kept as "pending" until the admin proves their app shows the right code.
export async function startEnrollment(db: Db, me: Who): Promise<Fail | { secret: string; uri: string }> {
  const r = await db.collection("admins").updateOne({ _id: me._id, "mfa.enabled": { $ne: true } }, { $set: { "mfa.pending": { secret: encryptSecret(newSecret()), at: new Date() } } });
  if (r.matchedCount !== 1) return { error: "Two-factor authentication is already on." };
  const a = await db.collection("admins").findOne({ _id: me._id }, { projection: { "mfa.pending": 1 } });
  const secret = decryptSecret(a!.mfa.pending.secret);
  return { secret, uri: otpauthUri(me.email, secret) };
}

// Turns MFA on once a code from the pending secret checks out; returns the recovery codes (shown once).
export async function confirmEnrollment(db: Db, me: Who, code: string): Promise<Fail | { recoveryCodes: string[] }> {
  const a = await db.collection("admins").findOne({ _id: me._id }, { projection: { mfa: 1 } });
  const pending = a?.mfa?.pending as { secret: string; at: Date } | undefined;
  if (a?.mfa?.enabled) return { error: "Two-factor authentication is already on." };
  if (!pending || Date.now() - pending.at.getTime() > PENDING_MS) return { error: "Setup expired. Start again." };
  const step = matchStep(decryptSecret(pending.secret), code.replace(/\s/g, ""));
  if (step === null) return { error: "That code is not valid. Check your phone's time and try the current code." };
  const recoveryCodes = newRecoveryCodes();
  const mfa: MfaRecord = { enabled: true, secret: pending.secret, recoveryHashes: recoveryCodes.map(hashRecovery), lastStep: step, enabledAt: new Date() };
  const r = await db.collection("admins").updateOne({ _id: me._id, "mfa.enabled": { $ne: true }, "mfa.pending.secret": pending.secret }, { $set: { mfa } });
  if (r.modifiedCount !== 1) return { error: "Setup changed in another tab. Start again." };
  await writeAudit(db, me, "auth.mfa_enabled");
  return { recoveryCodes };
}

// Needs the password and a current code (or recovery code). Roles that must use MFA cannot turn it off.
export async function disableMfa(db: Db, me: Who, password: string, code: string): Promise<Fail | { ok: string }> {
  if (mfaRequired(me.role)) return { error: "Two-factor authentication is required for your role." };
  const a = await db.collection("admins").findOne({ _id: me._id });
  if (!a?.mfa?.enabled) return { error: "Two-factor authentication is already off." };
  if (!(await verifyPassword(password, a.passwordHash)) || !(await verifySecondFactor(db, me._id, a.mfa, code))) {
    await writeAudit(db, me, "auth.mfa_disable_failed");
    return { error: "Password or code is incorrect." };
  }
  await db.collection("admins").updateOne({ _id: me._id }, { $unset: { mfa: "" } });
  await writeAudit(db, me, "auth.mfa_disabled");
  return { ok: "Two-factor authentication is off." };
}
