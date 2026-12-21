import { after, before, beforeEach, describe, test } from "node:test";
import assert from "node:assert/strict";
import { createHash, randomBytes } from "node:crypto";
import request from "supertest";
import { ObjectId, type Db } from "mongodb";
import { createApp } from "../src/backend/app.ts";
import { eligibilityFilter, isEligible } from "../src/lib/eligibility.ts";
import { can, roles, type Permission, type Role } from "../src/lib/auth/roles.ts";
import type { Admin } from "../src/lib/auth/scope.ts";
import { applyModels } from "../src/lib/models.ts";
import * as appCore from "../src/lib/admin/applications.ts";
import { saveChapter } from "../src/lib/admin/chapters.ts";
import { signSessionJwt } from "../src/lib/auth/sessions.ts";
import { mfaFor } from "./mfa-fixture.ts";
import { updateDonation } from "../src/lib/admin/donations.ts";
import { updateMessage } from "../src/lib/admin/messages.ts";
import { testDb } from "./test-db.ts";

const ORIGIN = "http://localhost:3000";
const SECRET = "test-proxy-secret-0123456789abcdef";
const NOPE = "0123456789abcdef01234567"; // valid ObjectId that matches nothing
let t: Awaited<ReturnType<typeof testDb>>;
let n = 0;
before(async () => (t = await testDb("unused")));
after(() => t?.stop());

type Seed = Awaited<ReturnType<typeof seed>>;

// A fresh database with the production validators and the unique indexes the business rules rely on.
async function freshDb(): Promise<Db> {
  const db = t.client.db(`admin_${++n}`);
  await applyModels(db);
  await Promise.all([
    db.collection("admins").createIndex({ email: 1 }, { unique: true }),
    db.collection("sessions").createIndex({ tokenHash: 1 }, { unique: true }),
    db.collection("projects").createIndex({ slug: 1 }, { unique: true }),
    db.collection("chapters").createIndex({ cityLock: 1 }, { unique: true, sparse: true }),
    db.collection("applications").createIndex({ memberId: 1 }, { unique: true, sparse: true }),
  ]);
  return db;
}

const now = () => new Date();
const appDoc = (kind: "member" | "volunteer", extra: Record<string, unknown> = {}) => ({
  kind, name: "Ayesha Khan", email: `${kind}@x.pk`, phone: "03001234567", city: "Lahore", province: "Punjab",
  department: "Finance Team", status: "pending", active: false, consentAt: now(), createdAt: now(), ...extra,
});

async function seed(db: Db) {
  const chA = (await db.collection("chapters").insertOne({ name: "HM Lahore", city: "Lahore", province: "Punjab", status: "active", leadership: [], published: true, updatedAt: now(), cityLock: "lahore" })).insertedId;
  const chB = (await db.collection("chapters").insertOne({ name: "HM Karachi", city: "Karachi", province: "Sindh", status: "active", leadership: [], published: true, updatedAt: now(), cityLock: "karachi" })).insertedId;
  const cookies = {} as Record<Role | "chapterless", string>;
  const ids = {} as Record<Role, ObjectId>;
  const session = async (role: Role, extra: Record<string, unknown> = {}) => {
    const { insertedId } = await db.collection("admins").insertOne({ email: `${role}-${randomBytes(3).toString("hex")}@x.pk`, name: role, role, active: true, passwordHash: "x", createdAt: now(), ...mfaFor(role), ...extra });
    const token = randomBytes(32).toString("base64url");
    const expiresAt = new Date(Date.now() + 3_600_000);
    await db.collection("sessions").insertOne({ tokenHash: createHash("sha256").update(token).digest("hex"), adminId: insertedId, expiresAt, createdAt: now() });
    return { id: insertedId, cookie: `hm_admin=${signSessionJwt(token, insertedId, expiresAt)}` };
  };
  for (const role of roles) {
    const s = await session(role, role === "chapter_manager" ? { chapterId: chA } : {});
    cookies[role] = s.cookie;
    ids[role] = s.id;
  }
  cookies.chapterless = (await session("chapter_manager")).cookie;
  const ins = async (col: string, doc: object) => (await db.collection(col).insertOne(doc)).insertedId;
  return {
    chA, chB, cookies, ids,
    memberA: await ins("applications", appDoc("member", { chapterId: chA })),
    memberB: await ins("applications", appDoc("member", { chapterId: chB })),
    volunteerA: await ins("applications", appDoc("volunteer", { chapterId: chA })),
    request: await ins("chapterRequests", { name: "Bilal Ahmed", email: "b@x.pk", phone: "03001234567", city: "Sukkur", province: "Sindh", teamSize: 8, plan: "Ration drives and blood camps.", status: "pending", consentAt: now(), createdAt: now() }),
    message: await ins("messages", { name: "Ali", email: "a@x.pk", topic: "Hi", message: "Hello there, a question.", status: "new", read: false, notes: [], createdAt: now() }),
    spam: await ins("messages", { name: "Bot", email: "s@x.pk", topic: "Spam", message: "Buy cheap things now!!", status: "spam", read: false, notes: [], createdAt: now() }),
    donation: await ins("donations", { receiptNo: "HM-2026-00001", token: "t".repeat(22), projectSlug: "general", projectTitle: "General Welfare", name: "Ali Raza", whatsapp: "03001234567", amount: 5000, method: "Easypaisa", status: "pending", createdAt: now() }),
    published: await ins("projects", { title: "Clean water", slug: "clean-water", summary: "Water taps in Thar.", status: "ongoing", published: true, createdAt: now() }),
    draft: await ins("projects", { title: "Draft plan", slug: "draft-plan", summary: "Not public yet.", status: "planned", published: false, createdAt: now() }),
  };
}

