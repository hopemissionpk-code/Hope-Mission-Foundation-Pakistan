// The visitor's IP for the per-IP form rate limit, read the same way by the server actions and by
// src/proxy.ts (which hands it to the Express API). Trustworthy only where the host overwrites these
// headers with the real client address (Vercel does); a self-hosted reverse proxy must do the same.
export const clientIpFrom = (h: Headers) => h.get("x-forwarded-for")?.split(",")[0].trim() || h.get("x-real-ip") || "unknown";
