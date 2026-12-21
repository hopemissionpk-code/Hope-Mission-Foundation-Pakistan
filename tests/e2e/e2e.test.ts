// End-to-end: real Chrome against the app on its own port with an in-memory database (tests/e2e/harness.ts).
// Run: npm run test:e2e   (needs Google Chrome; set CHROME_BIN for another path, E2E_PORT for another port)
import { after, before, describe, test, type TestContext } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { ObjectId } from "mongodb";
import { BASE, Browser, PASSWORD, sessionCookie, startEnv, type Env } from "./harness.ts";
import { codeNow } from "../mfa-fixture.ts";
import { currentStep, totp } from "../../src/lib/auth/mfa.ts";

const ARTIFACTS = join(tmpdir(), "hope-mission-e2e");
mkdirSync(ARTIFACTS, { recursive: true });
let env: Env;
let b: Browser;
before(async () => {
  env = await startEnv();
  b = await Browser.launch();
});
after(async () => {
  await b?.close();
  await env?.stop();
});

// Every test leaves a screenshot behind when it fails.
function e2e(name: string, fn: (t: TestContext) => Promise<void>, opts: { todo?: string } = {}) {
  test(name, opts, async (t) => {
    try {
      await fn(t);
    } catch (e) {
      const file = join(ARTIFACTS, `${name.replace(/[^\w]+/g, "-").slice(0, 80)}.png`);
      await b.screenshot(file).catch(() => {});
      (e as Error).message += `\n  screenshot: ${file}`;
      throw e;
    }
  });
}

const DEV_NOISE = /Download the React DevTools|\[HMR\]|\[Fast Refresh\]/;
const pageErrors = () => b.errors.filter((e) => !DEV_NOISE.test(e));
const failedRequests = () => b.failed.filter((f) => !/\/api\/track|favicon|__nextjs/.test(f));
const IP = (() => { let n = 10; return () => `198.51.100.${n++}`; })();
const signedOut = async () => { await b.clearCookies(); };
const asAdmin = async (role: keyof Env["fx"]["admins"]) => { await b.clearCookies(); await b.setCookie("hm_admin", await sessionCookie(env.db, env.fx.admins[role])); };
const NOT_FOUND = /could not be found/i;

// ---------- 1. Every public page at three widths ----------
const publicPages = ["/", "/about", "/projects", "/ongoing-projects", "/blood-donation", "/blood-donation/register", "/blood-donation/host-camp", "/blood-donation/need-blood", "/structure", "/chapters", "/get-involved", "/join/member", "/join/volunteer", "/contact", "/donate"];
const widths = [[375, 812, "mobile"], [768, 1024, "tablet"], [1366, 900, "desktop"]] as const;

describe("public pages", () => {
  for (const [w, h, label] of widths) {
    describe(label, () => {
      before(async () => { await signedOut(); await b.ip(IP()); await b.viewport(w, h); });
      for (const path of publicPages) {
        e2e(`${path} @${label}`, async () => {
          assert.equal((await fetch(BASE + path)).status, 200);
          await b.go(path);
          const page = await b.eval<{ h1: number; h1Visible: boolean; lang: string; overflow: number; credit: boolean; noAlt: number; unlabelled: string[]; brokenImgs: string[] }>(`(() => {
            const visible = (el) => !!el && el.getBoundingClientRect().height > 0 && getComputedStyle(el).visibility !== "hidden";
            const h1 = document.querySelectorAll("h1");
            const controls = [...document.querySelectorAll("main input:not([type=hidden]):not([name=website]), main select, main textarea")];
            return {
              h1: h1.length, h1Visible: visible(h1[0]), lang: document.documentElement.lang,
              overflow: document.documentElement.scrollWidth - innerWidth,
              credit: visible([...document.querySelectorAll("footer a")].find((a) => a.textContent.includes("TechCognify"))),
              noAlt: [...document.images].filter((i) => !i.hasAttribute("alt")).length,
              unlabelled: controls.filter((c) => !(c.labels?.length || c.getAttribute("aria-label") || c.getAttribute("aria-labelledby"))).map((c) => c.name),
              brokenImgs: [...document.images].filter((i) => i.complete && i.naturalWidth === 0 && i.loading !== "lazy").map((i) => i.currentSrc || i.src),
            };
          })()`);
          assert.equal(page.h1, 1, "exactly one h1");
          assert.ok(page.h1Visible, "h1 visible");
          assert.match(page.lang, /^en(-|$)/);
          assert.ok(page.overflow <= 1, `horizontal overflow ${page.overflow}px`);
          assert.ok(page.credit, "TechCognify credit visible in the footer");
          assert.equal(page.noAlt, 0, "every image has alt");
          assert.deepEqual(page.unlabelled, [], "form controls have labels");
          assert.deepEqual(page.brokenImgs, [], "no broken images");
          assert.deepEqual(pageErrors(), [], "no console errors");
          assert.deepEqual(failedRequests(), [], "no failed requests");
        });
      }
    });
  }
});

// ---------- 2. Journeys ----------
describe("journey A: public browsing", () => {
  before(async () => { await signedOut(); await b.viewport(1366, 900); });
  e2e("desktop: home → About → Projects → Our Structure → City Chapters → Get Involved → join pages", async () => {
    await b.go("/");
    for (const [href, title] of [["/about", /about/i], ["/projects", /project/i], ["/structure", /structure/i], ["/chapters", /chapter/i], ["/get-involved", /involved|join|help/i]] as const) {
      await b.hydrated("header");
      await b.eval(`document.querySelector('header a[href="${href}"]').click()`);
      await b.settle();
      assert.equal(await b.path(), href);
      assert.match(await b.eval<string>("document.title"), title);
      assert.ok(await b.eval<boolean>("document.querySelector('h1')?.getBoundingClientRect().height > 0"), "h1 visible");
    }
    for (const kind of ["member", "volunteer"]) {
      assert.ok(await b.eval(`!!document.querySelector('main a[href^="/join/${kind}"]')`), `link to /join/${kind}`);
    }
    await b.eval(`document.querySelector('main a[href^="/join/volunteer"]').click()`);
    await b.settle();
    assert.match(await b.path(), /^\/join\/volunteer/);
  });

  e2e("mobile: the Menu button opens the navigation and its links work", async () => {
    await b.viewport(375, 812);
    await b.go("/");
    await b.hydrated("header");
    await b.eval(`[...document.querySelectorAll("header summary, header button")].find((x) => /menu/i.test(x.textContent)).click()`);
    await b.settle();
    const href = await b.eval<string>(`(() => { const a = [...document.querySelectorAll('a[href="/contact"]')].find((a) => a.getBoundingClientRect().height > 0); a.click(); return a.getAttribute("href"); })()`);
    await b.settle();
    assert.equal(await b.path(), href);
    await b.viewport(1366, 900);
  });

  e2e("keyboard: Tab reaches a visible link with a focus style", async () => {
    await b.go("/");
    await b.hydrated();
    await b.send("Input.dispatchKeyEvent", { type: "keyDown", key: "Tab", code: "Tab", windowsVirtualKeyCode: 9 });
    await b.send("Input.dispatchKeyEvent", { type: "keyUp", key: "Tab", code: "Tab", windowsVirtualKeyCode: 9 });
    const f = await b.eval<{ tag: string; visible: boolean; outline: string }>(`(() => { const el = document.activeElement; const s = getComputedStyle(el); return { tag: el.tagName, visible: el.getBoundingClientRect().height > 0, outline: s.outlineStyle + " " + s.boxShadow }; })()`);
    assert.match(f.tag, /^(A|BUTTON)$/);
    assert.ok(f.visible);
    assert.ok(!/^none none$/.test(f.outline), `focus indicator: ${f.outline}`);
  });
});