function api(db: Db) {
  const app = createApp({ db, allowedOrigins: [ORIGIN], proxySecret: SECRET });
  return (method: "get" | "post" | "patch" | "delete", path: string, cookie?: string, body?: object) => {
    let r = request(app)[method](`/api/v1/admin${path}`).set("Origin", ORIGIN);
    if (cookie) r = r.set("Cookie", cookie);
    return body ? r.send(body) : r;
  };
}

// Every admin route with the permission its admin page/action requires. Mutations target a missing
// record or send an empty body, so the matrix itself never changes data.
const routes: [method: "get" | "post" | "patch" | "delete", path: string, permission: Permission, body?: object][] = [
  ["get", "/dashboard", "dashboard.view"],
  ["get", "/visitors", "dashboard.view"],
  ["get", "/messages", "messages.manage"],
  ["get", `/messages/${NOPE}`, "messages.manage"],
  ["patch", `/messages/${NOPE}`, "messages.manage", { status: "resolved" }],
  ["delete", `/messages/${NOPE}`, "messages.manage"],
  ...(["member", "volunteer"] as const).flatMap((k) => {
    const p = appCore.kindPermission[k];
    return [
      ["get", `/${k}s`, p], ["get", `/${k}s/export`, p], ["get", `/${k}s/${NOPE}`, p],
      ["delete", `/${k}s/${NOPE}`, p], ["patch", `/${k}s/${NOPE}`, p, {}], ["post", `/${k}s/${NOPE}/decision`, p, { status: "approved" }], ["post", `/${k}s/${NOPE}/active`, p, { active: true }],
    ] as typeof routes;
  }),
  ["get", `/members/${NOPE}/card`, "members.manage"],
  ["get", "/chapter-requests", "chapters.approve"],
  ["get", `/chapter-requests/${NOPE}`, "chapters.approve"],
  ["post", `/chapter-requests/${NOPE}/decision`, "chapters.approve", { status: "approved" }],
  ["get", "/chapters", "chapters.manage"],
  ["get", `/chapters/prefill?from=${NOPE}`, "chapters.approve"],
  ["get", `/chapters/${NOPE}`, "chapters.manage"],
  ["post", "/chapters", "chapters.approve", {}],
  ["patch", `/chapters/${NOPE}`, "chapters.manage", {}],
  ["delete", `/chapters/${NOPE}`, "chapters.approve"],
  ["get", "/donations", "donations.view"],
  ["get", `/donations/${NOPE}`, "donations.view"],
  ["patch", `/donations/${NOPE}`, "donations.verify", { status: "verified" }],
  ["get", "/projects", "projects.manage"],
  ["get", `/projects/${NOPE}`, "projects.manage"],
  ["post", "/projects", "projects.manage", {}],
  ["patch", `/projects/${NOPE}`, "projects.manage", {}],
  ["delete", `/projects/${NOPE}`, "projects.manage"],
  ["delete", `/chapter-requests/${NOPE}`, "chapters.approve"],
  ["delete", `/donations/${NOPE}`, "donations.verify"],
  ["delete", `/users/${NOPE}`, "admins.manage"],
  ["patch", `/blood-donors/${NOPE}`, "volunteers.manage", {}],
  ["delete", `/blood-donors/${NOPE}`, "volunteers.manage"],
  ["delete", `/blood-requests/${NOPE}`, "volunteers.manage"],
  ["get", "/blood-donors", "volunteers.manage"],
  ["get", "/blood-requests", "volunteers.manage"],
  ["post", `/blood-requests/${NOPE}/handled`, "volunteers.manage"],
  ["get", "/users", "admins.manage"],
  ["post", "/users", "admins.manage", {}],
  ["patch", `/users/${NOPE}`, "admins.manage", {}],
  ["get", "/audit", "audit.view"],
  ["get", "/tasks", "tasks.use"],
  ["get", `/tasks/${NOPE}`, "tasks.use"],
  ["post", "/tasks", "tasks.use", {}],
  ["patch", `/tasks/${NOPE}`, "tasks.use", {}],
  ["post", `/tasks/${NOPE}/status`, "tasks.use", { status: "done" }],
  ["post", `/tasks/${NOPE}/comments`, "tasks.use", { text: "hi" }],
  ["delete", `/tasks/${NOPE}`, "tasks.use"],
];

