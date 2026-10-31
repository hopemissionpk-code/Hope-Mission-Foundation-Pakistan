// Admin sign-in for the API: same lockout, messages, session records, cookie and audit as the
// Next login/logout actions (logic in src/lib/auth/sessions.ts). POSTs pass the same-origin check.
import express from "express";
import type { Db } from "mongodb";
import { writeAudit } from "../lib/admin/core.ts";
import { attemptLogin, cookieOptions, endSession, SESSION_COOKIE, sessionAdmin } from "../lib/auth/sessions.ts";
import { loginSchema } from "../lib/schemas/admin.ts";
import { readCookie, requireAdmin } from "./auth.ts";

export function authRoutes(db: Db, ipOf: (req: express.Request) => string) {
  const r = express.Router();

  r.post("/login", async (req, res) => {
    const p = loginSchema.safeParse({ email: req.body?.email, password: req.body?.password, otp: req.body?.otp });
    if (!p.success) return res.status(400).json({ error: "Enter a valid email and password." });
    const result = await attemptLogin(db, p.data.email, p.data.password, ipOf(req), p.data.otp);
    if ("error" in result) return res.status(result.code).json({ error: result.error, ...("mfaRequired" in result && { mfaRequired: true }) });
    // The token travels only in the httpOnly cookie, never in the body.
    // Secure whenever the site was reached over HTTPS, not only when NODE_ENV says production.
    const https = req.secure || req.get("x-forwarded-proto") === "https" || process.env.NODE_ENV === "production";
    res.cookie(SESSION_COOKIE, result.token, cookieOptions(result.expiresAt, https)).json({ ok: true });
  });

  r.post("/logout", async (req, res) => {
    const token = readCookie(req, SESSION_COOKIE);
    if (token) {
      const admin = await sessionAdmin(db, token);
      if (admin) await writeAudit(db, admin, "auth.logout");
      await endSession(db, token);
    }
    res.clearCookie(SESSION_COOKIE, { path: "/" }).status(204).end();
  });

  r.get("/me", requireAdmin(db), (_req, res) => {
    const { _id, email, name, role, active, chapterId } = res.locals.admin;
    res.json({ admin: { _id, email, name, role, active, chapterId } });
  });

  return r;
}
