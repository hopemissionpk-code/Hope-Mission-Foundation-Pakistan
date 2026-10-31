import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { can, type Permission } from "@/lib/auth/roles";
import { mfaRequired } from "@/lib/auth/mfa";
import type { Admin } from "@/lib/auth/scope";
import { endSession, SESSION_COOKIE, sessionAdmin } from "@/lib/auth/sessions";

export { chapterScope, type Admin } from "@/lib/auth/scope";
export { SESSION_COOKIE } from "@/lib/auth/sessions";

// Session records and cookie options live in src/lib/auth/sessions.ts, shared with the Express API.
export async function destroySession() {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) await endSession(await db(), token);
  jar.delete(SESSION_COOKIE);
}

// cache(): the layout and the page both check the session; one lookup per request instead of two (each is 2 Atlas round trips).
export const currentAdmin = cache(async (): Promise<Admin | null> => {
  await connection(); // per-request: reads the clock and the session
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  return sessionAdmin(await db(), token);
});

// Call at the top of every admin page and server action. Roles that must use MFA are sent to set it up
// first; only the setup page itself passes { mfaSetup: true }.
export async function requireAdmin(permission: Permission = "dashboard.view", opts: { mfaSetup?: boolean } = {}): Promise<Admin> {
  const admin = await currentAdmin();
  if (!admin) redirect("/admin/login");
  if (!opts.mfaSetup && mfaRequired(admin.role) && !admin.mfa?.enabled) redirect("/admin/security");
  if (!can(admin.role, permission)) redirect("/admin?denied=1");
  return admin;
}