describe("admin API: authentication and permissions", () => {
  let db: Db, s: Seed, call: ReturnType<typeof api>;
  before(async () => { db = await freshDb(); s = await seed(db); call = api(db); });

  test("every route needs a session (401)", async () => {
    for (const [m, p, , b] of routes) assert.equal((await call(m, p, undefined, b)).status, 401, `${m} ${p}`);
  });

  test("every route x every role matches the permission table in roles.ts", async () => {
    const changes = { action: { $not: /\.export$/ } }; // exports are audited by design
    const before = await db.collection("auditLogs").countDocuments(changes);
    for (const role of roles) {
      for (const [m, p, perm, b] of routes) {
        const r = await call(m, p, s.cookies[role], b);
        // A 403 from a business rule (e.g. "only your own chapter") still means the route itself was allowed.
        const deniedByPermission = r.status === 403 && r.body.error === "You do not have access to this.";
        if (can(role, perm)) assert.ok(r.status !== 401 && !deniedByPermission, `${role} ${m} ${p} should be allowed, got ${r.status}`);
        else assert.ok(deniedByPermission, `${role} ${m} ${p} should be denied, got ${r.status}`);
      }
    }
    // Denied and no-op calls changed nothing: no change was audited.
    assert.equal(await db.collection("auditLogs").countDocuments(changes), before);
  });

  test("state-changing requests from another site are blocked (CSRF)", async () => {
    const r = await request(createApp({ db, allowedOrigins: [ORIGIN], proxySecret: SECRET })).patch(`/api/v1/admin/messages/${s.message}`).set("Cookie", s.cookies.super_admin).set("Origin", "https://evil.example").send({ status: "resolved" });
    assert.equal(r.status, 403);
    assert.equal((await db.collection("messages").findOne({ _id: s.message }))?.status, "new");
  });

  test("a denied role cannot modify data", async () => {
    const r = await call("patch", `/donations/${s.donation}`, s.cookies.admin, { status: "verified" }); // admin has donations.view only
    assert.equal(r.status, 403);
    assert.equal((await db.collection("donations").findOne({ _id: s.donation }))?.status, "pending");
  });

  test("invalid and unknown ids are 404, never 500", async () => {
    for (const p of ["/messages/xyz", "/members/xyz", "/chapters/xyz", "/projects/xyz", "/donations/xyz", "/chapter-requests/xyz", "/members/xyz/card"]) {
      assert.equal((await call("get", p, s.cookies.super_admin)).status, 404, p);
    }
  });
});

describe("admin API: chapter-manager isolation", () => {
  let db: Db, s: Seed, call: ReturnType<typeof api>;
  beforeEach(async () => { db = await freshDb(); s = await seed(db); call = api(db); });

  test("lists only show the manager's chapter", async () => {
    const members = (await call("get", "/members", s.cookies.chapter_manager)).body;
    assert.deepEqual(members.rows.map((r: { _id: string }) => r._id), [String(s.memberA)]);
    const chapters = (await call("get", "/chapters", s.cookies.chapter_manager)).body;
    assert.deepEqual(chapters.rows.map((r: { _id: string }) => r._id), [String(s.chA)]);
    const csv = (await call("get", "/members/export", s.cookies.chapter_manager)).text.trim().split("\r\n");
    assert.equal(csv.length, 2); // header + their one member
  });

  test("another chapter's records are 404 to read and to change", async () => {
    const cm = s.cookies.chapter_manager;
    assert.equal((await call("get", `/members/${s.memberB}`, cm)).status, 404);
    assert.equal((await call("patch", `/members/${s.memberB}`, cm, { phone: "03001112222", email: "z@x.pk", city: "Karachi", department: "Finance Team" })).status, 404);
    assert.equal((await call("post", `/members/${s.memberB}/decision`, cm, { status: "rejected", reason: "Not eligible" })).status, 404);
    assert.equal((await call("get", `/chapters/${s.chB}`, cm)).status, 404);
    assert.equal((await call("patch", `/chapters/${s.chB}`, cm, { name: "Hacked", city: "Karachi", province: "Sindh", address: "", phone: "", email: "", status: "active" })).status, 403);
    assert.equal((await db.collection("applications").findOne({ _id: s.memberB }))?.status, "pending");
    assert.equal((await db.collection("chapters").findOne({ _id: s.chB }))?.name, "HM Karachi");
  });

  test("a manager cannot move a member into another chapter", async () => {
    const r = await call("patch", `/members/${s.memberA}`, s.cookies.chapter_manager, { phone: "03001112222", email: "m@x.pk", city: "Lahore", department: "Finance Team", chapterId: String(s.chB) });
    assert.equal(r.status, 403);
    assert.equal(r.body.error, "You can only assign people to your own chapter.");
  });

  test("a chapter manager without a chapter sees nothing", async () => {
    assert.equal((await call("get", "/members", s.cookies.chapterless)).body.total, 0);
    assert.equal((await call("get", "/chapters", s.cookies.chapterless)).body.total, 0);
  });
});

