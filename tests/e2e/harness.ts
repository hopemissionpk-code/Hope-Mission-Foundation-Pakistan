/* eslint-disable @typescript-eslint/no-explicit-any -- untyped Chrome DevTools Protocol JSON */
// E2E harness: the app (working tree, no .env) on its own port against an in-memory MongoDB,
// driven through the Chrome already installed on the machine via the DevTools protocol.
// No live database, no new dependencies. Used by tests/e2e/e2e.test.ts.
import { spawn, execFileSync, type ChildProcess } from "node:child_process";
import { createHash, randomBytes } from "node:crypto";
import { existsSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { MongoClient, type Db, type ObjectId } from "mongodb";
import { MongoMemoryServer } from "mongodb-memory-server";
import { applyModels } from "../../src/lib/models.ts";
import { hashPassword } from "../../src/lib/auth/password.ts";
import { signSessionJwt } from "../../src/lib/auth/sessions.ts";
import { mfaFor } from "../mfa-fixture.ts";

// One random signing key per run, shared by the test server and the sessions seeded below.
const JWT_SECRET = (process.env.JWT_SECRET = randomBytes(48).toString("base64url"));
const MFA_ENCRYPTION_KEY = (process.env.MFA_ENCRYPTION_KEY = randomBytes(32).toString("base64"));
import { roles, type Role } from "../../src/lib/auth/roles.ts";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "../..");
export const PORT = Number(process.env.E2E_PORT) || 3100;
export const BASE = `http://localhost:${PORT}`;
export const PASSWORD = "e2e-test-password-123";
const CHROME = process.env.CHROME_BIN || "google-chrome";
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

// ---------- app + database ----------

export type Env = Awaited<ReturnType<typeof startEnv>>;

export async function startEnv() {
  if (await fetch(BASE).then(() => true, () => false)) throw new Error(`Port ${PORT} is busy; set E2E_PORT`);
  const mongo = await MongoMemoryServer.create();
  const uri = mongo.getUri();
  if (!/^mongodb:\/\/(127\.0\.0\.1|localhost):\d+\/?$/.test(uri)) throw new Error(`Refusing non-local database ${uri}`);
  const client = await MongoClient.connect(uri, { ignoreUndefined: true });
  const db = client.db("hope_mission");
  await applyModels(db);
  const fx = await seed(db);

  // A copy of the working tree beside the project: Next allows one dev server per folder (the developer's
  // may be running), Turbopack needs node_modules inside the root, and the copy has no .env to fall back on.
  const dir = join(dirname(ROOT), `.${ROOT.split("/").at(-1)}-e2e`);
  rmSync(dir, { recursive: true, force: true });
  execFileSync("mkdir", ["-p", dir]);
  execFileSync("cp", ["-r", ...["src", "public", "next.config.ts", "tsconfig.json", "package.json", "next-env.d.ts"].map((f) => join(ROOT, f)), dir]);
  execFileSync("cp", ["-al", join(ROOT, "node_modules"), join(dir, "node_modules")]);
  if (existsSync(join(dir, ".env"))) throw new Error("copy must not contain .env");

  // A production build once up front: no per-route compiling or HMR during the tests.
  const env: NodeJS.ProcessEnv = { PATH: process.env.PATH, HOME: process.env.HOME, DATABASE_URL: uri, NEXT_TELEMETRY_DISABLED: "1", NODE_ENV: "production", JWT_SECRET, MFA_ENCRYPTION_KEY };
  // Async, not execFileSync: a blocked event loop stops draining mongod's log pipe, and the build's queries hang.
  const build = spawn(join(dir, "node_modules/.bin/next"), ["build"], { cwd: dir, env, stdio: ["ignore", "pipe", "pipe"] });
  let buildLog = "";
  build.stdout!.on("data", (d) => (buildLog += d));
  build.stderr!.on("data", (d) => (buildLog += d));
  const code = await new Promise((r) => build.once("exit", r));
  if (code !== 0) throw new Error(`next build failed:\n${buildLog.slice(-4000)}`);
  const next = spawn(join(dir, "node_modules/.bin/next"), ["start", "-p", String(PORT)], { cwd: dir, env, stdio: ["ignore", "pipe", "pipe"], detached: true });
  let log = "";
  next.stdout!.on("data", (d) => (log += d));
  next.stderr!.on("data", (d) => (log += d));
  for (let i = 0; !(await fetch(`${BASE}/admin/login`).then((r) => r.ok, () => false)); i++) {
    if (i > 180 || next.exitCode !== null) throw new Error(`next dev did not start:\n${log.slice(-2000)}`);
    await sleep(1000);
  }

  return {
    db, fx, uri, log: () => log,
    async stop() {
      const exited = new Promise((r) => next.once("exit", r));
      try { process.kill(-next.pid!, "SIGTERM"); } catch {}
      // next start may still hold .next while shutting down; wait (then force) before deleting the copy.
      await Promise.race([exited, sleep(10000).then(() => { try { process.kill(-next.pid!, "SIGKILL"); } catch {} })]);
      await client.close();
      await mongo.stop();
      rmSync(dir, { recursive: true, force: true, maxRetries: 10, retryDelay: 500 });
    },
  };
}

