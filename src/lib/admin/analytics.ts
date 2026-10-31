// Analytics for /admin/analytics. Every number is aggregated in MongoDB from real records; nothing
// is estimated. Each section checks its own permission, and chapter admins only get their chapter.
// Dates are bucketed by calendar day in Pakistan time (UTC+5, no daylight saving).
import type { Db, Document } from "mongodb";
import { can } from "../auth/roles.ts";
import { chapterScope, type Admin } from "../auth/scope.ts";
import { taskScope } from "./tasks.ts";

export const ranges = { "7d": { days: 7, label: "Last 7 days", bucket: "day" }, "30d": { days: 30, label: "Last 30 days", bucket: "week" }, "3m": { days: 91, label: "Last 3 months", bucket: "week" }, "6m": { days: 182, label: "Last 6 months", bucket: "month" }, "12m": { days: 365, label: "Last 12 months", bucket: "month" } } as const;
export type RangeKey = keyof typeof ranges;
export const rangeKey = (v: unknown): RangeKey => (typeof v === "string" && v in ranges ? (v as RangeKey) : "30d");

const TZ = "Asia/Karachi";
const OFFSET = 5 * 3600_000;
const DAY = 864e5;
// Pakistan calendar day of a moment, as YYYY-MM-DD.
export const pkDay = (d: Date) => new Date(+d + OFFSET).toISOString().slice(0, 10);
// The moment a Pakistan calendar day starts.
const dayStart = (day: string) => new Date(Date.parse(`${day}T00:00:00Z`) - OFFSET);

// The current period ends now and starts at Pakistan midnight `days - 1` days ago (so it covers
// `days` calendar days including today). The previous period is the same length, just before it.
export function periods(range: RangeKey, now = new Date()) {
  const { days } = ranges[range];
  const start = new Date(+dayStart(pkDay(now)) - (days - 1) * DAY);
  return { start, end: now, prevStart: new Date(+start - days * DAY), prevEnd: start };
}

// Bucket key for a day: the day itself, the Monday of its week, or its month.
export function bucketOf(day: string, bucket: "day" | "week" | "month") {
  if (bucket === "month") return day.slice(0, 7);
  if (bucket === "day") return day;
  const d = new Date(`${day}T00:00:00Z`);
  return new Date(+d - ((d.getUTCDay() + 6) % 7) * DAY).toISOString().slice(0, 10);
}

// Every bucket from start to end, so days with no records still show as zero.
export function bucketKeys(start: Date, end: Date, bucket: "day" | "week" | "month") {
  const keys: string[] = [];
  for (let t = +start; t <= +end; t += DAY) {
    const k = bucketOf(pkDay(new Date(t)), bucket);
    if (keys.at(-1) !== k) keys.push(k);
  }
  return keys;
}

// Change from the previous period, in whole percent. null when the previous period was zero,
// because growth from nothing has no meaningful percentage; the UI says "no earlier data" instead.
export const change = (current: number, previous: number) => (previous > 0 ? Math.round(((current - previous) / previous) * 100) : null);

const dayKey = (field: string) => ({ $dateToString: { date: `$${field}`, format: "%Y-%m-%d", timezone: TZ } });
// A usable amount: a positive number. Anything else is counted separately, never summed.
const validAmount = { amount: { $type: "number", $gt: 0 } };

type Series = { key: string; value: number }[];
function fill(keys: string[], rows: { _id: string; n: number }[], bucket: "day" | "week" | "month"): Series {
  const sums = new Map<string, number>();
  for (const r of rows) sums.set(bucketOf(r._id, bucket), (sums.get(bucketOf(r._id, bucket)) ?? 0) + r.n);
  return keys.map((key) => ({ key, value: sums.get(key) ?? 0 }));
}

// Count (or sum of `sumField`) per Pakistan day within [from, to).
async function daily(db: Db, collection: string, match: Document, from: Date, to: Date, dateField = "createdAt", sumField?: string) {
  return db.collection(collection).aggregate<{ _id: string; n: number }>([
    { $match: { ...match, [dateField]: { $gte: from, $lt: to } } },
    { $group: { _id: dayKey(dateField), n: { $sum: sumField ? `$${sumField}` : 1 } } },
  ]).toArray();
}

