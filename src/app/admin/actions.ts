"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { loginSchema } from "@/lib/schemas/admin";
import { db } from "@/lib/db";
import { audit } from "@/lib/audit";
import { currentAdmin, destroySession } from "@/lib/auth/session";
import { attemptLogin, cookieOptions, SESSION_COOKIE } from "@/lib/auth/sessions";
import { clientIp } from "@/lib/public-forms";

// Lockout, password check, session and audit live in src/lib/auth/sessions.ts, shared with the Express API.
export async function login(_prev: { error?: string; mfaRequired?: boolean } | undefined, form: FormData) {
  const parsed = loginSchema.safeParse({ email: form.get("email"), password: form.get("password"), otp: form.get("otp") ?? undefined });
  if (!parsed.success) return { error: "Enter a valid email and password." };
  const r = await attemptLogin(await db(), parsed.data.email, parsed.data.password, await clientIp(), parsed.data.otp);
  if ("error" in r) return { error: r.error, mfaRequired: "mfaRequired" in r };
  (await cookies()).set(SESSION_COOKIE, r.token, cookieOptions(r.expiresAt));
  redirect("/admin");
}

export async function logout() {
  const admin = await currentAdmin();
  if (admin) await audit(admin, "auth.logout");
  await destroySession();
  redirect("/admin/login");
}