// Synthetic records only. One admin per role, all with PASSWORD.
async function seed(db: Db) {
  const now = new Date();
  const ins = async (c: string, d: object) => (await db.collection(c).insertOne(d)).insertedId as ObjectId;
  const chapter = await ins("chapters", { name: "E2E Lahore", city: "Lahore", province: "Punjab", status: "active", leadership: [], published: true, updatedAt: now, cityLock: "lahore" });
  const admins = {} as Record<Role, ObjectId>;
  const hash = await hashPassword(PASSWORD);
  for (const role of roles) admins[role] = await ins("admins", { email: `${role}@e2e.test`, name: `E2E ${role}`, role, active: true, passwordHash: hash, createdAt: now, ...mfaFor(role), ...(role === "chapter_manager" ? { chapterId: chapter } : {}) });
  const app = (extra: object) => ({ phone: "03001234567", city: "Lahore", province: "Punjab", department: "Finance Team", active: false, consentAt: now, createdAt: now, ...extra });
  return {
    chapter, admins,
    member: await ins("applications", app({ kind: "member", name: "=HYPERLINK(\"http://evil.example\")", email: "approved@e2e.test", status: "approved", memberId: "HMF-E2E-0001", active: true, reviewedAt: now, chapterId: chapter })),
    pendingMember: await ins("applications", app({ kind: "member", name: "Sara Pending", email: "pending@e2e.test", status: "pending", chapterId: chapter })),
    volunteer: await ins("applications", app({ kind: "volunteer", name: "<img src=x onerror=alert(1)>", email: "vol@e2e.test", status: "pending" })),
    message: await ins("messages", { name: "E2E Sender", email: "sender@e2e.test", topic: "Question", message: "A synthetic message for end-to-end tests.", status: "new", read: false, notes: [], createdAt: now }),
    donationToken: "E2Etoken_0123456789abc",
    donation: await ins("donations", { receiptNo: "HM-2026-90001", token: "E2Etoken_0123456789abc", projectSlug: "general", projectTitle: "General Welfare", name: "E2E Donor", whatsapp: "03001234567", amount: 2500, method: "Easypaisa", status: "pending", createdAt: now }),
    otherDonation: await ins("donations", { receiptNo: "HM-2026-90002", token: "E2Eother_0123456789abc", projectSlug: "general", projectTitle: "General Welfare", name: "Other Donor", whatsapp: "03007654321", amount: 999, method: "JazzCash", status: "pending", createdAt: now }),
    request: await ins("chapterRequests", { name: "E2E Requester", email: "req@e2e.test", phone: "03001234567", city: "Sukkur", province: "Sindh", teamSize: 6, plan: "Synthetic plan text for end-to-end tests.", status: "pending", consentAt: now, createdAt: now }),
    project: await ins("projects", { title: "E2E Clean Water", slug: "e2e-clean-water", summary: "Synthetic project.", status: "ongoing", published: true, createdAt: now }),
    task: await ins("tasks", { title: "E2E task", status: "todo", priority: "medium", creatorId: admins.super_admin, createdAt: now, updatedAt: now }),
  };
}