// ---- Donations (donations.view) ----------------------------------------------------------
// Dated by when the donor submitted it (createdAt). Only verified donations count as funds.
const donationTotals = (db: Db, from: Date, to: Date) => db.collection("donations").aggregate<{ _id: string; amount: number; count: number }>([
  { $match: { createdAt: { $gte: from, $lt: to }, ...validAmount } },
  { $group: { _id: "$status", amount: { $sum: "$amount" }, count: { $sum: 1 } } },
]).toArray();
function statusOf(rows: { _id: string; amount: number; count: number }[]) {
  const by = (s: string) => rows.find((r) => r._id === s) ?? { amount: 0, count: 0 };
  return Object.fromEntries(["verified", "pending", "rejected"].map((s) => [s, { amount: by(s).amount, count: by(s).count }])) as Record<"verified" | "pending" | "rejected", { amount: number; count: number }>;
}

// Just the totals by status: one query, for the dashboard card.
export async function donationStatus(db: Db, me: Admin, range: RangeKey, now = new Date()) {
  if (!can(me.role, "donations.view")) return null;
  const { start, end } = periods(range, now);
  return statusOf(await donationTotals(db, start, end));
}

export async function donationAnalytics(db: Db, me: Admin, range: RangeKey, now = new Date()) {
  if (!can(me.role, "donations.view")) return null;
  const { start, end, prevStart, prevEnd } = periods(range, now);
  const { bucket } = ranges[range];
  const col = db.collection("donations");
  const verified = { status: "verified", ...validAmount };
  const [cur, prev, trend, prevTrend, methods, projects, invalid] = await Promise.all([
    donationTotals(db, start, end),
    donationTotals(db, prevStart, prevEnd),
    daily(db, "donations", verified, start, end, "createdAt", "amount"),
    daily(db, "donations", verified, prevStart, prevEnd, "createdAt", "amount"),
    col.aggregate<{ _id: string; amount: number; count: number }>([
      { $match: { ...verified, createdAt: { $gte: start, $lt: end } } },
      { $group: { _id: "$method", amount: { $sum: "$amount" }, count: { $sum: 1 } } },
      { $sort: { amount: -1 } },
    ]).toArray(),
    col.aggregate<{ _id: unknown; title: string; amount: number; count: number }>([
      { $match: { ...verified, createdAt: { $gte: start, $lt: end } } },
      { $group: { _id: { $ifNull: ["$projectId", "$projectSlug"] }, title: { $first: "$projectTitle" }, amount: { $sum: "$amount" }, count: { $sum: 1 } } },
      { $sort: { amount: -1 } },
      { $limit: 12 },
    ]).toArray(),
    col.countDocuments({ createdAt: { $gte: start, $lt: end }, $nor: [validAmount] }),
  ]);
  const by = (rows: typeof cur, s: string) => rows.find((r) => r._id === s) ?? { amount: 0, count: 0 };
  const status = statusOf(cur);
  const keys = bucketKeys(start, end, bucket);
  const prevKeys = bucketKeys(prevStart, new Date(+prevEnd - 1), bucket);
  return {
    status,
    previousVerified: by(prev, "verified").amount,
    change: change(status.verified.amount, by(prev, "verified").amount),
    trend: fill(keys, trend, bucket),
    // Previous period's buckets, lined up by position with the current ones for the comparison line.
    previousTrend: fill(prevKeys, prevTrend, bucket).slice(-keys.length),
    methods: methods.map((m) => ({ label: m._id || "Not recorded", amount: m.amount, count: m.count })),
    projects: projects.map((p) => ({ title: p.title || "General fund", amount: p.amount, count: p.count })),
    invalid,
  };
}

