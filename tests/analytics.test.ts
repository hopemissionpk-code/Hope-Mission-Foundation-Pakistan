import { after, before, beforeEach, describe, test } from "node:test";
import assert from "node:assert/strict";
import { ObjectId, type Db } from "mongodb";
import type { Role } from "../src/lib/auth/roles.ts";
import type { Admin } from "../src/lib/auth/scope.ts";
import * as a from "../src/lib/admin/analytics.ts";
import { applyModels } from "../src/lib/models.ts";
import { testDb } from "./test-db.ts";

let t: Awaited<ReturnType<typeof testDb>>;
let n = 0;
let db: Db;
before(async () => (t = await testDb("unused")));
after(() => t?.stop());
beforeEach(async () => {
  db = t.client.db(`analytics_${++n}`);
  await applyModels(db);
});

// "Now" is 15 Nov 2026, 12:00 in Pakistan.
const NOW = new Date("2026-11-15T07:00:00Z");
const chA = new ObjectId();
const chB = new ObjectId();
const admin = (role: Role, extra: Partial<Admin> = {}): Admin => ({ _id: new ObjectId(), email: `${role}@x.pk`, name: role, role, active: true, ...extra });
const donation = (amount: unknown, status: string, createdAt: Date, extra: object = {}) =>
  ({ receiptNo: `HM-${++n}`, token: `t${n}`, projectSlug: "general", projectTitle: "General", name: "Donor", whatsapp: "03001234567", amount, method: "Easypaisa", status, createdAt, ...extra });
const app = (kind: string, status: string, createdAt: Date, extra: object = {}) =>
  ({ kind, name: "A", email: "a@x.pk", phone: "03001234567", city: "Lahore", province: "Punjab", department: "Finance Team", status, active: status === "approved", consentAt: createdAt, createdAt, ...extra });

describe("periods and buckets", () => {
  test("periods cover whole Pakistan days, previous period is the same length", () => {
    const p = a.periods("7d", NOW);
    assert.equal(p.start.toISOString(), "2026-11-08T19:00:00.000Z"); // 9 Nov 00:00 PKT
    assert.equal(+p.start - +p.prevStart, 7 * 864e5);
    assert.equal(+p.prevEnd, +p.start);
  });

  test("pkDay uses Pakistan time at the midnight boundary", () => {
    assert.equal(a.pkDay(new Date("2026-10-31T18:59:59Z")), "2026-10-31");
    assert.equal(a.pkDay(new Date("2026-10-31T19:00:00Z")), "2026-11-01");
  });

  test("weeks start on Monday and missing buckets are filled", () => {
    assert.equal(a.bucketOf("2026-11-15", "week"), "2026-11-09"); // Sunday → Monday before
    assert.equal(a.bucketOf("2026-11-09", "week"), "2026-11-09");
    assert.equal(a.bucketOf("2026-11-09", "month"), "2026-11");
    const p = a.periods("7d", NOW);
    assert.deepEqual(a.bucketKeys(p.start, p.end, "day"), ["2026-11-09", "2026-11-10", "2026-11-11", "2026-11-12", "2026-11-13", "2026-11-14", "2026-11-15"]);
    assert.equal(a.bucketKeys(a.periods("12m", NOW).start, NOW, "month").length, 13); // partial first and last month
  });

  test("percentage change is null when the previous period is zero", () => {
    assert.equal(a.change(150, 100), 50);
    assert.equal(a.change(50, 100), -50);
    assert.equal(a.change(100, 0), null);
    assert.equal(a.change(0, 0), null);
  });

  test("unknown range falls back to 30 days", () => {
    assert.equal(a.rangeKey("5y"), "30d");
    assert.equal(a.rangeKey(["7d"]), "30d");
    assert.equal(a.rangeKey("12m"), "12m");
  });
});

