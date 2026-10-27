import { timingSafeEqual } from "node:crypto";
import express, { type NextFunction, type Request, type Response } from "express";
import helmet from "helmet";
import type { Db } from "mongodb";
import { z } from "zod";
import { AdminError } from "../lib/admin/core.ts";
import { adminRoutes } from "./admin.ts";
import { authRoutes } from "./auth-routes.ts";
import { publicRoutes } from "./public.ts";

type AppOptions = { db: Db; allowedOrigins: string[]; proxySecret: string };

// The visitor's IP for rate limiting. X-Forwarded-For is never trusted: the client controls it and the
// Next rewrite passes it through. Only the IP that src/proxy.ts signs with the shared secret is used;
// any other request (e.g. straight to the API) is limited by its own socket address.
export const clientIp = (secret: string) => (req: Request): string => {
  const given = Buffer.from(req.get("x-hm-proxy-secret") ?? "");
  const expected = Buffer.from(secret);
  if (expected.length > 0 && given.length === expected.length && timingSafeEqual(given, expected)) return req.get("x-hm-client-ip") || "unknown";
  return req.socket.remoteAddress ?? "unknown";
};

// Cookie-authenticated API, so every state-changing request must come from our own site (CSRF).
// Browsers always send Origin on POST/PATCH/DELETE; a missing one is treated as foreign.
const sameOrigin = (allowed: string[]) => (req: Request, res: Response, next: NextFunction) => {
  if (["GET", "HEAD", "OPTIONS"].includes(req.method)) return next();
  if (!allowed.includes(req.get("origin") ?? "")) return res.status(403).json({ error: "Request blocked." });
  next();
};

export function createApp({ db, allowedOrigins, proxySecret }: AppOptions) {
  const app = express();
  app.disable("x-powered-by");
  app.use(helmet());
  app.use(express.json({ limit: "100kb" }));
  app.use(sameOrigin(allowedOrigins));

  const api = express.Router();
  api.get("/health", (_req, res) => res.json({ ok: true }));
  api.use(publicRoutes(db, clientIp(proxySecret)));
  api.use("/admin", authRoutes(db, clientIp(proxySecret)));
  api.use("/admin", adminRoutes(db));
  app.use("/api/v1", api);

  app.use((_req, res) => res.status(404).json({ error: "Not found." }));
  app.use(errorHandler);
  return app;
}

// Express recognises an error handler by its four parameters, so _next must stay.
// eslint-disable-next-line @typescript-eslint/no-unused-vars
export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction) {
  if (err instanceof AdminError) return res.status(err.code).json({ error: err.message });
  if (err instanceof z.ZodError) return res.status(400).json({ error: "Please fix the highlighted fields.", fieldErrors: z.flattenError(err).fieldErrors });
  const e = err as { type?: string; status?: number; code?: number };
  if (e.type === "entity.too.large") return res.status(413).json({ error: "Request is too large." });
  if (e.type === "entity.parse.failed") return res.status(400).json({ error: "Invalid JSON." });
  if (e.code === 11000) return res.status(409).json({ error: "This record already exists." });
  console.error(err);
  res.status(500).json({ error: "Something went wrong. Please try again." });
}
