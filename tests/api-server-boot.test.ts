import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { createRequiredIndexes, testDb } from "./test-db.ts";

// Starts the real src/backend/server.ts process against the in-memory database.
let t: Awaited<ReturnType<typeof testDb>>;
before(async () => (t = await testDb("hope_mission")));
after(() => t?.stop());

function boot(port: number): Promise<{ code: number | null; out: string; health?: unknown }> {
  return new Promise((resolve) => {
    const p = spawn(process.execPath, ["src/backend/server.ts"], { env: { NODE_ENV: "test", PATH: process.env.PATH, DATABASE_URL: `${t.uri}hope_mission`, ALLOWED_ORIGINS: "http://localhost:3000", API_PROXY_SECRET: "x".repeat(32), JWT_SECRET: "j".repeat(32), MFA_ENCRYPTION_KEY: Buffer.alloc(32, 7).toString("base64"), PORT: String(port) } });
    let out = "";
    p.stdout.on("data", async (d) => {
      out += d;
      if (!out.includes("listening")) return;
      const health = await (await fetch(`http://127.0.0.1:${port}/api/v1/health`)).json();
      p.kill();
      resolve({ code: null, out, health });
    });
    p.stderr.on("data", (d) => (out += d));
    p.on("exit", (code) => resolve({ code, out }));
  });
}

test("server refuses to start while required indexes are missing", async () => {
  const r = await boot(4101);
  assert.equal(r.code, 1);
  assert.match(r.out, /Missing indexes/);
});

test("server starts and answers health once indexes exist", async () => {
  await createRequiredIndexes(t.db);
  const r = await boot(4102);
  assert.deepEqual(r.health, { ok: true });
});