describe("donation analytics", () => {
  test("empty database gives zeros, not errors", async () => {
    const r = (await a.donationAnalytics(db, admin("finance_officer"), "30d", NOW))!;
    assert.equal(r.status.verified.amount, 0);
    assert.equal(r.change, null);
    assert.deepEqual(r.methods, []);
    assert.ok(r.trend.length > 0 && r.trend.every((p) => p.value === 0));
  });

  test("only verified donations count as funds; statuses kept apart", async () => {
    await db.collection("donations").insertMany([
      donation(1000, "verified", new Date("2026-11-14T10:00:00Z")),
      donation(2500, "verified", new Date("2026-11-10T10:00:00Z"), { method: "JazzCash" }),
      donation(9000, "pending", new Date("2026-11-12T10:00:00Z")),
      donation(4000, "rejected", new Date("2026-11-11T10:00:00Z")),
      donation(500, "verified", new Date("2026-11-05T10:00:00Z")), // previous 7-day period
      donation(7777, "verified", new Date("2026-08-01T10:00:00Z")), // outside both
    ]);
    const r = (await a.donationAnalytics(db, admin("admin"), "7d", NOW))!;
    assert.deepEqual(r.status, { verified: { amount: 3500, count: 2 }, pending: { amount: 9000, count: 1 }, rejected: { amount: 4000, count: 1 } });
    assert.equal(r.previousVerified, 500);
    assert.equal(r.change, 600); // (3500 - 500) / 500
    assert.equal(r.trend.reduce((s, p) => s + p.value, 0), 3500);
    assert.equal(r.trend.find((p) => p.key === "2026-11-10")!.value, 2500);
    assert.deepEqual(r.methods.map((m) => [m.label, m.amount]), [["JazzCash", 2500], ["Easypaisa", 1000]]);
    assert.equal(r.previousTrend.length, r.trend.length);
  });

  test("invalid amounts are never summed and are reported", async () => {
    await db.collection("donations").insertMany([donation(1000, "verified", new Date("2026-11-14T10:00:00Z")), donation("1000", "verified", new Date("2026-11-14T10:00:00Z")), donation(-5, "verified", new Date("2026-11-14T10:00:00Z"))], { bypassDocumentValidation: true });
    const r = (await a.donationAnalytics(db, admin("admin"), "7d", NOW))!;
    assert.equal(r.status.verified.amount, 1000);
    assert.equal(r.invalid, 2);
  });

  test("a donation just after Pakistan midnight lands on the next day", async () => {
    await db.collection("donations").insertOne(donation(100, "verified", new Date("2026-11-12T19:30:00Z"))); // 13 Nov 00:30 PKT
    const r = (await a.donationAnalytics(db, admin("admin"), "7d", NOW))!;
    assert.equal(r.trend.find((p) => p.key === "2026-11-13")!.value, 100);
    assert.equal(r.trend.find((p) => p.key === "2026-11-12")!.value, 0);
  });

  test("roles without donations.view get nothing", async () => {
    for (const role of ["project_manager", "chapter_manager", "content_manager", "reports_reviewer"] as const) {
      assert.equal(await a.donationAnalytics(db, admin(role), "30d", NOW), null, role);
    }
  });

  test("donor details are never returned", async () => {
    await db.collection("donations").insertOne(donation(30000, "verified", new Date("2026-11-14T10:00:00Z"), { projectTitle: "Clean water" }));
    const d = (await a.donationAnalytics(db, admin("admin"), "7d", NOW))!;
    assert.ok(!JSON.stringify(d).includes("Donor") && !JSON.stringify(d).includes("0300"));
  });
});

describe("people analytics and chapter isolation", () => {
  beforeEach(async () => {
    await db.collection("chapters").insertMany([
      { _id: chA, name: "HM Lahore", city: "Lahore", province: "Punjab", status: "active", leadership: [], published: true, updatedAt: NOW },
      { _id: chB, name: "HM Karachi", city: "Karachi", province: "Sindh", status: "active", leadership: [], published: true, updatedAt: NOW },
    ]);
    await db.collection("applications").insertMany([
      app("member", "approved", new Date("2026-10-31T19:30:00Z"), { chapterId: chA }), // 1 Nov PKT
      app("member", "pending", new Date("2026-09-10T10:00:00Z"), { chapterId: chA }),
      app("member", "approved", new Date("2026-11-02T10:00:00Z"), { chapterId: chB }),
      app("volunteer", "approved", new Date("2026-11-02T10:00:00Z"), { chapterId: chB }),
      app("volunteer", "rejected", new Date("2026-11-03T10:00:00Z")),
    ]);
    await db.collection("chapterRequests").insertOne({ name: "R", email: "r@x.pk", phone: "03001234567", city: "Multan", province: "Punjab", teamSize: 5, plan: "Plan", status: "pending", consentAt: NOW, createdAt: NOW });
  });

  test("central admin sees everything", async () => {
    const r = (await a.peopleAnalytics(db, admin("admin"), NOW))!;
    assert.equal(r.memberTrend!.find((p) => p.key === "2026-11")!.value, 2);
    assert.equal(r.memberTrend!.find((p) => p.key === "2026-10")!.value, 0); // the 31 Oct 19:30Z form is 1 Nov in Pakistan
    assert.deepEqual(r.volunteerStatus, { approved: 1, rejected: 1 });
    assert.deepEqual(r.chapters.map((c) => [c.name, c.members, c.volunteers]), [["HM Karachi", 1, 1], ["HM Lahore", 1, 0]]);
    assert.deepEqual(r.requests, { pending: 1 });
  });

  test("chapter admin sees only their chapter and no chapter requests", async () => {
    const r = (await a.peopleAnalytics(db, admin("chapter_manager", { chapterId: chA }), NOW))!;
    assert.deepEqual(r.memberStatus, { approved: 1, pending: 1 });
    assert.deepEqual(r.volunteerStatus, {});
    assert.deepEqual(r.chapters.map((c) => c.name), ["HM Lahore"]);
    assert.equal(r.requests, null);
    const none = (await a.peopleAnalytics(db, admin("chapter_manager"), NOW))!;
    assert.deepEqual(none.memberStatus, {});
    assert.deepEqual(none.chapters, []);
  });

  test("roles without people permissions get nothing", async () => {
    for (const role of ["finance_officer", "content_manager", "reports_reviewer"] as const) assert.equal(await a.peopleAnalytics(db, admin(role), NOW), null, role);
  });
});