describe("admin API: business rules and audit", () => {
  let db: Db, s: Seed, call: ReturnType<typeof api>;
  beforeEach(async () => { db = await freshDb(); s = await seed(db); call = api(db); });
  const audits = (action: string) => db.collection("auditLogs").find({ action }).toArray();

  test("blood donation: lists filter by group and type, a request is handled once and audited", async () => {
    await db.collection("bloodDonors").insertMany([
      { name: "Ali Raza", address: "House 5", town: "Model Town", city: "Lahore", cnic: "4210112345671", age: 25, phone: "03001234567", bloodGroup: "O+", createdAt: now() },
      { name: "Sara Khan", address: "House 9", town: "Gulshan", city: "Karachi", cnic: "4210112345672", age: 30, phone: "03001234568", bloodGroup: "B-", createdAt: now() },
    ]);
    const base = { name: "Ali Raza", phone: "03001234567", city: "Lahore", note: "Ward 3", status: "new", createdAt: now() };
    const need = (await db.collection("bloodRequests").insertOne({ ...base, type: "patient", patientName: "Sara Khan", bloodGroup: "B-", units: 2, hospital: "Mayo" })).insertedId;
    await db.collection("bloodRequests").insertOne({ ...base, type: "camp", institution: "GC Lahore", date: now(), donors: 50 });

    const all = await call("get", "/blood-donors", s.cookies.project_manager);
    assert.equal(all.status, 200);
    assert.equal(all.body.total, 2);
    const oPos = await call("get", "/blood-donors?group=O%2B", s.cookies.project_manager);
    assert.deepEqual(oPos.body.rows.map((r: { name: string }) => r.name), ["Ali Raza"]);
    assert.equal((await call("get", "/blood-donors?q=karachi", s.cookies.project_manager)).body.total, 1);
    assert.equal((await call("get", "/blood-donors?group=%24ne", s.cookies.project_manager)).body.total, 2, "a junk group is ignored, not used as a query");

    const needs = await call("get", "/blood-requests", s.cookies.project_manager);
    assert.equal(needs.body.total, 1);
    assert.equal(needs.body.rows[0].patientName, "Sara Khan");
    assert.equal((await call("get", "/blood-requests?type=camp", s.cookies.project_manager)).body.rows[0].institution, "GC Lahore");

    assert.equal((await call("post", `/blood-requests/${need}/handled`, s.cookies.finance_officer)).status, 403);
    assert.equal((await call("post", `/blood-requests/${need}/handled`, s.cookies.project_manager)).status, 200);
    assert.equal((await db.collection("bloodRequests").findOne({ _id: need }))?.status, "handled");
    assert.equal((await call("post", `/blood-requests/${need}/handled`, s.cookies.project_manager)).status, 404, "already handled");
    assert.equal((await call("post", "/blood-requests/xyz/handled", s.cookies.project_manager)).status, 404);
    assert.equal((await audits("bloodRequest.handled")).length, 1);
  });

  test("blood donors: eligible again 3 months after the last donation; list filter and label agree", async (t) => {
    t.mock.timers.enable({ apis: ["Date"], now: new Date("2027-02-28T12:00:00Z") });
    const dates: Record<string, string | undefined> = { never: undefined, old: "2026-01-01", monthEnd: "2026-11-30", tooSoon: "2026-12-01", today: "2027-02-28" };
    const base = { address: "House 5", city: "Lahore", age: 25, phone: "03001234567", bloodGroup: "O+", createdAt: new Date() };
    const docs = Object.entries(dates).map(([name, d], i) => ({ ...base, name, cnic: `421011234567${i}`, ...(d && { lastDonated: new Date(d) }) }));
    await db.collection("bloodDonors").insertMany(docs);
    const names = async (status: string) => (await db.collection("bloodDonors").find(eligibilityFilter(status)).toArray()).map((r) => r.name).sort();
    assert.deepEqual(await names("eligible"), ["monthEnd", "never", "old"]);
    assert.deepEqual(await names("recent"), ["today", "tooSoon"]);
    assert.equal((await names("junk")).length, 5);
    assert.deepEqual(docs.filter((d) => isEligible(d.lastDonated)).map((d) => d.name).sort(), ["monthEnd", "never", "old"]);
    t.mock.timers.reset();
    assert.equal((await call("get", "/blood-donors?status=recent", s.cookies.project_manager)).status, 200);
  });

  test("blood donation: the database model rejects a donor with a bad blood group or age", async () => {
    const donor = { name: "Ali Raza", address: "House 5", town: "Model Town", city: "Lahore", cnic: "4210112345679", age: 25, phone: "03001234567", bloodGroup: "O+", createdAt: now() };
    await assert.rejects(db.collection("bloodDonors").insertOne({ ...donor, bloodGroup: "C+" }));
    await assert.rejects(db.collection("bloodDonors").insertOne({ ...donor, age: 12 }));
    await assert.rejects(db.collection("bloodDonors").insertOne({ ...donor, town: "" }));
  });

  test("membership approval: central only, one member ID, decided once, audited", async () => {
    assert.equal((await call("post", `/members/${s.memberA}/decision`, s.cookies.chapter_manager, { status: "approved" })).status, 403);
    const ok = await call("post", `/members/${s.memberA}/decision`, s.cookies.admin, { status: "approved" });
    assert.equal(ok.status, 200);
    assert.match(ok.body.memberId, /^HMF-\d{4}-00001$/);
    assert.equal((await call("post", `/members/${s.memberA}/decision`, s.cookies.admin, { status: "rejected", reason: "Changed mind" })).status, 409);
    assert.equal((await audits("member.approved")).length, 1);
  });

  test("rejection needs a reason; activation only after approval", async () => {
    const r = await call("post", `/volunteers/${s.volunteerA}/decision`, s.cookies.project_manager, { status: "rejected", reason: "no" });
    assert.equal(r.status, 400);
    assert.equal((await call("post", `/volunteers/${s.volunteerA}/active`, s.cookies.project_manager, { active: true })).status, 409);
    await call("post", `/volunteers/${s.volunteerA}/decision`, s.cookies.project_manager, { status: "approved" });
    assert.equal((await call("post", `/volunteers/${s.volunteerA}/active`, s.cookies.project_manager, { active: true })).status, 200);
    const v = await db.collection("applications").findOne({ _id: s.volunteerA });
    assert.equal(v?.active, true);
    assert.ok(v?.activeSince instanceof Date);
    assert.equal((await audits("volunteer.activate")).length, 1);
    assert.equal((await call("post", `/volunteers/${s.volunteerA}/active`, s.cookies.project_manager, { active: "yes" })).status, 400);
  });

  test("member card only for approved members", async () => {
    assert.equal((await call("get", `/members/${s.memberA}/card`, s.cookies.admin)).status, 404);
    await call("post", `/members/${s.memberA}/decision`, s.cookies.admin, { status: "approved" });
    const card = await call("get", `/members/${s.memberA}/card`, s.cookies.admin);
    assert.equal(card.status, 200);
    assert.equal(card.body.chapter, "HM Lahore");
  });

  test("messages: opening marks read, notes append, delete is audited", async () => {
    await call("get", `/messages/${s.message}`, s.cookies.content_manager);
    assert.equal((await db.collection("messages").findOne({ _id: s.message }))?.read, true);
    await call("patch", `/messages/${s.message}`, s.cookies.content_manager, { status: "in_progress", note: "Called back" });
    await call("patch", `/messages/${s.message}`, s.cookies.content_manager, { status: "resolved", note: "Done" });
    const m = await db.collection("messages").findOne({ _id: s.message });
    assert.deepEqual(m?.notes.map((x: { text: string }) => x.text), ["Called back", "Done"]);
    assert.equal((await call("delete", `/messages/${s.spam}`, s.cookies.content_manager)).status, 200);
    assert.equal((await call("delete", `/messages/${s.spam}`, s.cookies.content_manager)).status, 404);
    assert.equal((await audits("message.delete")).length, 1);
    assert.equal((await call("patch", `/messages/${s.message}`, s.cookies.content_manager, { status: { $ne: "x" } })).status, 400);
  });

  test("deletes: scope and safety rules hold", async () => {
    const gone = async (col: string, _id: ObjectId) => !(await db.collection(col).findOne({ _id }));
    // Members: central admins only, and never another chapter's records.
    assert.equal((await call("delete", `/members/${s.memberA}`, s.cookies.chapter_manager)).status, 403);
    assert.equal((await call("delete", `/members/${s.memberB}`, s.cookies.chapter_manager)).status, 404);
    assert.equal((await call("delete", `/volunteers/${s.memberA}`, s.cookies.admin)).status, 404, "wrong kind");
    assert.equal((await call("delete", `/members/${s.memberA}`, s.cookies.admin)).status, 200);
    assert.equal((await call("delete", `/volunteers/${s.volunteerA}`, s.cookies.chapter_manager)).status, 200);
    assert.ok((await gone("applications", s.memberA)) && (await gone("applications", s.volunteerA)) && !(await gone("applications", s.memberB)));
    // Donations: not while verified.
    await call("patch", `/donations/${s.donation}`, s.cookies.finance_officer, { status: "verified" });
    assert.equal((await call("delete", `/donations/${s.donation}`, s.cookies.finance_officer)).status, 409);
    await call("patch", `/donations/${s.donation}`, s.cookies.finance_officer, { status: "rejected" });
    assert.equal((await call("delete", `/donations/${s.donation}`, s.cookies.finance_officer)).status, 200);
    // Admins: not yourself; the deleted admin is signed out.
    assert.equal((await call("delete", `/users/${s.ids.super_admin}`, s.cookies.super_admin)).status, 403);
    assert.equal((await call("patch", `/users/${s.ids.admin}`, s.cookies.super_admin, { name: "Renamed", role: "admin", active: "true" })).status, 200);
    assert.equal((await db.collection("admins").findOne({ _id: s.ids.admin }))?.name, "Renamed");
    assert.equal((await call("delete", `/users/${s.ids.admin}`, s.cookies.super_admin)).status, 200);
    assert.equal((await call("get", "/dashboard", s.cookies.admin)).status, 401);
    assert.equal((await call("delete", `/chapter-requests/${s.request}`, s.cookies.super_admin)).status, 200);
    assert.ok(await gone("chapterRequests", s.request));
  });

  test("blood donors: edit validates and keeps CNICs unique; delete removes", async () => {
    await db.collection("bloodDonors").createIndex({ cnic: 1 }, { unique: true });
    const donor = { name: "Ali Raza", address: "House 5", city: "Lahore", cnic: "4210112345671", age: 25, phone: "03001234567", bloodGroup: "O+", createdAt: now() };
    const { insertedId: id } = await db.collection("bloodDonors").insertOne({ ...donor });
    await db.collection("bloodDonors").insertOne({ ...donor, cnic: "4210112345672" });
    const pm = s.cookies.project_manager, form = { name: "Ali Raza", address: "House 5", city: "Karachi", cnic: "42101-1234567-1", age: "26", phone: "03001234567", bloodGroup: "A+" };
    assert.equal((await call("patch", `/blood-donors/${id}`, pm, form)).status, 200);
    const d = await db.collection("bloodDonors").findOne({ _id: id });
    assert.deepEqual([d?.city, d?.age, d?.bloodGroup], ["Karachi", 26, "A+"]);
    assert.equal((await call("patch", `/blood-donors/${id}`, pm, { ...form, city: "Lahore Cantt" })).status, 200, "an older typed-in city still saves");
    await call("patch", `/blood-donors/${id}`, pm, { ...form, lastDonated: "2026-01-05" });
    assert.deepEqual((await db.collection("bloodDonors").findOne({ _id: id }))?.lastDonated, new Date("2026-01-05"));
    await call("patch", `/blood-donors/${id}`, pm, { ...form, lastDonated: "" });
    assert.ok(!("lastDonated" in (await db.collection("bloodDonors").findOne({ _id: id }))!), "a cleared date is removed");
    assert.equal((await call("patch", `/blood-donors/${id}`, pm, { ...form, age: "12" })).status, 400);
    assert.equal((await call("patch", `/blood-donors/${id}`, pm, { ...form, cnic: "42101-1234567-2" })).status, 409);
    assert.equal((await call("delete", `/blood-donors/${id}`, pm)).status, 200);
    assert.equal(await db.collection("bloodDonors").countDocuments(), 1);
  });

  test("donations: verify sets who/when, reject clears it, notes append", async () => {
    await call("patch", `/donations/${s.donation}`, s.cookies.finance_officer, { status: "verified", note: "Matched SMS" });
    let d = await db.collection("donations").findOne({ _id: s.donation });
    assert.equal(d?.status, "verified");
    assert.ok(d?.verifiedAt);
    assert.match(d?.verifiedBy, /^finance_officer-/);
    await call("patch", `/donations/${s.donation}`, s.cookies.finance_officer, { status: "rejected" });
    d = await db.collection("donations").findOne({ _id: s.donation });
    assert.equal(d?.verifiedAt, undefined);
    assert.equal(d?.notes.length, 1);
    assert.equal((await audits("donation.update")).length, 2);
  });

  test("chapter requests: decide once, rejection needs a reason, prefill from approved", async () => {
    assert.equal((await call("get", `/chapters/prefill?from=${s.request}`, s.cookies.admin)).status, 404);
    assert.equal((await call("post", `/chapter-requests/${s.request}/decision`, s.cookies.admin, { status: "rejected" })).status, 400);
    assert.equal((await call("post", `/chapter-requests/${s.request}/decision`, s.cookies.admin, { status: "approved" })).status, 200);
    assert.equal((await call("post", `/chapter-requests/${s.request}/decision`, s.cookies.admin, { status: "rejected", reason: "Too late" })).status, 409);
    assert.equal((await call("get", `/chapters/prefill?from=${s.request}`, s.cookies.admin)).body.name, "Hope Mission Sukkur");
    // Approval put the chapter on the website, once, linked to its request.
    const live = await db.collection("chapters").find({ city: "Sukkur", published: true, status: "active" }).toArray();
    assert.equal(live.length, 1);
    assert.deepEqual(live[0].leadership, [{ position: "President", name: "Bilal Ahmed", phone: "03001234567" }]);
    assert.ok((await db.collection("chapterRequests").findOne({ _id: s.request }))?.chapterId.equals(live[0]._id));
  });

  test("chapter requests: approving a city that already has a chapter creates no second one", async () => {
    await db.collection("chapterRequests").updateOne({ _id: s.request }, { $set: { city: "Lahore", province: "Punjab" } });
    const r = await call("post", `/chapter-requests/${s.request}/decision`, s.cookies.admin, { status: "approved" });
    assert.match(r.body.ok, /no chapter was created: This city already has/);
    assert.equal(await db.collection("chapters").countDocuments({ city: "Lahore" }), 1);
  });

  test("chapters: delete keeps the people but unlinks them, and leaves other chapters alone", async () => {
    assert.equal((await call("delete", `/chapters/${s.chA}`, s.cookies.chapter_manager)).status, 403);
    assert.equal((await call("delete", `/chapters/${s.chA}`, s.cookies.admin)).status, 200);
    assert.equal(await db.collection("chapters").countDocuments({ _id: s.chA }), 0);
    const [a, b, manager] = await Promise.all([db.collection("applications").findOne({ _id: s.memberA }), db.collection("applications").findOne({ _id: s.memberB }), db.collection("admins").findOne({ _id: s.ids.chapter_manager })]);
    assert.ok(a && !a.chapterId);
    assert.ok(b?.chapterId.equals(s.chB));
    assert.equal(manager?.chapterId, undefined);
    assert.equal((await call("delete", `/chapters/${s.chA}`, s.cookies.admin)).status, 404);
  });

  test("chapters: one active chapter per city unless a senior role allows it", async () => {
    const body = { name: "HM Lahore 2", city: "Lahore", province: "Punjab", address: "", phone: "", email: "", status: "active" };
    assert.equal((await call("post", "/chapters", s.cookies.admin, body)).status, 409);
    const ok = await call("post", "/chapters", s.cookies.admin, { ...body, duplicateException: "on", lead_name_0: "Ali Raza", lead_phone_0: "03001234567" });
    assert.equal(ok.status, 201);
    const c = await db.collection("chapters").findOne({ _id: new ObjectId(ok.body.id) });
    assert.equal(c?.cityLock, undefined);
    assert.deepEqual(c?.leadership, [{ position: "President", name: "Ali Raza", phone: "03001234567" }]);
    // A chapter manager cannot grant the exception, even on their own chapter.
    const cm = await call("patch", `/chapters/${s.chA}`, s.cookies.chapter_manager, { ...body, name: "HM Lahore", duplicateException: "on" });
    assert.equal(cm.status, 403);
    assert.equal((await audits("chapter.create")).length, 1);
  });

  test("admin users: password rule, unique email, no self-edit, deactivation ends sessions", async () => {
    const sa = s.cookies.super_admin;
    assert.equal((await call("post", "/users", sa, { name: "New", email: "new@x.pk", role: "admin", password: "short" })).status, 400);
    assert.equal((await call("post", "/users", sa, { name: "New", email: "new@x.pk", role: "admin", password: "a-long-enough-pass" })).status, 201);
    assert.equal((await call("post", "/users", sa, { name: "New", email: "new@x.pk", role: "admin", password: "a-long-enough-pass" })).status, 409);
    const created = await db.collection("admins").findOne({ email: "new@x.pk" });
    assert.match(created?.passwordHash, /^scrypt\$/);
    assert.equal((await call("patch", `/users/${s.ids.super_admin}`, sa, { role: "admin", active: "true" })).status, 403);
    assert.equal((await call("patch", `/users/${s.ids.admin}`, sa, { role: "admin", active: "false" })).status, 200);
    assert.equal(await db.collection("sessions").countDocuments({ adminId: s.ids.admin }), 0);
    assert.equal((await call("get", "/dashboard", s.cookies.admin)).status, 401);
    assert.equal((await call("patch", `/users/${s.ids.project_manager}`, sa, { role: "chapter_manager", active: "true", chapterId: NOPE })).status, 404);
    assert.equal((await call("get", "/users", sa)).body.admins.some((a: object) => "passwordHash" in a), false);
  });

  test("audit log: read-only list with search and pagination", async () => {
    await call("post", `/members/${s.memberA}/decision`, s.cookies.admin, { status: "under_review" });
    const all = (await call("get", "/audit", s.cookies.admin)).body;
    assert.equal(all.total, 1);
    assert.equal((await call("get", "/audit?q=member.under", s.cookies.admin)).body.total, 1);
    assert.equal((await call("get", "/audit?q=nothing-matches", s.cookies.admin)).body.total, 0);
    assert.equal((await call("get", "/audit?q=.*", s.cookies.admin)).body.total, 0, "search text is not a regex");
  });

  test("CSV export escapes formula cells and is audited", async () => {
    await db.collection("applications").updateOne({ _id: s.memberA }, { $set: { name: "=HYPERLINK(\"http://evil\")" } });
    const r = await call("get", "/members/export", s.cookies.admin);
    assert.equal(r.headers["content-type"], "text/csv; charset=utf-8");
    assert.ok(r.text.includes(`"'=HYPERLINK(""http://evil"")"`));
    assert.equal((await audits("member.export")).length, 1);
  });

  test("query-string operators are treated as plain text", async () => {
    // If $exists were applied it would match both messages (spam included); as text it is ignored.
    const r = await call("get", "/messages?status[$exists]=true", s.cookies.admin);
    assert.equal(r.status, 200);
    assert.equal(r.body.total, 1);
  });
});

