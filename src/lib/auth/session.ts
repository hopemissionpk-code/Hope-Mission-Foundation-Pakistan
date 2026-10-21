import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import type { ObjectId } from "mongodb";
import { db } from "@/lib/db";
import { can, type Permission, type Role } from "@/lib/auth/roles";

export const SESSION_COOKIE = "hm_admin";
const TTL_MS = 8 * 60 * 60 * 1000; // 8h, sliding is not needed for an admin tool

export type Admin = { _id: ObjectId; email: string; name: string; role: Role; active: boolean; chapterId?: ObjectId };

// Chapter admins only see records of their assigned chapter; everyone else is unscoped.
// A chapter admin without an assigned chapter sees nothing.
export function chapterScope(admin: Admin, field = "chapterId"): Record<string, unknown> {
  if (admin.role !== "chapter_manager") return {};
  return { [field]: admin.chapterId ?? "__none__" };
}

// The cookie holds a random token; only its hash is stored, so a DB leak cannot be replayed as a session.
const hash = (token: string) => createHash("sha256").update(token).digest("hex");

export async function createSession(adminId: ObjectId) {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + TTL_MS);
  await (await db()).collection("sessions").insertOne({ tokenHash: hash(token), adminId, expiresAt, createdAt: new Date() });
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: expiresAt,
  });
}

export async function destroySession() {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) await (await db()).collection("sessions").deleteOne({ tokenHash: hash(token) });
  jar.delete(SESSION_COOKIE);
}

export async function currentAdmin(): Promise<Admin | null> {
  await connection(); // per-request: reads the clock and the session
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const d = await db();
  const session = await d.collection("sessions").findOne({ tokenHash: hash(token), expiresAt: { $gt: new Date() } });
  if (!session) return null;
  const admin = await d.collection<Admin>("admins").findOne({ _id: session.adminId, active: true }, { projection: { passwordHash: 0 } });
  return admin;
}

// Call at the top of every admin page and server action.
export async function requireAdmin(permission: Permission = "dashboard.view"): Promise<Admin> {
  const admin = await currentAdmin();
  if (!admin) redirect("/admin/login");
  if (!can(admin.role, permission)) redirect("/admin?denied=1");
  return admin;
}