describe("operations analytics", () => {
  test("submissions and queue follow permissions", async () => {
    await db.collection("pageViews").insertMany([
      { at: new Date("2026-11-14T10:00:00Z"), sessionId: "s1", path: "/", device: "Mobile" },
      { at: new Date("2026-11-14T10:05:00Z"), sessionId: "s1", path: "/donate", device: "Mobile" },
      { at: new Date("2026-11-14T11:00:00Z"), sessionId: "s2", path: "/", device: "Desktop" },
    ]);
    await db.collection("messages").insertMany([
      { name: "A", email: "a@x.pk", topic: "Hi", message: "Hello", status: "new", read: false, createdAt: new Date("2026-11-14T10:00:00Z") },
      { name: "B", email: "b@x.pk", topic: "Buy", message: "Spam", status: "spam", read: false, createdAt: new Date("2026-11-14T10:00:00Z") },
    ]);
    const central = await a.operationsAnalytics(db, admin("admin"), "12m", NOW);
    const msgs = central.submissions.find((s) => s.label === "Contact messages")!;
    assert.equal(msgs.series.reduce((s, p) => s + p.value, 0), 1); // spam excluded
    assert.equal(central.queue.find((q) => q.label === "Unread contact messages")!.n, 1);
    assert.ok(Array.isArray(central.recent));

    const finance = await a.operationsAnalytics(db, admin("finance_officer"), "30d", NOW);
    assert.deepEqual(finance.submissions.map((s) => s.label), ["Donation forms"]);
    assert.ok(!finance.queue.some((q) => q.label.includes("message")));
    assert.equal(finance.recent, null);
  });
});

