"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/db";
import { audit } from "@/lib/audit";
import { verifyPassword } from "@/lib/auth/password";
import { createSession, currentAdmin, destroySession } from "@/lib/auth/session";

const MAX_FAILURES = 5; // per email per 15 minutes (TTL index on loginAttempts)

const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(1).max(200),
});

export async function login(_prev: { error?: string } | undefined, form: FormData) {
  const parsed = loginSchema.safeParse({ email: form.get("email"), password: form.get("password") });
  if (!parsed.success) return { error: "Enter a valid email and password." };
  const { email, password } = parsed.data;

  const d = await db();
  if ((await d.collection("loginAttempts").countDocuments({ email })) >= MAX_FAILURES) {
    return { error: "Too many failed attempts. Try again in 15 minutes." };
  }

  const admin = await d.collection("admins").findOne({ email, active: true });
  // Same message for unknown email and wrong password, so accounts cannot be enumerated.
  if (!admin || !(await verifyPassword(password, admin.passwordHash))) {
    await d.collection("loginAttempts").insertOne({ email, at: new Date() });
    return { error: "Email or password is incorrect." };
  }

  await d.collection("loginAttempts").deleteMany({ email });
  await createSession(admin._id);
  await d.collection("admins").updateOne({ _id: admin._id }, { $set: { lastLoginAt: new Date() } });
  await audit({ _id: admin._id, email }, "auth.login");
  redirect("/admin");
}

export async function logout() {
  const admin = await currentAdmin();
  if (admin) await audit(admin, "auth.logout");
  await destroySession();
  redirect("/admin/login");
}
