// Entry point: node src/backend/server.ts
// Env: DATABASE_URL, ALLOWED_ORIGINS (comma-separated, e.g. https://example.org,http://localhost:3000), PORT,
// API_PROXY_SECRET (same value as the Next app; it signs the visitor IP that src/proxy.ts forwards).
import { createApp } from "./app.ts";
import { checkIndexes, connect } from "./db.ts";

const uri = process.env.DATABASE_URL;
const allowedOrigins = (process.env.ALLOWED_ORIGINS ?? "").split(",").map((s) => s.trim()).filter(Boolean);
if (!uri) throw new Error("DATABASE_URL is not set");
if (!allowedOrigins.length) throw new Error("ALLOWED_ORIGINS is not set");
const proxySecret = process.env.API_PROXY_SECRET ?? "";
if (proxySecret.length < 32) throw new Error("API_PROXY_SECRET must be at least 32 characters");
if ((process.env.JWT_SECRET ?? "").length < 32) throw new Error("JWT_SECRET must be at least 32 characters");
if (Buffer.from(process.env.MFA_ENCRYPTION_KEY ?? "", "base64").length !== 32) throw new Error("MFA_ENCRYPTION_KEY must be 32 random bytes, base64-encoded");

const { db } = await connect(uri);
const missing = await checkIndexes(db);
if (missing.length) {
  console.error(`Missing indexes (start the Next app once to create them):\n  ${missing.join("\n  ")}`);
  process.exit(1);
}

const port = Number(process.env.PORT) || 4000;
createApp({ db, allowedOrigins, proxySecret }).listen(port, () => console.log(`API listening on :${port}`));