// ---- City-wise chapters ------------------------------------------------------------------
// One row per city: its chapter (if any), president, active members/volunteers, and open/total requests.
// Chapter admins see only their own chapter's city; requests are counted only for chapters.approve.
export type CityRow = { city: string; chapterId?: string; chapter?: string; status?: string; president?: string; members: number; volunteers: number; requests: number; waiting: number };
export async function chaptersByCity(db: Db, me: Admin): Promise<CityRow[] | null> {
  if (!can(me.role, "chapters.manage")) return null;
  const withRequests = can(me.role, "chapters.approve");
  const [chapters, people, requests] = await Promise.all([
    db.collection("chapters").find(chapterScope(me, "_id"), { projection: { name: 1, city: 1, status: 1, leadership: 1 } }).toArray(),
    db.collection("applications").aggregate<{ _id: { chapterId: unknown; kind: string }; n: number }>([
      { $match: { status: "approved", active: true, chapterId: { $exists: true }, ...chapterScope(me) } },
      { $group: { _id: { chapterId: "$chapterId", kind: "$kind" }, n: { $sum: 1 } } },
    ]).toArray(),
    withRequests ? db.collection("chapterRequests").aggregate<{ _id: string; n: number; waiting: number }>([
      { $group: { _id: { $toLower: { $trim: { input: "$city" } } }, n: { $sum: 1 }, waiting: { $sum: { $cond: [{ $in: ["$status", ["pending", "under_review"]] }, 1, 0] } }, city: { $first: "$city" } } },
    ]).toArray() as Promise<{ _id: string; n: number; waiting: number; city: string }[]> : Promise.resolve([] as { _id: string; n: number; waiting: number; city: string }[]),
  ]);
  const count = (id: unknown, kind: string) => people.find((p) => String(p._id.chapterId) === String(id) && p._id.kind === kind)?.n ?? 0;
  const rows = new Map<string, CityRow>();
  for (const c of chapters) {
    const key = String(c.city).trim().toLowerCase();
    rows.set(key, {
      city: c.city, chapterId: String(c._id), chapter: c.name, status: c.status,
      president: (c.leadership as { position: string; name: string }[] | undefined)?.find((l) => l.position === "President")?.name,
      members: count(c._id, "member"), volunteers: count(c._id, "volunteer"), requests: 0, waiting: 0,
    });
  }
  for (const r of requests) {
    const row = rows.get(r._id) ?? { city: r.city, members: 0, volunteers: 0, requests: 0, waiting: 0 };
    rows.set(r._id, { ...row, requests: r.n, waiting: r.waiting });
  }
  // Cities with a running chapter first, then by how much activity they have.
  return [...rows.values()].sort((a, b) => Number(!!b.chapterId) - Number(!!a.chapterId) || b.members + b.volunteers + b.requests - (a.members + a.volunteers + a.requests) || a.city.localeCompare(b.city));
}

// ---- Members, volunteers, chapters --------------------------------------------------------
// Chapter admins see only records assigned to their chapter (the same rule as their lists).
export async function peopleAnalytics(db: Db, me: Admin, now = new Date()) {
  const members = can(me.role, "members.manage");
  const volunteers = can(me.role, "volunteers.manage");
  if (!members && !volunteers && !can(me.role, "chapters.manage")) return null;
  const scope = chapterScope(me);
  const year = periods("12m", now);
  const statusCounts = (kind: string) => db.collection("applications").aggregate<{ _id: string; n: number }>([
    { $match: { kind, ...scope } },
    { $group: { _id: "$status", n: { $sum: 1 } } },
  ]).toArray();
  const [memberRows, memberStatus, volunteerStatus, chapters, perChapter, requests] = await Promise.all([
    members ? daily(db, "applications", { kind: "member", ...scope }, year.start, year.end) : [],
    members ? statusCounts("member") : [],
    volunteers ? statusCounts("volunteer") : [],
    can(me.role, "chapters.manage") ? db.collection("chapters").find(chapterScope(me, "_id"), { projection: { name: 1, status: 1 } }).toArray() : [],
    can(me.role, "chapters.manage") ? db.collection("applications").aggregate<{ _id: { chapterId: unknown; kind: string }; n: number }>([
      { $match: { status: "approved", active: true, chapterId: { $exists: true }, ...scope } },
      { $group: { _id: { chapterId: "$chapterId", kind: "$kind" }, n: { $sum: 1 } } },
    ]).toArray() : [],
    can(me.role, "chapters.approve") ? db.collection("chapterRequests").aggregate<{ _id: string; n: number }>([{ $group: { _id: "$status", n: { $sum: 1 } } }]).toArray() : null,
  ]);
  const count = (chapterId: unknown, kind: string) => perChapter.find((r) => String(r._id.chapterId) === String(chapterId) && r._id.kind === kind)?.n ?? 0;
  const asRecord = (rows: { _id: string; n: number }[]) => Object.fromEntries(rows.map((r) => [r._id, r.n])) as Record<string, number>;
  return {
    memberTrend: members ? fill(bucketKeys(year.start, year.end, "month"), memberRows, "month") : null,
    memberStatus: members ? asRecord(memberStatus) : null,
    volunteerStatus: volunteers ? asRecord(volunteerStatus) : null,
    chapters: chapters.map((c) => ({ name: c.name as string, status: c.status as string, members: count(c._id, "member"), volunteers: count(c._id, "volunteer") })).sort((a, b) => b.members + b.volunteers - (a.members + a.volunteers)),
    requests: requests && asRecord(requests),
  };
}