const person = { name: "Ayesha Khan", phone: "0300-1234567", profession: "Teacher", education: "BSc", skills: "Teaching and event planning", chapterPreference: "Lahore" };
const appForm = (kind: "member" | "volunteer", email: string) => ({
  ...person, email, province: "Punjab", city: "Lahore", dateOfBirth: "1995-05-01", department: "Finance Team",
  ...(kind === "volunteer" ? { availability: "Weekends", experience: "None" } : {}), consent: true,
});

for (const kind of ["member", "volunteer"] as const) {
  describe(`journey ${kind === "member" ? "B: membership" : "C: volunteering"}`, () => {
    before(async () => { await signedOut(); await b.viewport(1366, 900); });

    e2e("valid application shows the success state and is stored as pending", async () => {
      await b.ip(IP());
      await b.go(`/join/${kind}`);
      await b.fill("main form", appForm(kind, `${kind}.ok@e2e.test`));
      await b.submit("main form");
      assert.match(await b.text(), /Your application has been received/);
      const rec = await env.db.collection("applications").findOne({ email: `${kind}.ok@e2e.test` });
      assert.equal(rec?.kind, kind);
      assert.equal(rec?.status, "pending");
      assert.ok(rec?.consentAt instanceof Date);
    });

    e2e("missing fields are blocked in the browser and nothing is sent", async () => {
      await b.ip(IP());
      await b.go(`/join/${kind}`);
      await b.fill("main form", { name: "Ali Raza" });
      await b.submit("main form");
      assert.ok(await b.eval<number>(`document.querySelectorAll("main form :invalid").length`) > 0);
      assert.doesNotMatch(await b.text(), /received/);
      assert.equal(await env.db.collection("applications").countDocuments({ name: "Ali Raza" }), 0);
    });

    e2e("server-side validation shows field messages and keeps the typed values", async () => {
      await b.ip(IP());
      await b.go(`/join/${kind}`);
      await b.fill("main form", { ...appForm(kind, `${kind}.bad@e2e.test`), name: "A1", dateOfBirth: "2024-01-01" });
      await b.submit("main form", { skipValidation: true });
      const t = await b.text();
      assert.match(t, /Use letters only/);
      assert.match(t, /at least 12 years old/);
      assert.equal(await b.eval(`document.querySelector('main form [name=email]').value`), `${kind}.bad@e2e.test`);
      assert.equal(await env.db.collection("applications").countDocuments({ email: `${kind}.bad@e2e.test` }), 0);
    });
  });
}

describe("journey C: repeated submissions", () => {
  e2e("a double click on submit stores one volunteer application", async () => {
    await b.ip(IP());
    await b.go("/join/volunteer");
    await b.fill("main form", appForm("volunteer", "double@e2e.test"));
    await b.eval(`(() => { const f = document.querySelector("main form"); const btn = [...f.querySelectorAll("button")].at(-1); btn.click(); btn.click(); })()`);
    await b.settle();
    assert.equal(await env.db.collection("applications").countDocuments({ email: "double@e2e.test" }), 1);
  });

  e2e("applying again with the same email is refused with a message", async () => {
    await b.ip(IP());
    await b.go("/join/volunteer");
    await b.fill("main form", appForm("volunteer", "double@e2e.test"));
    await b.submit("main form");
    assert.match(await b.text(), /already have an application with this email/);
    assert.equal(await env.db.collection("applications").countDocuments({ email: "double@e2e.test" }), 1);
  });
});

const chapterReq = (email: string) => ({ name: "Bilal Ahmed", email, phone: "03001234567", province: "Sindh", city: "Sukkur", profession: "Engineer", teamSize: "8", plan: "Monthly ration drives and blood donation camps in Sukkur.", consent: true });

describe("journey D: chapter requests", () => {
  before(async () => { await signedOut(); await b.viewport(1366, 900); });
  e2e("valid request shows success and is stored", async () => {
    await b.ip(IP());
    await b.go("/chapters");
    await b.fill("main form", chapterReq("chapter.ok@e2e.test"));
    await b.submit("main form");
    assert.match(await b.text(), /Your chapter request has been received/);
    assert.equal((await env.db.collection("chapterRequests").findOne({ email: "chapter.ok@e2e.test" }))?.status, "pending");
  });
  e2e("team size out of range and a short plan show messages", async () => {
    await b.ip(IP());
    await b.go("/chapters");
    await b.fill("main form", { ...chapterReq("chapter.bad@e2e.test"), teamSize: "900", plan: "too short" });
    await b.submit("main form", { skipValidation: true });
    const t = await b.text();
    assert.match(t, /500 or fewer/);
    assert.match(t, /at least 20 characters/);
  });
  e2e("an open request with the same email is refused", async () => {
    await b.ip(IP());
    await b.go("/chapters");
    await b.fill("main form", chapterReq("chapter.ok@e2e.test"));
    await b.submit("main form");
    assert.match(await b.text(), /already have an open chapter request/);
    assert.equal(await env.db.collection("chapterRequests").countDocuments({ email: "chapter.ok@e2e.test" }), 1);
  });
  e2e("the 6th request from one IP is refused and stores nothing; another IP still works", async () => {
    const ip = IP();
    await b.ip(ip);
    for (let i = 0; i < 6; i++) {
      await b.go("/chapters");
      await b.fill("main form", chapterReq(`limit${i}@e2e.test`));
      await b.submit("main form");
    }
    assert.match(await b.text(), /Too many submissions/);
    assert.equal(await env.db.collection("chapterRequests").countDocuments({ email: /^limit\d@e2e\.test$/ }), 5);
    await b.ip(IP());
    await b.go("/chapters");
    await b.fill("main form", chapterReq("limit-other@e2e.test"));
    await b.submit("main form");
    assert.match(await b.text(), /received/);
  });
});