describe("website traffic", () => {
  const view = (at: string, sessionId: string) => ({ at: new Date(at), sessionId, path: "/", device: "Mobile" });

  test("no records: every bucket is no-data (null), never zero", async () => {
    const r = await a.trafficAnalytics(db, "7d", NOW);
    assert.equal(r.points.length, 7);
    assert.ok(r.points.every((p) => p.views === null && p.visits === null));
    assert.equal(r.views, 0);
    assert.equal(r.viewsChange, null);
  });

  test("days before tracking started are gaps; quiet days after it are real zeros", async () => {
    await db.collection("pageViews").insertMany([view("2026-11-11T10:00:00Z", "s1"), view("2026-11-13T10:00:00Z", "s2")]);
    const r = await a.trafficAnalytics(db, "7d", NOW);
    const at = (k: string) => r.points.find((p) => p.key === k)!;
    assert.equal(at("2026-11-10").views, null);
    assert.equal(at("2026-11-11").views, 1);
    assert.equal(at("2026-11-12").views, 0);
    assert.equal(at("2026-11-12").visits, 0);
    // Previous 7 days weren't tracked, so no percentage.
    assert.equal(r.viewsChange, null);
  });

  test("a visit spanning several days counts once per week and once in the total", async () => {
    await db.collection("pageViews").insertMany([
      view("2026-11-10T10:00:00Z", "s1"), view("2026-11-11T10:00:00Z", "s1"), view("2026-11-11T11:00:00Z", "s1"),
      view("2026-11-12T10:00:00Z", "s2"),
    ]);
    const r = await a.trafficAnalytics(db, "90d", NOW);
    assert.equal(r.bucket, "week");
    const week = r.points.find((p) => p.key === "2026-11-09")!;
    assert.deepEqual([week.views, week.visits], [4, 2]);
    assert.deepEqual([r.views, r.visits], [4, 2]);
  });

  test("week buckets follow Pakistan time at midnight", async () => {
    // Sunday 8 Nov 19:30 UTC is Monday 9 Nov 00:30 in Pakistan: the new week.
    await db.collection("pageViews").insertMany([view("2026-11-08T19:30:00Z", "s1"), view("2026-11-08T18:30:00Z", "s2")]);
    const r = await a.trafficAnalytics(db, "90d", NOW);
    assert.equal(r.points.find((p) => p.key === "2026-11-09")!.views, 1);
    assert.equal(r.points.find((p) => p.key === "2026-11-02")!.views, 1);
  });

  test("change vs previous period only when it was fully tracked", async () => {
    await db.collection("pageViews").insertMany([
      view("2026-10-30T10:00:00Z", "old"), // starts tracking before the previous 7 days (2-8 Nov PKT)
      view("2026-11-03T10:00:00Z", "p1"), view("2026-11-04T10:00:00Z", "p2"),
      view("2026-11-10T10:00:00Z", "c1"), view("2026-11-10T11:00:00Z", "c1"), view("2026-11-12T10:00:00Z", "c2"),
    ]);
    const r = await a.trafficAnalytics(db, "7d", NOW);
    assert.deepEqual([r.views, r.visits], [3, 2]);
    assert.equal(r.viewsChange, 50); // 3 vs 2
    assert.equal(r.visitsChange, 0); // 2 vs 2
  });

  test("1-year range is monthly and flagged as limited by the 90-day log", async () => {
    await db.collection("pageViews").insertOne(view("2026-09-01T10:00:00Z", "s1"));
    const r = await a.trafficAnalytics(db, "1y", NOW);
    assert.equal(r.bucket, "month");
    assert.equal(r.limited, true);
    assert.equal(r.points.find((p) => p.key === "2026-08")!.views, null);
    assert.equal(r.points.find((p) => p.key === "2026-09")!.views, 1);
    assert.equal(r.points.find((p) => p.key === "2026-10")!.views, 0);
    assert.equal(a.trafficRangeKey("2y"), "30d");
  });
});

describe("city-wise chapters", () => {
  test("one row per city: chapter, president, active people and open requests; chapter admins see only theirs", async () => {
    await db.collection("chapters").insertMany([
      { _id: chA, name: "HM Lahore", city: "Lahore", province: "Punjab", status: "active", published: true, leadership: [{ position: "President", name: "Sara" }], updatedAt: NOW },
      { _id: chB, name: "HM Karachi", city: "Karachi", province: "Sindh", status: "active", published: true, leadership: [], updatedAt: NOW },
    ]);
    await db.collection("applications").insertMany([
      app("member", "approved", NOW, { chapterId: chA }), app("member", "approved", NOW, { chapterId: chA }),
      app("volunteer", "approved", NOW, { chapterId: chA }), app("member", "pending", NOW, { chapterId: chA }),
      app("member", "approved", NOW, { chapterId: chB }),
    ]);
    const req = (city: string, status: string) => ({ name: "Bilal", email: "b@x.pk", phone: "03001234567", city, province: "Punjab", teamSize: 5, plan: "Ration drives every month.", status, consentAt: NOW, createdAt: NOW });
    await db.collection("chapterRequests").insertMany([req(" lahore ", "approved"), req("Multan", "pending"), req("Multan", "rejected")]);

    const rows = (await a.chaptersByCity(db, admin("admin")))!;
    assert.deepEqual(rows.map((r) => r.city), ["Lahore", "Karachi", "Multan"]);
    const lahore = rows[0];
    assert.deepEqual([lahore.president, lahore.members, lahore.volunteers, lahore.requests, lahore.waiting], ["Sara", 2, 1, 1, 0], "request city matched despite case and spaces");
    assert.equal(rows[1].president, undefined);
    assert.deepEqual([rows[2].chapterId, rows[2].requests, rows[2].waiting], [undefined, 2, 1]);

    const own = (await a.chaptersByCity(db, admin("chapter_manager", { chapterId: chB })))!;
    assert.deepEqual(own.map((r) => [r.city, r.members, r.requests]), [["Karachi", 1, 0]], "no other cities, no requests");
    assert.equal(await a.chaptersByCity(db, admin("finance_officer")), null);
  });
});