// ---- Website and operations (dashboard.view; each part also needs its own permission) -----
// Public form submissions per bucket, one series per form this role may see.
export async function submissionAnalytics(db: Db, me: Admin, range: RangeKey, now = new Date()) {
  const p = periods(range, now);
  const { bucket } = ranges[range];
  const scope = chapterScope(me);
  const forms: { label: string; collection: string; match: Document; show: boolean }[] = [
    { label: "Contact messages", collection: "messages", match: { status: { $ne: "spam" } }, show: can(me.role, "messages.manage") },
    { label: "Membership applications", collection: "applications", match: { kind: "member", ...scope }, show: can(me.role, "members.manage") },
    { label: "Volunteer applications", collection: "applications", match: { kind: "volunteer", ...scope }, show: can(me.role, "volunteers.manage") },
    { label: "Chapter requests", collection: "chapterRequests", match: {}, show: can(me.role, "chapters.approve") },
    { label: "Donation forms", collection: "donations", match: {}, show: can(me.role, "donations.view") },
  ];
  const keys = bucketKeys(p.start, p.end, bucket);
  return Promise.all(forms.filter((f) => f.show).map(async (f) => ({ label: f.label, series: fill(keys, await daily(db, f.collection, f.match, p.start, p.end), bucket) })));
}

export async function operationsAnalytics(db: Db, me: Admin, range: RangeKey, now = new Date()) {
  const scope = chapterScope(me);
  const pending = { status: { $in: ["pending", "under_review"] } };
  const [submissions, queue, recent] = await Promise.all([
    submissionAnalytics(db, me, range, now),
    Promise.all([
      can(me.role, "members.manage") && { label: "Membership applications to review", href: "/admin/members", n: db.collection("applications").countDocuments({ kind: "member", ...pending, ...scope }) },
      can(me.role, "volunteers.manage") && { label: "Volunteer applications to review", href: "/admin/volunteers", n: db.collection("applications").countDocuments({ kind: "volunteer", ...pending, ...scope }) },
      can(me.role, "chapters.approve") && { label: "Chapter requests to review", href: "/admin/chapter-requests", n: db.collection("chapterRequests").countDocuments(pending) },
      can(me.role, "donations.view") && { label: "Donations awaiting confirmation", href: "/admin/donations", n: db.collection("donations").countDocuments({ status: "pending" }) },
      can(me.role, "messages.manage") && { label: "Unread contact messages", href: "/admin/messages", n: db.collection("messages").countDocuments({ read: false, status: { $ne: "spam" } }) },
      can(me.role, "tasks.use") && { label: "Overdue tasks", href: "/admin/tasks?sort=due", n: db.collection("tasks").countDocuments({ $and: [taskScope(me), { status: { $ne: "done" }, dueAt: { $lt: now } }] }) },
    ].filter((x) => x !== false).map(async (x) => ({ ...x, n: await x.n }))),
    // Who did what, without the details (meta) that may hold personal data.
    can(me.role, "audit.view") ? db.collection("auditLogs").find({}, { projection: { at: 1, actorEmail: 1, action: 1 } }).sort({ at: -1 }).limit(10).toArray() : null,
  ]);
  return {
    submissions,
    queue,
    recent,
  };
}