const contact = { name: "Muhammad Ali", email: "ali@e2e.test", phone: "0300-1234567", topic: "Volunteering", message: "I would like to know how I can help in Lahore." };
describe("journey E: contact", () => {
  before(async () => { await signedOut(); await b.viewport(1366, 900); });
  e2e("valid message shows the confirmation and is stored as new", async () => {
    await b.ip(IP());
    await b.go("/contact");
    await b.fill("main form", contact);
    await b.submit("main form");
    assert.match(await b.text(), /Thank you!/);
    assert.equal((await env.db.collection("messages").findOne({ topic: "Volunteering" }))?.status, "new");
  });
  e2e("invalid input shows safe messages (no stack traces or internals)", async () => {
    await b.ip(IP());
    await b.go("/contact");
    await b.fill("main form", { ...contact, email: "not-an-email", message: "short" });
    await b.submit("main form", { skipValidation: true });
    const t = await b.text();
    assert.match(t, /valid email/);
    assert.match(t, /too short/);
    assert.doesNotMatch(t, /Error:|at \w+ \(|mongo|zod|stack/i);
  });
  e2e("5 messages in a row succeed, the 6th is refused", async () => {
    await b.ip(IP());
    const seen = [];
    for (let i = 0; i < 6; i++) {
      await b.go("/contact");
      await b.fill("main form", { ...contact, message: `${contact.message} Seq ${i}` });
      await b.submit("main form");
      seen.push(/Thank you!/.test(await b.text()) ? "ok" : /Too many/.test(await b.text()) ? "limited" : "other");
    }
    assert.deepEqual(seen, ["ok", "ok", "ok", "ok", "ok", "limited"]);
    assert.equal(await env.db.collection("messages").countDocuments({ message: / Seq \d$/ }), 5);
  });
  e2e("honeypot: a filled hidden field looks successful but stores nothing", async () => {
    await b.ip(IP());
    await b.go("/contact");
    await b.fill("main form", { ...contact, topic: "Honeypot", website: "http://spam.example" });
    await b.submit("main form");
    assert.equal(await env.db.collection("messages").countDocuments({ topic: "Honeypot" }), 0);
  });
});

describe("journey F: donations", () => {
  before(async () => { await signedOut(); await b.viewport(1366, 900); });
  e2e("the donate page lists every payment method and the account details", async () => {
    await b.go("/donate");
    const t = await b.text();
    for (const m of ["UBL", "Easypaisa", "JazzCash"]) assert.match(t, new RegExp(m));
    const methods = await b.eval<string[]>(`[...document.querySelectorAll("main form [name=method]")].map((o) => o.value).filter(Boolean)`);
    assert.deepEqual(methods, ["UBL bank transfer", "Easypaisa", "JazzCash", "Cash to our team"]);
  });
  e2e("submitting a donation opens its receipt (no payment is made: the site only records it)", async () => {
    await b.ip(IP());
    await b.go("/donate");
    await b.fill("main form", { project: "general", name: "Test Donor", whatsapp: "03001112223", amount: "1,500", method: "Easypaisa", reference: "E2E-TX-1" });
    await b.submit("main form");
    // Dev mode compiles the receipt page on first visit, so the redirect can land after settle().
    for (let i = 0; i < 60 && (await b.path()) === "/donate"; i++) await new Promise((r) => setTimeout(r, 500));
    await b.settle();
    const path = await b.path();
    assert.match(path, /^\/donate\/receipt\/[\w-]{22}$/);
    const t = await b.text();
    assert.match(t, /PKR 1,500/);
    assert.match(t, /Awaiting confirmation/);
    const d = await env.db.collection("donations").findOne({ reference: "E2E-TX-1" });
    assert.equal(d?.status, "pending");
    assert.equal(path.split("/").at(-1), d?.token);
  });
  e2e("amount below the minimum is refused with a message", async () => {
    await b.ip(IP());
    await b.go("/donate");
    await b.fill("main form", { project: "general", name: "Test Donor", whatsapp: "03001112223", amount: "50", method: "Easypaisa" });
    await b.submit("main form", { skipValidation: true });
    assert.match(await b.text(), /smallest amount is PKR 100/);
  });
  e2e("a valid receipt token shows only that donation", async () => {
    await b.go(`/donate/receipt/${env.fx.donationToken}`);
    const t = await b.text();
    assert.match(t, /HM-2026-90001/);
    assert.match(t, /E2E Donor/);
    assert.doesNotMatch(t, /Other Donor|HM-2026-90002|03007654321/);
    assert.ok(!(await b.eval<string>("document.documentElement.outerHTML")).includes(String(env.fx.donation)), "no database id in the page");
  });
  for (const bad of ["E2Etoken_0123456789abd", "short", "E2Etoken_0123456789ab%27", ""]) {
    e2e(`receipt with ${bad ? `token "${bad}"` : "no token"} is a 404 with no donor data`, async () => {
      const r = await fetch(`${BASE}/donate/receipt/${bad}`);
      assert.equal(r.status, 404);
      const html = await r.text();
      assert.doesNotMatch(html, /E2E Donor|Other Donor|HM-2026-9000/);
    });
  }
});

// ---------- 3. Admin ----------
describe("journey G: authentication", () => {
  before(async () => { await signedOut(); await b.viewport(1366, 900); });
  e2e("signed out, /admin redirects to the login page", async () => {
    await b.go("/admin");
    assert.match(await b.path(), /^\/admin\/login/);
  });
  e2e("wrong password and unknown email get the same message", async () => {
    await b.login("admin@e2e.test", "wrong-password-1");
    assert.match(await b.text(), /Email or password is incorrect/);
    await b.login("nobody@e2e.test", "wrong-password-1");
    assert.match(await b.text(), /Email or password is incorrect/);
  });
  e2e("keyboard-only sign-in (Tab, type, Enter) reaches the dashboard", async () => {
    await env.db.collection("admins").updateOne({ email: "super_admin@e2e.test" }, { $set: { "mfa.lastStep": 0 } });
    await b.go("/admin/login");
    await b.hydrated("form");
    await b.eval(`document.querySelector("form [name=email]").focus()`);
    await b.send("Input.insertText", { text: "super_admin@e2e.test" });
    await b.send("Input.dispatchKeyEvent", { type: "keyDown", key: "Tab", code: "Tab", windowsVirtualKeyCode: 9 });
    await b.send("Input.dispatchKeyEvent", { type: "keyUp", key: "Tab", code: "Tab", windowsVirtualKeyCode: 9 });
    await b.send("Input.insertText", { text: PASSWORD });
    await b.send("Input.dispatchKeyEvent", { type: "keyDown", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13, text: "\r" });
    await b.send("Input.dispatchKeyEvent", { type: "keyUp", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13 });
    await new Promise((r) => setTimeout(r, 500));
    await b.settle();
    // Super admins use MFA: the code field appears and takes focus; type the code and press Enter.
    await b.send("Input.insertText", { text: codeNow() });
    await b.send("Input.dispatchKeyEvent", { type: "keyDown", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13, text: "\r" });
    await b.send("Input.dispatchKeyEvent", { type: "keyUp", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13 });
    await new Promise((r) => setTimeout(r, 500));
    await b.settle();
    assert.equal(await b.path(), "/admin");
    const c = await b.cookie("hm_admin");
    assert.ok(c?.httpOnly, "httpOnly");
    assert.equal(c?.sameSite, "Lax");
    assert.ok(!(await b.eval<string>("document.cookie")).includes("hm_admin"));
  });
  e2e("the admin area has no TechCognify credit", async () => {
    await b.go("/admin");
    assert.ok(!(await b.text()).includes("TechCognify"));
  });
  e2e("logout ends the session; the old cookie is useless afterwards", async () => {
    await b.go("/admin");
    const token = (await b.cookie("hm_admin")).value as string;
    await b.hydrated("body");
    await b.eval(`[...document.querySelectorAll("form button")].find((x) => /log ?out|sign ?out/i.test(x.textContent)).click()`);
    await new Promise((r) => setTimeout(r, 500));
    await b.settle();
    assert.match(await b.path(), /^\/admin\/login/);
    await b.setCookie("hm_admin", token);
    await b.go("/admin/donations");
    assert.match(await b.path(), /^\/admin\/login/);
  });
  e2e("5 wrong passwords lock that account only", async () => {
    for (let i = 0; i < 5; i++) await b.login("reports_reviewer@e2e.test", "wrong-password-1");
    await b.login("reports_reviewer@e2e.test");
    assert.match(await b.text(), /Too many failed attempts/);
    await b.login("project_manager@e2e.test");
    assert.equal(await b.path(), "/admin");
  });
});

describe("two-factor authentication", () => {
  const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
  e2e("a central admin needs the code after the password, then lands on the dashboard", async () => {
    await b.clearCookies();
    await env.db.collection("admins").updateOne({ email: "admin@e2e.test" }, { $set: { "mfa.lastStep": 0 } });
    await b.login("admin@e2e.test");
    assert.match(await b.path(), /^\/admin\/login/);
    assert.ok(await b.eval<boolean>(`!!document.querySelector("input[name=otp]")`), "code field shown");
    assert.equal(await b.cookie("hm_admin"), undefined, "no session before the code");
    await b.fill("form", { email: "admin@e2e.test", password: PASSWORD, otp: codeNow() });
    await b.submit("form");
    assert.equal(await b.path(), "/admin");
  });
  e2e("a super admin without MFA is held on the setup page until they enrol", async () => {
    const id = (await env.db.collection("admins").insertOne({ email: "fresh-super@e2e.test", name: "Fresh Super", role: "super_admin", active: true, passwordHash: "x", createdAt: new Date() })).insertedId;
    await b.clearCookies();
    await b.setCookie("hm_admin", await sessionCookie(env.db, id));
    await b.go("/admin/members");
    assert.equal(await b.path(), "/admin/security");
    assert.match(await b.text(), /must use two-factor/);
    await b.eval(`[...document.querySelectorAll("button")].find((x) => /Set up/.test(x.textContent)).click()`);
    for (let i = 0; i < 50 && !(await b.eval<boolean>(`!!document.querySelector("form code")`)); i++) await sleep(100);
    const secret = await b.eval<string>(`document.querySelector("form code").textContent`);
    await b.fill("form", { code: totp(secret, currentStep()) });
    await b.submit("form");
    assert.match(await b.text(), /Two-factor authentication is on/);
    assert.equal(await b.eval<number>(`document.querySelectorAll("[aria-label='Recovery codes'] li").length`), 10);
    await b.go("/admin/members");
    assert.equal(await b.path(), "/admin/members");
  });
});

const adminPages = () => {
  const f = env.fx;
  return ["/admin", "/admin/analytics", "/admin/visitors", "/admin/audit", "/admin/users", "/admin/members", `/admin/members/${f.member}`, `/admin/members/${f.member}/card`,
    "/admin/volunteers", `/admin/volunteers/${f.volunteer}`, "/admin/donations", `/admin/donations/${f.donation}`, "/admin/messages", `/admin/messages/${f.message}`,
    "/admin/chapters", "/admin/chapters/new", `/admin/chapters/${f.chapter}`, "/admin/chapter-requests", `/admin/chapter-requests/${f.request}`,
    "/admin/projects", "/admin/projects/new", `/admin/projects/${f.project}`, "/admin/tasks", "/admin/tasks/new", `/admin/tasks/${f.task}`];
};

describe("admin pages at three widths", () => {
  for (const [w, h, label] of widths) {
    e2e(`all 25 admin pages render without errors or overflow @${label}`, async () => {
      await asAdmin("super_admin");
      await b.viewport(w, h);
      const problems: string[] = [];
      for (const p of adminPages()) {
        await b.go(p);
        const overflow = await b.eval<number>("document.documentElement.scrollWidth - innerWidth");
        const t = await b.text();
        if ((await b.path()) !== p) problems.push(`${p}: ended at ${await b.path()}`);
        if (NOT_FOUND.test(t) || /Something went wrong|Application error/.test(t)) problems.push(`${p}: error page`);
        if (overflow > 1) problems.push(`${p}: overflow ${overflow}px`);
        if (pageErrors().length) problems.push(`${p}: console ${pageErrors()[0]}`);
        if (failedRequests().length) problems.push(`${p}: request ${failedRequests()[0]}`);
        if (t.includes("TechCognify")) problems.push(`${p}: credit present`);
      }
      assert.deepEqual(problems, []);
    });
  }
});

describe("journey H: lists, details and roles", () => {
  before(async () => { await asAdmin("super_admin"); await b.viewport(1366, 900); });
  for (const section of ["members", "volunteers", "donations", "messages", "chapters", "chapter-requests", "tasks"]) {
    e2e(`${section}: clicking the first row opens that record`, async () => {
      await b.go(`/admin/${section}`);
      await b.hydrated("main");
      const href = await b.eval<string | null>(`(() => { const a = [...document.querySelectorAll('main a[href^="/admin/${section}/"]')].find((a) => /^\\/admin\\/${section}\\/[0-9a-f]{24}$/.test(a.getAttribute("href"))); if (!a) return null; a.click(); return a.getAttribute("href"); })()`);
      assert.ok(href, "a row link exists");
      await b.settle();
      assert.equal(await b.path(), href);
      const id = href!.split("/").at(-1)!;
      const coll = { members: "applications", volunteers: "applications", donations: "donations", messages: "messages", chapters: "chapters", "chapter-requests": "chapterRequests", tasks: "tasks" }[section]!;
      const rec = await env.db.collection(coll).findOne({ _id: new ObjectId(id) });
      const label = String(rec?.receiptNo ?? rec?.title ?? rec?.name);
      assert.ok((await b.text()).includes(label), `page shows ${label}`);
    });
  }
  e2e("stored HTML in a record is shown as text, never run", async () => {
    await b.go(`/admin/volunteers/${env.fx.volunteer}`);
    assert.ok((await b.text()).includes("<img src=x onerror=alert(1)>"));
    assert.equal(await b.eval<number>(`document.querySelectorAll('main img[src="x"]').length`), 0);
  });
  for (const p of ["/admin/members/0123456789abcdef01234567", "/admin/members/not-an-id", "/admin/donations/0123456789abcdef01234567", "/admin/tasks/0123456789abcdef01234567"]) {
    e2e(`nonexistent or malformed id ${p} shows not found`, async () => {
      await b.go(p);
      assert.match(await b.text(), NOT_FOUND);
    });
  }
  // Streamed pages send 200 before notFound() runs (documented Next.js behaviour), so check what matters:
  // the not-found page is shown, it is marked noindex, and none of the record's data is sent.
  e2e("a missing admin record shows the not-found page, marked noindex", async () => {
    const r = await fetch(`${BASE}/admin/members/0123456789abcdef01234567`, { headers: { cookie: `hm_admin=${await sessionCookie(env.db, env.fx.admins.super_admin)}` }, redirect: "manual" });
    const html = await r.text();
    assert.match(html, /<meta name="robots" content="noindex"/);
    assert.match(html, /not found|could not be found|404/i);
  });

  // Data each role must not see; finance officers are allowed donations.
  const secret = (role: string) => role === "finance_officer" ? /approved@e2e\.test|HMF-E2E-0001|scrypt\$/ : /HM-2026-90001|E2E Donor|approved@e2e\.test|scrypt\$/;
  const blocked: Record<string, string[]> = {
    content_manager: ["/admin/donations", "/admin/users", "/admin/audit", "/admin/members", "/admin/chapters/new"],
    finance_officer: ["/admin/members", "/admin/users"],
    chapter_manager: ["/admin/chapters/new", "/admin/donations", "/admin/chapter-requests"],
    reports_reviewer: ["/admin/members", "/admin/donations", "/admin/messages"],
  };
  for (const [role, pages] of Object.entries(blocked)) {
    e2e(`${role} is kept out of ${pages.length} pages and sees no restricted data`, async () => {
      await asAdmin(role as keyof Env["fx"]["admins"]);
      for (const p of pages) {
        await b.go(p);
        assert.notEqual(await b.path(), p, `${role} reached ${p}`);
        assert.doesNotMatch(await b.text(), secret(role));
      }
    });
  }
  e2e("chapter manager sees their chapter's members but not a record outside it", async () => {
    await asAdmin("chapter_manager");
    await b.go("/admin/members");
    assert.match(await b.text(), /HMF-E2E-0001/);
    await b.go(`/admin/volunteers/${env.fx.volunteer}`);
    assert.match(await b.text(), NOT_FOUND);
  });
  e2e("content manager's menu hides what they can't open", async () => {
    await asAdmin("content_manager");
    await b.go("/admin");
    const links = await b.eval<string[]>(`[...document.querySelectorAll("nav a")].map((a) => a.getAttribute("href"))`);
    assert.ok(!links.some((h) => /donations|users|audit|members/.test(h)), links.join(" "));
  });
});

describe("co-founder message", () => {
  for (const page of ["/about", "/structure"]) {
    e2e(`${page} shows the co-founder's message with his photo`, async () => {
      await signedOut();
      await b.go(page);
      const t = await b.text();
      assert.match(t, /Co-Founder’s Message/);
      assert.match(t, /humanity is not merely a word; it is a responsibility/);
      assert.ok(await b.eval<boolean>(`[...document.images].some((i) => i.alt === "Hafiz Talha Abubakar" && i.complete && i.naturalWidth > 0)`), "photo loads");
    });
  }
});

describe("journey I: creating records", () => {
  before(async () => { await asAdmin("super_admin"); await b.viewport(1366, 900); });
  const formWith = (field: string) => `main form:has([name=${field}])`;
  e2e("chapter: valid → saved; a second active chapter in that city is refused", async () => {
    await b.go("/admin/chapters/new");
    await b.fill(formWith("province"), { name: "E2E Multan", city: "Multan", province: "Punjab" });
    await b.submit(formWith("province"));
    assert.ok(await env.db.collection("chapters").findOne({ name: "E2E Multan" }));
    await b.go("/admin/chapters/new");
    await b.fill(formWith("province"), { name: "E2E Multan Two", city: "Multan", province: "Punjab" });
    await b.submit(formWith("province"));
    assert.equal(await env.db.collection("chapters").countDocuments({ name: "E2E Multan Two" }), 0);
    assert.match(await b.text(), /already|exception|city/i);
  });
  e2e("task: valid → saved; a too-short title is refused", async () => {
    await b.go("/admin/tasks/new");
    await b.fill(formWith("priority"), { title: "E2E follow-up", priority: "high", dueDate: "2026-12-01" });
    await b.submit(formWith("priority"));
    assert.equal((await env.db.collection("tasks").findOne({ title: "E2E follow-up" }))?.priority, "high");
    await b.go("/admin/tasks/new");
    await b.fill(formWith("priority"), { title: "ab" });
    await b.submit(formWith("priority"), { skipValidation: true });
    assert.equal(await env.db.collection("tasks").countDocuments({ title: "ab" }), 0);
    assert.match(await b.text(), /at least 3 characters/);
  });
  e2e("task with a goal and an uploaded photo appears as a card on the home page", async () => {
    await b.go("/admin/tasks/new");
    await b.fill(formWith("priority"), { title: "Test card", description: "Testing new target cards.", goal: "10000", raised: "2500" });
    // Picks a real photo in the file input, as a user would.
    await b.eval(`(async () => {
      const blob = await (await fetch("/impact/children-meal.jpeg")).blob();
      const dt = new DataTransfer();
      dt.items.add(new File([blob], "card.jpg", { type: "image/jpeg" }));
      const input = document.querySelector("main form input[type=file]");
      input.files = dt.files;
      input.dispatchEvent(new Event("change", { bubbles: true }));
    })()`);
    for (let i = 0; i < 50 && !(await b.eval<string>(`document.querySelector("input[name=photoData]").value`)); i++) await new Promise((r) => setTimeout(r, 100));
    await b.submit(formWith("priority"));
    const task = await env.db.collection("tasks").findOne({ title: "Test card" });
    assert.equal(task?.public, true, "new tasks are public by default");
    assert.match(String(task?.photo), /^\/api\/images\/[0-9a-f]{24}$/);
    await b.go("/");
    const t = await b.text();
    assert.match(t, /Test card/);
    assert.match(t, /25% funded/);
    // The card is below the fold and its photo lazy-loads, so bring it into view and wait.
    const img = `[...document.images].find((i) => i.src.includes(encodeURIComponent(${JSON.stringify(task!.photo)})))`;
    await b.eval(`${img}.scrollIntoView({ block: "center", inline: "center" })`);
    let loaded = false;
    for (let i = 0; i < 50 && !loaded; i++) { loaded = await b.eval<boolean>(`(() => { const i = ${img}; return i.complete && i.naturalWidth > 0; })()`); if (!loaded) await new Promise((r) => setTimeout(r, 100)); }
    assert.ok(loaded, "card photo loads");
    await b.screenshot(join(ARTIFACTS, "test-card-home.png"));
  });
  e2e("ongoing projects page: hero slide per project, cards in a grid with the totals", async () => {
    await b.go("/ongoing-projects");
    // textContent, not innerText: CSS uppercases eyebrows and hides the other carousel slides.
    const t = await b.eval<string>("document.body.textContent");
    assert.match(t, /Ongoing project · Rs 2,500 of Rs 10,000 raised/, "hero slide for the Test card");
    assert.match(t, /Total target Rs 10,000 · Raised Rs 2,500/);
    assert.ok(await b.eval<boolean>(`!!document.querySelector("section.bg-paper ul.grid")`), "cards are a grid");
    assert.equal(await b.eval<number>(`document.querySelectorAll("section.bg-paper [aria-label='Next projects']").length`), 0, "no slider arrows in the grid");
    const links = await b.eval<string[]>(`[...document.querySelectorAll("section.bg-paper article a")].map((a) => a.getAttribute("href"))`);
    assert.ok(links.length && links.every((h) => /^(\/donate\?project=[\w-]+#donate-form|\/blood-donation)$/.test(h ?? "")), `targets preselect their project on donate: ${links}`);
    // A public task without a goal ("E2E follow-up") gets a card without a progress bar.
    const noGoal = await b.eval<{ bar: boolean } | null>(`(() => { const a = [...document.querySelectorAll("section.bg-paper article")].find((x) => x.textContent.includes("E2E follow-up")); return a && { bar: !!a.querySelector("[role=progressbar]") }; })()`);
    assert.deepEqual(noGoal, { bar: false });
    assert.equal(await b.eval<number>("document.documentElement.scrollWidth - innerWidth"), 0, "no overflow");
  });
  e2e("home page: targets slider keeps its arrows and links to the ongoing page; nav says Ongoing Projects", async () => {
    await b.go("/");
    assert.match(await b.text(), /This Month's Targets/i); // the eyebrow is uppercased by CSS
    assert.ok(await b.eval<boolean>(`!!document.querySelector("[aria-label='Next projects']")`));
    assert.ok(await b.eval<boolean>(`[...document.querySelectorAll("main a")].some((a) => a.getAttribute("href") === "/ongoing-projects" && /See all ongoing projects/.test(a.textContent))`));
    assert.ok(await b.eval<boolean>(`[...document.querySelectorAll("nav[aria-label=Main] a")].some((a) => a.getAttribute("href") === "/ongoing-projects" && a.textContent.trim() === "Ongoing Projects")`));
  });
  e2e("task photo: edit form shows it, removing it leaves the card with a placeholder", async () => {
    const task = (await env.db.collection("tasks").findOne({ title: "Test card" }))!;
    await b.go(`/admin/tasks/${task._id}`);
    assert.ok(await b.eval<boolean>(`!!document.querySelector("img[alt='Card photo preview']")`), "current photo previewed");
    await b.eval(`(() => { const c = [...document.querySelectorAll("main input[type=checkbox]")].find((x) => x.closest("label")?.textContent.includes("Remove current photo")); c.click(); })()`);
    await b.submit(formWith("priority"));
    const after = (await env.db.collection("tasks").findOne({ _id: task._id }))!;
    assert.equal(after.photo, undefined);
    assert.equal(await env.db.collection("images").countDocuments(), 0, "old image deleted");
    await b.go("/ongoing-projects");
    assert.match(await b.text(), /Photo · Test card/, "card shows the placeholder");
  });
  e2e("approving a pending member assigns a member ID and audits it", async () => {
    await b.go(`/admin/members/${env.fx.pendingMember}`);
    await b.hydrated("main form");
    await b.submit("main form:has(button[value=approved])", { button: "approved" });
    const m = await env.db.collection("applications").findOne({ _id: env.fx.pendingMember });
    assert.equal(m?.status, "approved");
    assert.ok(m?.memberId);
    assert.ok(await env.db.collection("auditLogs").findOne({ target: { $regex: String(env.fx.pendingMember) } }));
  });
});

describe("journey J: CSV exports", () => {
  const download = (kind: string) => b.eval<{ status: number; type: string; disposition: string; cache: string; body: string; redirected: boolean }>(
    `fetch("/admin/${kind}/export").then(async (r) => ({ status: r.status, type: r.headers.get("content-type") ?? "", disposition: r.headers.get("content-disposition") ?? "", cache: r.headers.get("cache-control") ?? "", redirected: r.redirected, body: await r.text() }))`);
  for (const kind of ["members", "volunteers"]) {
    e2e(`${kind}: a UTF-8 CSV attachment with the expected columns`, async () => {
      await asAdmin("super_admin");
      await b.go("/admin");
      const r = await download(kind);
      assert.equal(r.status, 200);
      assert.equal(r.type, "text/csv; charset=utf-8");
      assert.match(r.disposition, new RegExp(`^attachment; filename="Hope-Mission-Foundation-Pakistan-${kind[0].toUpperCase()}${kind.slice(1)}-\\d{4}-\\d{2}-\\d{2}\\.csv"$`));
      assert.match(r.cache, /no-store/);
      const [header, ...rows] = r.body.trimEnd().split("\r\n");
      assert.equal(header, "Member ID,Name,Email,Phone,City,Province,Department,Status,Active,Applied,Decided");
      assert.ok(rows.length >= 1);
    });
    e2e(`${kind}: signed-out and unauthorised users get no CSV`, async () => {
      await signedOut();
      await b.go("/admin/login");
      const anon = await download(kind);
      assert.ok(anon.redirected && !anon.type.includes("csv"), "signed out → login page");
      await asAdmin("content_manager");
      await b.go("/admin");
      const cm = await download(kind);
      assert.ok(!cm.type.includes("csv") && !cm.body.includes("Member ID,"), "content manager gets no CSV");
    });
  }
  e2e("formula-looking names are neutralised in the export", async () => {
    await asAdmin("super_admin");
    await b.go("/admin");
    const r = await download("members");
    assert.ok(r.body.includes(`"'=HYPERLINK(""http://evil.example"")"`), r.body.split("\r\n")[1]);
  });
});

// ---------- 4. Visit tracking ----------
describe("visit tracking", () => {
  const track = (body: string, ip: string, method = "POST") =>
    fetch(`${BASE}/api/track`, { method, headers: { "content-type": "application/json", "user-agent": "Mozilla/5.0 Firefox/140", "x-forwarded-for": ip }, body: method === "GET" ? undefined : body });
  const view = (path = "/", sessionId = "e2e-session") => JSON.stringify({ path, sessionId, referrer: "" });

  e2e("browsing records a page view with the visited path", async () => {
    await signedOut();
    await b.ip(IP());
    // The route ignores "HeadlessChrome" as a bot, so browse as ordinary Chrome here.
    await b.send("Emulation.setUserAgentOverride", { userAgent: "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/152.0 Safari/537.36" });
    await b.go("/projects");
    await b.send("Emulation.setUserAgentOverride", { userAgent: "" });
    for (let i = 0; i < 20 && !(await env.db.collection("pageViews").findOne({ path: "/projects" })); i++) await new Promise((r) => setTimeout(r, 250));
    assert.ok(await env.db.collection("pageViews").findOne({ path: "/projects" }));
  });
  e2e("admin pages are never recorded", async () => {
    await asAdmin("super_admin");
    await b.go("/admin/members");
    await new Promise((r) => setTimeout(r, 1000));
    assert.equal(await env.db.collection("pageViews").countDocuments({ path: /^\/admin/ }), 0);
  });
  e2e("when tracking fails, navigation still works", async () => {
    await signedOut();
    await b.send("Network.setBlockedURLs", { urls: ["*/api/track*"] });
    try {
      await b.go("/");
      await b.hydrated("header");
      await b.eval(`document.querySelector('header a[href="/about"]').click()`);
      await b.settle();
      assert.equal(await b.path(), "/about");
      assert.deepEqual(pageErrors(), []);
    } finally {
      await b.send("Network.setBlockedURLs", { urls: [] });
    }
  });
  e2e("sequential views: 300 per IP are kept, the 301st is dropped; another IP is unaffected", async () => {
    const ip = "203.0.113.200";
    for (let i = 0; i < 300; i++) assert.equal((await track(view("/limit"), ip)).status, 204);
    assert.equal(await env.db.collection("pageViews").countDocuments({ path: "/limit" }), 300);
    assert.equal((await track(view("/limit"), ip)).status, 204);
    assert.equal(await env.db.collection("pageViews").countDocuments({ path: "/limit" }), 300);
    assert.equal((await track(view("/limit"), "203.0.113.201")).status, 204);
    assert.equal(await env.db.collection("pageViews").countDocuments({ path: "/limit" }), 301);
  });
  e2e("concurrent views: 320 at once from one IP store at most 300", async () => {
    const statuses = await Promise.all(Array.from({ length: 320 }, () => track(view("/burst"), "203.0.113.230").then((r) => r.status)));
    assert.ok(statuses.every((s) => s === 204), [...new Set(statuses)].join(","));
    const n = await env.db.collection("pageViews").countDocuments({ path: "/burst" });
    assert.ok(n <= 300 && n >= 290, `stored ${n}`);
  });
  e2e("malformed JSON, bad payloads and wrong methods are refused safely", async () => {
    const ip = "203.0.113.210";
    for (const body of ["{bad json", "", "[]", JSON.stringify({ path: "no-slash", sessionId: "s" }), JSON.stringify({ path: "/", sessionId: { $ne: "" } }), JSON.stringify({ path: "/admin", sessionId: "s" })]) {
      const r = await track(body, ip);
      assert.equal(r.status, 400, body);
      assert.equal(await r.text(), "");
    }
    assert.equal((await track("", ip, "GET")).status, 405);
    assert.equal((await track(view(), ip, "PUT")).status, 405);
  });
  e2e("#4: a malformed location header does not crash tracking", async () => {
    const r = await fetch(`${BASE}/api/track`, { method: "POST", headers: { "content-type": "application/json", "user-agent": "Mozilla/5.0", "x-forwarded-for": "203.0.113.220", "x-vercel-ip-city": "%E0%A4%A" }, body: view() });
    const body = await r.text();
    assert.doesNotMatch(body, /mongodb:\/\/|DATABASE_URL|at POST/, "no internals in the response");
    assert.equal(r.status, 204);
  });
  e2e("admin-like paths in other cases are not recorded", async () => {
    await track(JSON.stringify({ path: "/Admin/members", sessionId: "s" }), "203.0.113.221");
    assert.equal(await env.db.collection("pageViews").countDocuments({ path: "/Admin/members" }), 0);
  });
});

describe("journey K: blood donation forms", () => {
  before(async () => { await signedOut(); await b.viewport(1366, 900); });
  const form = (field: string) => `main form:has([name=${field}])`;
  const donor = { name: "Bilal Raza", address: "House 5, Street 2", town: "Gulberg", city: "Lahore", cnic: "35202-1234567-1", age: "28", phone: "03001234567", bloodGroup: "O+" };
  e2e("donor: stored, then listed on the public donor page; a second CNIC registration is refused", async () => {
    await b.ip(IP());
    await b.go("/blood-donation/register");
    await b.fill(form("cnic"), donor);
    await b.submit(form("cnic"));
    assert.match(await b.text(), /JazakAllah/);
    assert.equal((await env.db.collection("bloodDonors").findOne({ cnic: "3520212345671" }) ?? await env.db.collection("bloodDonors").findOne({ name: "Bilal Raza" }))?.bloodGroup, "O+");
    await b.go("/blood-donation/need-blood?city=Lahore");
    assert.match(await b.text(), /Bilal Raza/);
    await b.go("/blood-donation/register");
    await b.fill(form("cnic"), { ...donor, name: "Other Person" });
    await b.submit(form("cnic"));
    assert.match(await b.text(), /already registered/);
    assert.equal(await env.db.collection("bloodDonors").countDocuments({ name: "Other Person" }), 0);
  });
  e2e("camp request is stored", async () => {
    await b.ip(IP());
    await b.go("/blood-donation/host-camp");
    await b.fill(form("institution"), { name: "Sara Khan", phone: "03011234567", institution: "E2E College", city: "Lahore", date: "2026-12-20", donors: "50", note: "Main hall, morning" });
    await b.submit(form("institution"));
    assert.equal((await env.db.collection("bloodRequests").findOne({ institution: "E2E College" }))?.type, "camp");
  });
  e2e("patient blood request is stored", async () => {
    await b.ip(IP());
    await b.go("/blood-donation/need-blood");
    await b.fill(form("hospital"), { patientName: "Ali Patient", bloodGroup: "A+", units: "2", hospital: "E2E Hospital", city: "Lahore", name: "Sara Khan", phone: "03011234567", note: "Urgent surgery" });
    await b.submit(form("hospital"));
    assert.equal((await env.db.collection("bloodRequests").findOne({ hospital: "E2E Hospital" }))?.type, "patient");
  });
  e2e("admin: Add a donor stores it and audits it", async () => {
    await asAdmin("super_admin");
    await b.go("/admin/blood-donors");
    await b.fill(form("cnic"), { ...donor, name: "Admin Added", cnic: "35202-7654321-1" });
    await b.submit(form("cnic"), { skipValidation: true });
    assert.ok(await env.db.collection("bloodDonors").findOne({ name: "Admin Added" }));
    assert.ok(await env.db.collection("auditLogs").findOne({ action: "bloodDonor.create" }));
  });
});

describe("journey L: donating to an ongoing project", () => {
  before(async () => { await signedOut(); await b.viewport(1366, 900); });
  e2e("Support this project → the form has that project chosen → the donation is saved against it", async () => {
    // Created through the admin form, so the site's project cache refreshes like it does for real.
    await asAdmin("super_admin");
    await b.go("/admin/tasks/new");
    await b.fill("main form:has([name=priority])", { title: "E2E Winter Blankets", description: "Blankets for winter.", goal: "50000" });
    await b.submit("main form:has([name=priority])");
    const taskId = (await env.db.collection("tasks").findOne({ title: "E2E Winter Blankets" }))!._id;
    await signedOut();
    await b.ip(IP());
    await b.go(`/donate?project=${taskId}#donate-form`);
    assert.equal(await b.eval<string>(`document.querySelector("main form [name=project]").value`), String(taskId));
    await b.fill("main form", { name: "Project Donor", whatsapp: "03001112224", amount: "2000", method: "JazzCash", reference: "E2E-TASK-1" });
    await b.submit("main form");
    for (let i = 0; i < 60 && (await b.path()) === "/donate"; i++) await new Promise((r) => setTimeout(r, 500));
    const d = await env.db.collection("donations").findOne({ reference: "E2E-TASK-1" });
    assert.equal(d?.projectTitle, "E2E Winter Blankets");
    assert.equal(String(d?.taskId), String(taskId));
    assert.equal(d?.status, "pending");
  });
  e2e("a made-up project id is refused and nothing is saved", async () => {
    await b.ip(IP());
    await b.go("/donate");
    await b.eval(`(() => { const s = document.querySelector("main form [name=project]"); s.add(new Option("fake", "${"a".repeat(24)}")); })()`);
    await b.fill("main form", { project: "a".repeat(24), name: "Fake Donor", whatsapp: "03001112225", amount: "2000", method: "JazzCash", reference: "E2E-FAKE" });
    await b.submit("main form");
    assert.equal(await env.db.collection("donations").countDocuments({ reference: "E2E-FAKE" }), 0);
  });
});

// Every public form: submitted as a visitor, then found on its admin page (fresh, not a stale cached list).
describe("journey M: submissions show up in the admin panel", () => {
  before(async () => { await signedOut(); await b.viewport(1366, 900); });
  const form = (field: string) => `main form:has([name=${field}])`;
  e2e("contact, membership, volunteer, chapter request, blood donor, camp, blood request and donation", async () => {
    const send = async (path: string, sel: string, fields: Record<string, string | boolean>) => {
      await b.ip(IP());
      await b.go(path);
      await b.fill(sel, fields);
      await b.submit(sel);
    };
    await send("/contact", "main form", { ...contact, name: "Zara Admincheck", message: "Checking the admin inbox shows this." });
    await send("/join/member", "main form", { ...appForm("member", "m.admincheck@e2e.test"), name: "Memo Admincheck" });
    await send("/join/volunteer", "main form", { ...appForm("volunteer", "v.admincheck@e2e.test"), name: "Vola Admincheck" });
    await send("/chapters", form("teamSize"), { ...chapterReq("c.admincheck@e2e.test"), name: "Chap Admincheck" });
    await send("/blood-donation/register", form("cnic"), { name: "Donor Admincheck", address: "House 9, Street 3", town: "Saddar", city: "Quetta", cnic: "54400-1111111-1", age: "30", phone: "03001119999", bloodGroup: "B-" });
    await send("/blood-donation/host-camp", form("institution"), { name: "Camp Admincheck", phone: "03011119999", institution: "Admincheck College", city: "Quetta", date: "2026-12-22", donors: "40", note: "Hall booked" });
    await send("/blood-donation/need-blood", form("hospital"), { patientName: "Patient Admincheck", bloodGroup: "B-", units: "1", hospital: "Admincheck Hospital", city: "Quetta", name: "Req Admincheck", phone: "03021119999", note: "Needed tomorrow" });
    await send("/donate", "main form", { project: "general", name: "Pay Admincheck", whatsapp: "03031119999", amount: "3000", method: "Easypaisa", reference: "E2E-ADMINCHECK" });
    for (let i = 0; i < 60 && (await b.path()) === "/donate"; i++) await new Promise((r) => setTimeout(r, 500));

    // Stored in MongoDB...
    const db = env.db;
    assert.ok(await db.collection("messages").findOne({ name: "Zara Admincheck" }), "contact message stored");
    assert.ok(await db.collection("applications").findOne({ email: "m.admincheck@e2e.test", kind: "member" }), "member stored");
    assert.ok(await db.collection("applications").findOne({ email: "v.admincheck@e2e.test", kind: "volunteer" }), "volunteer stored");
    assert.ok(await db.collection("chapterRequests").findOne({ email: "c.admincheck@e2e.test" }), "chapter request stored");
    assert.ok(await db.collection("bloodDonors").findOne({ name: "Donor Admincheck" }), "blood donor stored");
    assert.ok(await db.collection("bloodRequests").findOne({ institution: "Admincheck College", type: "camp" }), "camp request stored");
    assert.ok(await db.collection("bloodRequests").findOne({ hospital: "Admincheck Hospital", type: "patient" }), "blood request stored");
    assert.ok(await db.collection("donations").findOne({ reference: "E2E-ADMINCHECK", status: "pending" }), "donation stored");

    // ...and listed on the admin pages.
    await asAdmin("super_admin");
    for (const [path, name] of [
      ["/admin/messages", "Zara Admincheck"],
      ["/admin/members", "Memo Admincheck"],
      ["/admin/volunteers", "Vola Admincheck"],
      ["/admin/chapter-requests", "Chap Admincheck"],
      ["/admin/blood-donors", "Donor Admincheck"],
      ["/admin/blood-donors?view=camp", "Admincheck College"],
      ["/admin/blood-donors?view=patient", "Admincheck Hospital"],
      ["/admin/donations", "Pay Admincheck"],
    ]) {
      await b.go(path);
      assert.match(await b.text(), new RegExp(name), `${name} on ${path}`);
    }
  });
});

describe("journey N: approving from the list", () => {
  before(async () => { await asAdmin("super_admin"); await b.viewport(1366, 900); });
  e2e("a menu item with a badge opens straight on the waiting items, highlighted", async () => {
    await env.db.collection("applications").insertOne({ kind: "member", name: "Badge Waiting", email: "badge@e2e.test", phone: "03001230001", city: "Lahore", province: "Punjab", department: "Finance Team", status: "under_review", active: false, consentAt: new Date(), createdAt: new Date() });
    await b.go("/admin");
    const href = await b.eval<string>(`[...document.querySelectorAll("nav a")].find((a) => a.textContent.includes("Membership")).getAttribute("href")`);
    assert.equal(href, "/admin/members?status=waiting");
    await b.go(href);
    const t = await b.text();
    assert.match(t, /Badge Waiting/);
    assert.doesNotMatch(t, /approved@e2e\.test/);
    assert.ok(await b.eval<boolean>(`[...document.querySelectorAll("#list ~ div tbody tr")].every((r) => r.className.includes("bg-amber-50"))`), "every listed row is highlighted as waiting");
  });
  e2e("a waiting volunteer shows the banner and is approved with the list's Approve button", async () => {
    const id = (await env.db.collection("applications").insertOne({ kind: "volunteer", name: "Quick Approveme", email: "quick@e2e.test", phone: "03001230000", city: "Lahore", province: "Punjab", department: "Finance Team", status: "pending", active: false, consentAt: new Date(), createdAt: new Date() })).insertedId;
    await b.go("/admin/volunteers");
    assert.match(await b.text(), /waiting for your approval/);
    // Click like a person: the branded pop-up (logo + foundation name) asks first; OK approves.
    await b.eval(`document.querySelector('form:has(a[href$="${id}"]) button[value=approved]').click()`);
    await new Promise((r) => setTimeout(r, 400));
    assert.match(await b.eval<string>(`document.querySelector("dialog[open]")?.textContent ?? ""`), /Hope Mission Foundation Pakistan[\s\S]*Approve this application\?/);
    await b.eval(`document.querySelector("dialog[open] button[value=ok]").click()`);
    for (let i = 0; i < 20 && (await env.db.collection("applications").findOne({ _id: id }))?.status !== "approved"; i++) await new Promise((r) => setTimeout(r, 250));
    assert.equal((await env.db.collection("applications").findOne({ _id: id }))?.status, "approved");
  });
});