// Seeds a session directly (for role checks that don't need the login page).
export async function sessionCookie(db: Db, adminId: ObjectId) {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + 3600e3);
  await db.collection("sessions").insertOne({ tokenHash: createHash("sha256").update(token).digest("hex"), adminId, expiresAt, createdAt: new Date() });
  return signSessionJwt(token, adminId, expiresAt);
}

// ---------- browser ----------

type Msg = { id?: number; method?: string; params?: any; result?: any; error?: { message: string }; sessionId?: string };

export class Browser {
  private ws!: WebSocket;
  private chrome!: ChildProcess;
  private profile = mkdtempSync(join(tmpdir(), "e2e-chrome-"));
  private seq = 0;
  private pending = new Map<number, { res: (v: any) => void; rej: (e: Error) => void }>();
  private session = "";
  errors: string[] = [];
  failed: string[] = [];

  static async launch() {
    const b = new Browser();
    const port = 9400 + Math.floor(Math.random() * 400);
    b.chrome = spawn(CHROME, ["--headless=new", "--disable-gpu", "--no-sandbox", "--hide-scrollbars", "--no-first-run", `--remote-debugging-port=${port}`, `--user-data-dir=${b.profile}`, "about:blank"], { stdio: "ignore" });
    let url = "";
    for (let i = 0; !url && i < 100; i++) {
      url = await fetch(`http://127.0.0.1:${port}/json/version`).then((r) => r.json()).then((j) => j.webSocketDebuggerUrl, () => "");
      if (!url) await sleep(100);
    }
    b.ws = new WebSocket(url);
    await new Promise((r) => b.ws.addEventListener("open", r));
    b.ws.addEventListener("message", (e) => b.onMessage(JSON.parse(String(e.data))));
    const { targetId } = await b.raw("Target.createTarget", { url: "about:blank" });
    b.session = (await b.raw("Target.attachToTarget", { targetId, flatten: true })).sessionId;
    for (const d of ["Page", "Runtime", "Network", "Log"]) await b.send(`${d}.enable`);
    return b;
  }

  private onMessage(m: Msg) {
    if (m.id && this.pending.has(m.id)) {
      const p = this.pending.get(m.id)!;
      this.pending.delete(m.id);
      return m.error ? p.rej(new Error(m.error.message)) : p.res(m.result);
    }
    if (m.sessionId !== this.session) return;
    if (m.method === "Runtime.exceptionThrown") this.errors.push(m.params.exceptionDetails.exception?.description?.split("\n")[0] ?? m.params.exceptionDetails.text);
    if (m.method === "Runtime.consoleAPICalled" && m.params.type === "error") this.errors.push(m.params.args.map((a: any) => a.value ?? a.description ?? "").join(" ").slice(0, 300));
    if (m.method === "Network.loadingFailed" && !m.params.canceled) this.failed.push(`${m.params.errorText} ${m.params.requestId}`);
    if (m.method === "Network.responseReceived" && m.params.response.status >= 400) this.failed.push(`${m.params.response.status} ${m.params.response.url}`);
  }

  private raw(method: string, params: object = {}, sessionId?: string): Promise<any> {
    const id = ++this.seq;
    return new Promise((res, rej) => {
      this.pending.set(id, { res, rej });
      this.ws.send(JSON.stringify({ id, method, params, sessionId }));
    });
  }
  send(method: string, params: object = {}) { return this.raw(method, params, this.session); }