// ---- Website traffic (dashboard.view) ------------------------------------------------------
export const trafficRanges = { "7d": { days: 7, label: "7 days", bucket: "day" }, "30d": { days: 30, label: "30 days", bucket: "day" }, "90d": { days: 90, label: "90 days", bucket: "week" }, "1y": { days: 365, label: "1 year", bucket: "month" } } as const;
export type TrafficRange = keyof typeof trafficRanges;
export const trafficRangeKey = (v: unknown): TrafficRange => (typeof v === "string" && v in trafficRanges ? (v as TrafficRange) : "30d");
export const RETENTION_DAYS = 90; // pageViews expire after 90 days (TTL index in db.ts)

const truncUnit = { day: "day", week: "week", month: "month" } as const;
// Bucket key computed in MongoDB, matching bucketOf(): Pakistan days, weeks from Monday, months.
const bucketExpr = (bucket: "day" | "week" | "month") => ({
  $dateToString: { date: { $dateTrunc: { date: "$at", unit: truncUnit[bucket], timezone: TZ, startOfWeek: "monday" } }, format: bucket === "month" ? "%Y-%m" : "%Y-%m-%d", timezone: TZ },
});

// Page views = tracked page loads. Visits = distinct browser sessions; a session seen on several
// days of one week counts once in that week, and once in the period total.
// Buckets from before the earliest record still stored (tracking not started yet, or already
// expired after 90 days) are null — "no data" — never zero.
export async function trafficAnalytics(db: Db, range: TrafficRange, now = new Date()) {
  const { days, bucket } = trafficRanges[range];
  const start = new Date(+dayStart(pkDay(now)) - (days - 1) * DAY);
  const prevStart = new Date(+start - days * DAY);
  const col = db.collection("pageViews");
  const totals = (from: Date, to: Date) => col.aggregate<{ views: number; visits: number }>([
    { $match: { at: { $gte: from, $lt: to } } },
    { $group: { _id: "$sessionId", views: { $sum: 1 } } },
    { $group: { _id: null, views: { $sum: "$views" }, visits: { $sum: 1 } } },
  ]).next();
  const [first, rows, cur, prev] = await Promise.all([
    col.find({}, { projection: { at: 1 } }).sort({ at: 1 }).limit(1).next(),
    col.aggregate<{ _id: string; views: number; visits: number }>([
      { $match: { at: { $gte: start, $lt: now } } },
      { $group: { _id: { b: bucketExpr(bucket), s: "$sessionId" }, views: { $sum: 1 } } },
      { $group: { _id: "$_id.b", views: { $sum: "$views" }, visits: { $sum: 1 } } },
    ]).toArray(),
    totals(start, now),
    totals(prevStart, start),
  ]);
  const since = first?.at as Date | undefined;
  const firstKey = since && bucketOf(pkDay(since), bucket);
  const points = bucketKeys(start, now, bucket).map((key) => {
    const r = rows.find((x) => x._id === key);
    const covered = Boolean(firstKey && key >= firstKey);
    return { key, views: covered ? r?.views ?? 0 : null, visits: covered ? r?.visits ?? 0 : null };
  });
  // Compare only when the whole previous period was being tracked.
  const comparable = Boolean(since && since <= prevStart);
  const views = cur?.views ?? 0, visits = cur?.visits ?? 0;
  return {
    range, bucket, since: since ?? null, points,
    views, visits,
    viewsChange: comparable ? change(views, prev?.views ?? 0) : null,
    visitsChange: comparable ? change(visits, prev?.visits ?? 0) : null,
    // Ranges longer than the 90-day log can only ever be partly filled.
    limited: days > RETENTION_DAYS,
  };
}
