import { test } from "node:test";
import assert from "node:assert/strict";
import config, { securityHeaders } from "../next.config.ts";

const get = (k: string) => securityHeaders.find((h) => h.key === k)?.value ?? "";

test("every route gets the security headers", async () => {
  const rules = await config.headers!();
  assert.deepEqual(rules.map((r) => r.source), ["/:path*"]);
});

test("CSP blocks framing, plugins, foreign scripts and foreign form posts", () => {
  const csp = get("Content-Security-Policy");
  for (const d of ["default-src 'self'", "frame-ancestors 'none'", "object-src 'none'", "base-uri 'self'", "form-action 'self'", "connect-src 'self'"]) assert.ok(csp.includes(d), d);
  assert.ok(!/script-src[^;]*(https?:|\*)/.test(csp), "no foreign script hosts");
  assert.equal(get("X-Frame-Options"), "DENY");
  assert.equal(get("X-Content-Type-Options"), "nosniff");
});