// The server actions call the same shared functions (src/lib/admin/*) with the signed-in admin and
// the form's string fields. Run each operation both ways on identical data and compare the results.
describe("admin API: old action vs new route parity", () => {
  const clean = (d: Record<string, unknown> | null) => JSON.parse(JSON.stringify(d, (k, v) => (["_id", "at", "createdAt", "updatedAt", "reviewedAt", "verifiedAt", "actorId", "reviewedBy", "updatedBy", "createdBy", "activeSince", "consentAt", "chapterId"].includes(k) ? undefined : v)));
  const pair = async () => {
    const a = await freshDb(), b = await freshDb();
    const sa = await seed(a), sb = await seed(b);
    // Same admin identity on both sides so stored emails match.
    const admin = (await a.collection<Admin>("admins").findOne({ _id: sa.ids.admin }))!;
    await b.collection("admins").updateOne({ _id: sb.ids.admin }, { $set: { email: admin.email } });
    const finance = (await a.collection<Admin>("admins").findOne({ _id: sa.ids.finance_officer }))!;
    await b.collection("admins").updateOne({ _id: sb.ids.finance_officer }, { $set: { email: finance.email } });
    return { a, b, sa, sb, admin, finance, call: api(b) };
  };
  const compare = async (a: Db, b: Db, col: string, idA: ObjectId, idB: ObjectId) => {
    assert.deepEqual(clean(await b.collection(col).findOne({ _id: idB })), clean(await a.collection(col).findOne({ _id: idA })));
    assert.deepEqual((await b.collection("auditLogs").find().toArray()).map((x) => x.action), (await a.collection("auditLogs").find().toArray()).map((x) => x.action));
  };

  test("membership approval", async () => {
    const { a, b, sa, sb, admin, call } = await pair();
    await appCore.decide(a, admin, "member", String(sa.memberA), { status: "approved", reason: "" });
    await call("post", `/members/${sb.memberA}/decision`, sb.cookies.admin, { status: "approved", reason: "" });
    await compare(a, b, "applications", sa.memberA, sb.memberA);
  });

  test("donation verification with a note", async () => {
    const { a, b, sa, sb, finance, call } = await pair();
    await updateDonation(a, finance, String(sa.donation), { status: "verified", note: "Matched" });
    await call("patch", `/donations/${sb.donation}`, sb.cookies.finance_officer, { status: "verified", note: "Matched" });
    await compare(a, b, "donations", sa.donation, sb.donation);
  });

  test("message update", async () => {
    const { a, b, sa, sb, admin, call } = await pair();
    await updateMessage(a, admin, String(sa.message), { status: "resolved", note: "Answered", read: "true" });
    await call("patch", `/messages/${sb.message}`, sb.cookies.admin, { status: "resolved", note: "Answered", read: "true" });
    await compare(a, b, "messages", sa.message, sb.message);
  });

  test("chapter creation", async () => {
    const { a, b, admin, sb, call } = await pair();
    const chapter = { name: "HM Multan", city: "Multan", province: "Punjab", address: "", phone: "", email: "", status: "active", published: "on", lead_name_1: "Sara", lead_phone_1: "03001234567" };
    const ca = await saveChapter(a, admin, null, chapter);
    const cb = await call("post", "/chapters", sb.cookies.admin, chapter);
    await compare(a, b, "chapters", new ObjectId((ca as { id: string }).id), new ObjectId(cb.body.id));
  });

  test("the same error messages either way", async () => {
    const { a, sa, admin, sb, call } = await pair();
    const viaAction = await appCore.decide(a, admin, "member", String(sa.memberA), { status: "rejected", reason: "no" });
    const viaApi = await call("post", `/members/${sb.memberA}/decision`, sb.cookies.admin, { status: "rejected", reason: "no" });
    assert.equal(viaApi.body.error, (viaAction as { error: string }).error);
  });
});