  async eval<T = any>(expression: string): Promise<T> {
    const r = await this.send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) throw new Error(`page eval failed: ${r.exceptionDetails.exception?.description ?? r.exceptionDetails.text}`);
    return r.result.value;
  }

  // Settled = document complete and URL + text unchanged across two polls.
  async settle() {
    let last = "";
    for (let i = 0; i < 240; i++) {
      await sleep(250);
      const s = await this.eval<string>("document.readyState + '|' + location.href + '|' + (document.body?.innerText.length ?? 0)").catch(() => "");
      if (s.startsWith("complete") && s === last) return;
      last = s;
    }
  }
  // Waits until React has attached to the element, so form events are handled by the app, not the browser.
  async hydrated(selector = "body") {
    for (let i = 0; i < 120; i++) {
      if (await this.eval<boolean>(`(() => { const el = document.querySelector(${JSON.stringify(selector)}); return !!el && Object.keys(el).some((k) => k.startsWith("__react")); })()`)) return;
      await sleep(250);
    }
    throw new Error(`not hydrated: ${selector}`);
  }
  async go(path: string) {
    this.errors = [];
    this.failed = [];
    await this.send("Page.navigate", { url: BASE + path });
    await this.settle();
  }
  path() { return this.eval<string>("location.pathname + location.search"); }
  text() { return this.eval<string>("document.body.innerText"); }
  viewport(width: number, height: number) { return this.send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: width < 600 }); }
  // Pretend to come from this IP (the app reads X-Forwarded-For, as Vercel sets it).
  ip(addr: string) { return this.send("Network.setExtraHTTPHeaders", { headers: { "x-forwarded-for": addr } }); }
  clearCookies() { return this.send("Network.clearBrowserCookies"); }
  async cookie(name: string) { return (await this.send("Network.getCookies", { urls: [BASE] })).cookies.find((c: any) => c.name === name); }
  setCookie(name: string, value: string) { return this.send("Network.setCookie", { name, value, url: BASE }); }
  async screenshot(file: string) { const { data } = await this.send("Page.captureScreenshot", { format: "png" }); (await import("node:fs")).writeFileSync(file, Buffer.from(data, "base64")); }

  // Fills a form field by field (re-querying each time, since React may remount inputs after a select change).
  async fill(formSelector: string, fields: Record<string, string | boolean>) {
    await this.hydrated(formSelector);
    for (const [name, value] of Object.entries(fields)) {
      await this.eval(`(() => {
        const el = document.querySelector(${JSON.stringify(formSelector)}).elements.namedItem(${JSON.stringify(name)});
        if (!el) throw new Error("no field ${name}");
        if (el instanceof RadioNodeList) { [...el].find((r) => r.value === ${JSON.stringify(value)}).click(); return; }
        if (el.type === "checkbox") { if (el.checked !== ${JSON.stringify(value)}) el.click(); return; }
        const proto = el.tagName === "SELECT" ? HTMLSelectElement : el.tagName === "TEXTAREA" ? HTMLTextAreaElement : HTMLInputElement;
        Object.getOwnPropertyDescriptor(proto.prototype, "value").set.call(el, ${JSON.stringify(value)});
        el.dispatchEvent(new Event("input", { bubbles: true }));
        el.dispatchEvent(new Event("change", { bubbles: true }));
      })()`);
      await sleep(60);
    }
  }
  // Submits like a user clicking the button (browser validation applies unless skipValidation).
  async submit(formSelector: string, { button, skipValidation = false }: { button?: string; skipValidation?: boolean } = {}) {
    this.errors = [];
    await this.eval(`(() => {
      const f = document.querySelector(${JSON.stringify(formSelector)});
      if (${skipValidation}) f.noValidate = true;
      const b = ${button ? `[...f.querySelectorAll("button")].find((x) => x.value === ${JSON.stringify(button)})` : `[...f.querySelectorAll("button")].filter((x) => x.type !== "button").at(-1)`};
      f.requestSubmit(b);
    })()`);
    await sleep(400);
    await this.settle();
  }
  async login(email: string, password = PASSWORD) {
    await this.go("/admin/login");
    await this.fill("form", { email, password });
    await this.submit("form");
  }

  async close() {
    try { this.ws.close(); } catch {}
    // Waiting on "exit" alone hangs forever when Chrome has already exited, and the app is never stopped.
    const gone = this.chrome.exitCode !== null || this.chrome.signalCode !== null;
    const exited = gone ? Promise.resolve() : new Promise((r) => this.chrome.once("exit", r));
    this.chrome.kill();
    await exited;
    // Chrome's helper processes can still be writing to the profile for a moment after it exits;
    // a leftover temp folder must not turn a passing run into a failure.
    try { rmSync(this.profile, { recursive: true, force: true, maxRetries: 10, retryDelay: 300 }); } catch (e) { console.warn("e2e: could not remove the Chrome profile", e); }
  }
}
