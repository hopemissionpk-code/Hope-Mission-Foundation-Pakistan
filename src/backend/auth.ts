import type { NextFunction, Request, Response } from "express";
import type { Db } from "mongodb";
import { can, type Permission } from "../lib/auth/roles.ts";
import type { Admin } from "../lib/auth/scope.ts";
import { SESSION_COOKIE, sessionAdmin } from "../lib/auth/sessions.ts";

// Same cookie and session records as the Next app (src/lib/auth/sessions.ts), so one login works in both.

export function readCookie(req: Request, name: string): string | undefined {
  for (const part of (req.headers.cookie ?? "").split(";")) {
    const [k, ...v] = part.trim().split("=");
    if (k !== name) continue;
    try {
      return decodeURIComponent(v.join("="));
    } catch {
      return undefined; // malformed cookie: treated as signed out (401), not a server error
    }
  }
}

export async function currentAdmin(db: Db, req: Request): Promise<Admin | null> {
  const token = readCookie(req, SESSION_COOKIE);
  return token ? sessionAdmin(db, token) : null;
}

// 401 without a valid session, 403 without the permission; the admin is left on res.locals.admin.
export const requireAdmin = (db: Db, permission: Permission = "dashboard.view") =>
  async (req: Request, res: Response, next: NextFunction) => {
    const admin = await currentAdmin(db, req);
    if (!admin) return res.status(401).json({ error: "Please sign in." });
    if (!can(admin.role, permission)) return res.status(403).json({ error: "You do not have access to this." });
    res.locals.admin = admin;
    next();
  };
