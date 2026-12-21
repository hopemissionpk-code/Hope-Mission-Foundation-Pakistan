// Admin API under /api/v1/admin. Every route checks the same permission as its admin page.
// Reads mirror the admin pages' queries (filters, projections, sort, page size, chapter scope);
// writes call the same shared functions as the server actions (src/lib/admin/*).
import express, { type Request, type Response } from "express";
import { ObjectId, type Db, type Document, type Filter } from "mongodb";
import { buildFilter, statusLabels } from "../app/admin/(panel)/applications/filters.ts";
import * as applications from "../lib/admin/applications.ts";
import { deleteBloodDonor, deleteBloodRequest, markBloodRequestHandled, updateBloodDonor } from "../lib/admin/blood.ts";
import { decideRequest, deleteRequest } from "../lib/admin/chapterRequests.ts";
import { writeAudit } from "../lib/admin/core.ts";
import { deleteChapter, saveChapter } from "../lib/admin/chapters.ts";
import { deleteDonation, updateDonation } from "../lib/admin/donations.ts";
import { deleteMessage, updateMessage } from "../lib/admin/messages.ts";
import * as projects from "../lib/admin/projects.ts";
import * as tasks from "../lib/admin/tasks.ts";
import * as users from "../lib/admin/users.ts";
import { can, type Permission } from "../lib/auth/roles.ts";
import { chapterScope, type Admin } from "../lib/auth/scope.ts";
import { csvFilename, toCsv } from "../lib/csv.ts";
import { eligibilityFilter } from "../lib/eligibility.ts";
import { escapeRegex, listParams } from "../lib/filters.ts";
import { formValues } from "../lib/submissions.ts";
import { requireAdmin } from "./auth.ts";
import { adminSecretsProjection } from "../lib/auth/mfa.ts";

type Query = Record<string, string | string[] | undefined>;
const q = (req: Request) => req.query as Query;
const me = (res: Response) => res.locals.admin as Admin;
// JSON body as the same string fields a form would send; anything else (objects, numbers) is dropped.
const body = (req: Request) => formValues(Object.entries(req.body && typeof req.body === "object" && !Array.isArray(req.body) ? req.body : {}));
// Out-of-scope and missing records look the same, so their existence is not revealed.
const notFound = (res: Response) => res.status(404).json({ error: "Not found." });
const reply = (res: Response, r: { error: string; code: number } | object, okStatus = 200) => ("error" in r && "code" in r ? res.status(r.code).json({ error: r.error }) : res.status(okStatus).json(r));
// Route params are always single strings here; String() also satisfies the template-path typing.
const param = (req: Request) => String(req.params.id);
const oid = (id: string) => (ObjectId.isValid(id) ? new ObjectId(id) : null);
const pages = (total: number, size: number) => Math.max(1, Math.ceil(total / size));
const history = (db: Db, target: string, limit: number) => db.collection("auditLogs").find({ target }).sort({ at: -1 }).limit(limit).toArray();
const search = (fields: string[], text: string) => ({ $or: fields.map((f) => ({ [f]: { $regex: escapeRegex(text), $options: "i" } })) });

// Same cards and feeds as the dashboard page (src/app/admin/(panel)/page.tsx).
const cards = [
  { label: "Active city chapters", collection: "chapters", filter: { status: "active" } },
  { label: "Active members", collection: "applications", filter: { kind: "member", status: "approved", active: true } },
  { label: "Pending membership applications", collection: "applications", filter: { kind: "member", status: { $in: ["pending", "under_review"] } } },
  { label: "Active volunteers", collection: "applications", filter: { kind: "volunteer", status: "approved", active: true } },
  { label: "Pending volunteer applications", collection: "applications", filter: { kind: "volunteer", status: { $in: ["pending", "under_review"] } } },
  { label: "Pending chapter requests", collection: "chapterRequests", filter: { status: { $in: ["pending", "under_review"] } } },
  { label: "Donations awaiting confirmation", collection: "donations", filter: { status: "pending" } },
  { label: "Unread contact messages", collection: "messages", filter: { read: false, status: { $ne: "spam" } } },
];
const feeds: { type: string; permission: Permission; collection: string; filter?: object; href: string; scoped?: boolean }[] = [
  { type: "Membership", permission: "members.manage", collection: "applications", filter: { kind: "member" }, href: "/admin/members", scoped: true },
  { type: "Volunteer", permission: "volunteers.manage", collection: "applications", filter: { kind: "volunteer" }, href: "/admin/volunteers", scoped: true },
  { type: "Chapter request", permission: "chapters.approve", collection: "chapterRequests", href: "/admin/chapter-requests" },
  { type: "Donation", permission: "donations.view", collection: "donations", href: "/admin/donations" },
  { type: "Contact message", permission: "messages.manage", collection: "messages", href: "/admin/messages" },
];
const FEED = 12;
const visitRanges = ["1", "7", "30", "90"];

export function adminRoutes(db: Db) {
  const r = express.Router();
  const auth = (p?: Permission) => requireAdmin(db, p);

  // ---- Dashboard and visitors ------------------------------------------------------------
  r.get("/dashboard", auth(), async (_req, res) => {
    const admin = me(res);
    const allowed = feeds.filter((f) => can(admin.role, f.permission));
    const [counts, recentAudit, submissions] = await Promise.all([
      Promise.all(cards.map(async (c) => ({ label: c.label, count: await db.collection(c.collection).countDocuments(c.filter ?? {}) }))),
      can(admin.role, "audit.view") ? db.collection("auditLogs").find().sort({ at: -1 }).limit(8).toArray() : undefined,
      Promise.all(allowed.map(async (f) => {
        const rows = await db.collection<{ createdAt: Date }>(f.collection)
          .find({ ...f.filter, ...(f.scoped && chapterScope(admin)) }, { projection: { name: 1, city: 1, topic: 1, projectTitle: 1, status: 1, createdAt: 1 } })
          .sort({ createdAt: -1 }).limit(FEED).toArray();
        return rows.map((row) => ({ ...row, type: f.type, href: `${f.href}/${row._id}` }));
      })).then((lists) => lists.flat().sort((a, b) => +b.createdAt - +a.createdAt).slice(0, FEED)),
    ]);
    res.json({ counts, submissions, recentAudit });
  });

  r.get("/visitors", auth("dashboard.view"), async (req, res) => {
    const PAGE = 30;
    const { page } = listParams(q(req));
    const days = typeof req.query.days === "string" && visitRanges.includes(req.query.days) ? req.query.days : "7";
    const match = { at: { $gte: new Date(Date.now() - Number(days) * 864e5) } };
    const col = db.collection("pageViews");
    const top = (field: string) => [
      { $match: match },
      ...(field === "path" ? [] : [{ $group: { _id: "$sessionId", v: { $first: `$${field}` } } }, { $project: { [field]: "$v" } }]),
      { $group: { _id: `$${field}`, n: { $sum: 1 } } },
      { $sort: { n: -1 } },
      { $limit: 8 },
    ];
    const [visits, views, cities, sources, paths] = await Promise.all([
      col.aggregate([
        { $match: match },
        { $sort: { at: 1 } },
        { $group: { _id: "$sessionId", start: { $first: "$at" }, end: { $last: "$at" }, city: { $first: "$city" }, region: { $first: "$region" }, country: { $first: "$country" }, source: { $first: "$source" }, device: { $first: "$device" }, pages: { $push: { path: "$path", at: "$at" } } } },
        { $sort: { start: -1 } },
        { $facet: { rows: [{ $skip: (page - 1) * PAGE }, { $limit: PAGE }], total: [{ $count: "n" }] } },
      ]).next() as Promise<{ rows: Document[]; total: { n: number }[] } | null>,
      col.countDocuments(match),
      col.aggregate(top("city")).toArray(),
      col.aggregate(top("source")).toArray(),
      col.aggregate(top("path")).toArray(),
    ]);
    const total = visits?.total[0]?.n ?? 0;
    res.json({ days, page, pages: pages(total, PAGE), total, views, visits: visits?.rows ?? [], top: { cities, sources, paths } });
  });

  // ---- Messages ----------------------------------------------------------------------------
  // Blood donation: donors (filter by group), and camp / urgent patient requests.
  r.get("/blood-donors", auth("volunteers.manage"), async (req, res) => {
    const PAGE = 25;
    const { page, q: text, status } = listParams(q(req));
    const group = String(req.query.group ?? "");
    const filter: Filter<Document> = /^(A|B|AB|O)[+-]$/.test(group) ? { bloodGroup: group } : {};
    Object.assign(filter, eligibilityFilter(status));
    if (text) Object.assign(filter, search(["name", "city", "town", "phone", "cnic"], text));
    const col = db.collection("bloodDonors");
    const [rows, total] = await Promise.all([col.find(filter).sort({ createdAt: -1 }).skip((page - 1) * PAGE).limit(PAGE).toArray(), col.countDocuments(filter)]);
    res.json({ rows, total, page, pages: pages(total, PAGE) });
  });
  r.get("/blood-requests", auth("volunteers.manage"), async (req, res) => {
    const PAGE = 25;
    const { page } = listParams(q(req));
    const filter = { type: req.query.type === "camp" ? "camp" : "patient" };
    const col = db.collection("bloodRequests");
    const [rows, total] = await Promise.all([col.find(filter).sort({ status: -1, createdAt: -1 }).skip((page - 1) * PAGE).limit(PAGE).toArray(), col.countDocuments(filter)]);
    res.json({ rows, total, page, pages: pages(total, PAGE) });
  });
  r.post("/blood-requests/:id/handled", auth("volunteers.manage"), async (req, res) => reply(res, await markBloodRequestHandled(db, me(res), param(req))));
  r.delete("/blood-requests/:id", auth("volunteers.manage"), async (req, res) => reply(res, await deleteBloodRequest(db, me(res), param(req))));
  r.patch("/blood-donors/:id", auth("volunteers.manage"), async (req, res) => reply(res, await updateBloodDonor(db, me(res), param(req), body(req))));
  r.delete("/blood-donors/:id", auth("volunteers.manage"), async (req, res) => reply(res, await deleteBloodDonor(db, me(res), param(req))));

  r.get("/messages", auth("messages.manage"), async (req, res) => {
    const PAGE = 25;
    const { page, q: text, status } = listParams(q(req));
    const filter: Filter<Document> = status ? { status } : { status: { $ne: "spam" } };
    if (text) Object.assign(filter, search(["name", "email", "topic", "message"], text));
    if (req.query.unread === "1") filter.read = false;
    const col = db.collection("messages");
    const [rows, total] = await Promise.all([
      col.find(filter, { projection: { name: 1, topic: 1, status: 1, read: 1, createdAt: 1, message: 1 } }).sort({ createdAt: -1 }).skip((page - 1) * PAGE).limit(PAGE).toArray(),
      col.countDocuments(filter),
    ]);
    res.json({ rows, total, page, pages: pages(total, PAGE) });
  });

  // Opening a message marks it read, as the admin page does.
  r.get("/messages/:id", auth("messages.manage"), async (req, res) => {
    const _id = oid(param(req));
    if (!_id) return notFound(res);
    const message = await db.collection("messages").findOneAndUpdate({ _id }, { $set: { read: true } }, { returnDocument: "after" });
    if (!message) return notFound(res);
    const assignees = (await db.collection("admins").find({ active: true }, { projection: { name: 1, role: 1 } }).sort({ name: 1 }).toArray())
      .filter((a) => can(a.role, "messages.manage"))
      .map((a) => ({ id: String(a._id), name: a.name as string }));
    res.json({ message, assignees });
  });

  r.patch("/messages/:id", auth("messages.manage"), async (req, res) => reply(res, await updateMessage(db, me(res), param(req), body(req))));
  r.delete("/messages/:id", auth("messages.manage"), async (req, res) => reply(res, await deleteMessage(db, me(res), param(req))));

  // ---- Members and volunteers ------------------------------------------------------------
  for (const kind of ["member", "volunteer"] as const) {
    const base = `/${kind}s`;
    const permission = applications.kindPermission[kind];

    r.get(base, auth(permission), async (req, res) => {
      const PAGE = 25;
      const scope = chapterScope(me(res));
      const { page } = listParams(q(req));
      const { filter } = buildFilter(kind, q(req), scope);
      const col = db.collection("applications");
      const [rows, total, pending] = await Promise.all([
        col.find(filter, { projection: { name: 1, city: 1, department: 1, status: 1, active: 1, memberId: 1, createdAt: 1 } }).sort({ createdAt: -1 }).skip((page - 1) * PAGE).limit(PAGE).toArray(),
        col.countDocuments(filter),
        col.countDocuments({ kind, status: "pending", ...scope }),
      ]);
      res.json({ rows, total, pending, page, pages: pages(total, PAGE) });
    });

    // Same columns, filters, scope, row cap and audit entry as the admin CSV export.
    r.get(`${base}/export`, auth(permission), async (req, res) => {
      const sp = q(req);
      const { filter } = buildFilter(kind, sp, chapterScope(me(res)));
      const rows = await db.collection("applications").find(filter).sort({ createdAt: -1 }).limit(10_000).toArray();
      await writeAudit(db, me(res), `${kind}.export`, undefined, { rows: rows.length, filter: sp });
      const csv = toCsv(
        ["Member ID", "Name", "Email", "Phone", "City", "Province", "Department", "Status", "Active", "Applied", "Decided"],
        rows.map((a) => [a.memberId, a.name, a.email, a.phone, a.city, a.province, a.department, statusLabels[a.status], a.status === "approved" ? (a.active ? "Yes" : "No") : "", a.createdAt, a.reviewedAt]),
      );
      res.set({ "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="${csvFilename(kind === "member" ? "Members" : "Volunteers")}"`, "Cache-Control": "no-store" }).send(csv);
    });

    r.get(`${base}/:id`, auth(permission), async (req, res) => {
      const _id = oid(param(req));
      if (!_id) return notFound(res);
      const admin = me(res);
      const [record, auditHistory, chapters] = await Promise.all([
        db.collection("applications").findOne({ _id, kind, ...chapterScope(admin) }),
        history(db, `application:${param(req)}`, 30),
        db.collection("chapters").find(chapterScope(admin, "_id"), { projection: { name: 1 } }).sort({ name: 1 }).limit(500).toArray(),
      ]);
      if (!record) return notFound(res);
      res.json({ record, history: auditHistory, chapters: chapters.map((c) => ({ id: String(c._id), name: c.name })) });
    });

    r.patch(`${base}/:id`, auth(permission), async (req, res) => reply(res, await applications.editRecord(db, me(res), kind, param(req), body(req))));
    r.delete(`${base}/:id`, auth(permission), async (req, res) => reply(res, await applications.deleteRecord(db, me(res), kind, param(req))));
    r.post(`${base}/:id/decision`, auth(permission), async (req, res) => reply(res, await applications.decide(db, me(res), kind, param(req), body(req))));
    r.post(`${base}/:id/active`, auth(permission), async (req, res) => {
      const active = req.body?.active;
      if (typeof active !== "boolean") return res.status(400).json({ error: "Send active: true or false." });
      await applications.setActive(db, me(res), kind, param(req), active);
      res.json({ ok: "Saved." });
    });
  }

  r.get("/members/:id/card", auth("members.manage"), async (req, res) => {
    const _id = oid(param(req));
    if (!_id) return notFound(res);
    const m = await db.collection("applications").findOne({ _id, kind: "member", status: "approved", ...chapterScope(me(res)) });
    if (!m?.memberId) return notFound(res);
    const chapter = m.chapterId ? await db.collection("chapters").findOne({ _id: m.chapterId }, { projection: { name: 1 } }) : null;
    res.json({ memberId: m.memberId, name: m.name, city: m.city, province: m.province, department: m.department, chapter: chapter?.name, memberSince: m.activeSince ?? m.reviewedAt, expiresAt: m.expiresAt });
  });

  // ---- Chapter requests --------------------------------------------------------------------
  r.get("/chapter-requests", auth("chapters.approve"), async (req, res) => {
    const PAGE = 25;
    const { page, q: text, status } = listParams(q(req));
    const filter: Filter<Document> = {};
    if (text) Object.assign(filter, search(["name", "email", "phone", "city"], text));
    if (status) filter.status = status;
    const col = db.collection("chapterRequests");
    const [rows, total, open] = await Promise.all([
      col.find(filter, { projection: { name: 1, city: 1, province: 1, teamSize: 1, status: 1, createdAt: 1 } }).sort({ createdAt: -1 }).skip((page - 1) * PAGE).limit(PAGE).toArray(),
      col.countDocuments(filter),
      col.countDocuments({ status: { $in: ["pending", "under_review"] } }),
    ]);
    res.json({ rows, total, open, page, pages: pages(total, PAGE) });
  });

  r.get("/chapter-requests/:id", auth("chapters.approve"), async (req, res) => {
    const _id = oid(param(req));
    if (!_id) return notFound(res);
    const [record, auditHistory] = await Promise.all([db.collection("chapterRequests").findOne({ _id }), history(db, `chapterRequest:${param(req)}`, 30)]);
    if (!record) return notFound(res);
    res.json({ record, history: auditHistory });
  });

  r.post("/chapter-requests/:id/decision", auth("chapters.approve"), async (req, res) => reply(res, await decideRequest(db, me(res), param(req), body(req))));
  r.delete("/chapter-requests/:id", auth("chapters.approve"), async (req, res) => reply(res, await deleteRequest(db, me(res), param(req))));

  // ---- Chapters ----------------------------------------------------------------------------
  r.get("/chapters", auth("chapters.manage"), async (req, res) => {
    const PAGE = 20;
    const sp = q(req);
    const { page, q: text, status } = listParams(sp);
    const province = typeof sp.province === "string" ? sp.province : "";
    const filter: Filter<Document> = { ...chapterScope(me(res), "_id") };
    if (text) Object.assign(filter, search(["name", "city"], text));
    if (status) filter.status = status;
    if (province) filter.province = province;
    const col = db.collection("chapters");
    const [rows, total] = await Promise.all([
      col.find(filter, { projection: { name: 1, city: 1, province: 1, status: 1, published: 1, leadership: 1 } }).sort({ city: 1 }).skip((page - 1) * PAGE).limit(PAGE).toArray(),
      col.countDocuments(filter),
    ]);
    res.json({ rows, total, page, pages: pages(total, PAGE) });
  });

  // Prefill for "create chapter from an approved request", as the new-chapter page does.
  r.get("/chapters/prefill", auth("chapters.approve"), async (req, res) => {
    const from = typeof req.query.from === "string" ? oid(req.query.from) : null;
    const cr = from ? await db.collection("chapterRequests").findOne({ _id: from, status: "approved" }) : null;
    if (!cr) return notFound(res);
    res.json({ name: `Hope Mission ${cr.city}`, city: cr.city, province: cr.province, phone: cr.phone, email: cr.email, leadership: [{ position: "President", name: cr.name, phone: cr.phone }] });
  });

  r.get("/chapters/:id", auth("chapters.manage"), async (req, res) => {
    const admin = me(res);
    const _id = oid(param(req));
    if (!_id || (admin.role === "chapter_manager" && String(admin.chapterId) !== param(req))) return notFound(res);
    const [record, auditHistory] = await Promise.all([db.collection("chapters").findOne({ _id }), history(db, `chapter:${param(req)}`, 20)]);
    if (!record) return notFound(res);
    res.json({ record, history: auditHistory, canException: can(admin.role, "settings.manage") });
  });

  r.post("/chapters", auth("chapters.approve"), async (req, res) => reply(res, await saveChapter(db, me(res), null, body(req)), 201));
  r.patch("/chapters/:id", auth("chapters.manage"), async (req, res) => reply(res, await saveChapter(db, me(res), param(req), body(req))));
  r.delete("/chapters/:id", auth("chapters.approve"), async (req, res) => reply(res, await deleteChapter(db, me(res), param(req))));

  // ---- Projects ----------------------------------------------------------------------------
  r.get("/projects", auth("projects.manage"), async (req, res) => {
    const PAGE = 20;
    const { page, q: text, status } = listParams(q(req));
    const filter: Filter<Document> = {};
    if (text) Object.assign(filter, search(["title", "summary", "location"], text));
    if (status === "draft") filter.published = false;
    else if (status) filter.status = status;
    const col = db.collection("projects");
    const [rows, total] = await Promise.all([
      col.find(filter, { projection: { title: 1, status: 1, published: 1, updatedAt: 1 } }).sort({ createdAt: 1 }).skip((page - 1) * PAGE).limit(PAGE).toArray(),
      col.countDocuments(filter),
    ]);
    res.json({ rows, total, page, pages: pages(total, PAGE) });
  });

  r.get("/projects/:id", auth("projects.manage"), async (req, res) => {
    const _id = oid(param(req));
    if (!_id) return notFound(res);
    const [record, auditHistory] = await Promise.all([db.collection("projects").findOne({ _id }), history(db, `project:${param(req)}`, 20)]);
    if (!record) return notFound(res);
    res.json({ record, history: auditHistory });
  });

  r.post("/projects", auth("projects.manage"), async (req, res) => reply(res, await projects.createProject(db, me(res), body(req)), 201));
  r.patch("/projects/:id", auth("projects.manage"), async (req, res) => reply(res, await projects.updateProject(db, me(res), param(req), body(req))));
  r.delete("/projects/:id", auth("projects.manage"), async (req, res) => reply(res, await projects.deleteProject(db, me(res), param(req))));

  // ---- Donations ---------------------------------------------------------------------------
  r.get("/donations", auth("donations.view"), async (req, res) => {
    const PAGE = 25;
    const sp = q(req);
    const { page, q: text, status } = listParams(sp);
    const project = typeof sp.project === "string" ? sp.project : "";
    const filter: Filter<Document> = {};
    if (status) filter.status = status;
    if (project) filter.projectSlug = project;
    if (text) Object.assign(filter, search(["name", "whatsapp", "receiptNo", "reference"], text));
    const col = db.collection("donations");
    const [rows, total, totals] = await Promise.all([
      col.find(filter, { projection: { receiptNo: 1, name: 1, projectTitle: 1, amount: 1, method: 1, status: 1, createdAt: 1 } }).sort({ createdAt: -1 }).skip((page - 1) * PAGE).limit(PAGE).toArray(),
      col.countDocuments(filter),
      // Totals for the current filter, split by status.
      col.aggregate([{ $match: filter }, { $group: { _id: "$status", amount: { $sum: "$amount" }, count: { $sum: 1 } } }]).toArray(),
    ]);
    res.json({ rows, total, totals, page, pages: pages(total, PAGE) });
  });

  r.get("/donations/:id", auth("donations.view"), async (req, res) => {
    const _id = oid(param(req));
    if (!_id) return notFound(res);
    const [record, auditHistory] = await Promise.all([db.collection("donations").findOne({ _id }), history(db, `donation:${param(req)}`, 20)]);
    if (!record) return notFound(res);
    res.json({ record, history: auditHistory, canVerify: can(me(res).role, "donations.verify") });
  });

  r.patch("/donations/:id", auth("donations.verify"), async (req, res) => {
    const result = await updateDonation(db, me(res), param(req), body(req));
    reply(res, "error" in result ? result : { ok: result.ok });
  });
  r.delete("/donations/:id", auth("donations.verify"), async (req, res) => reply(res, await deleteDonation(db, me(res), param(req))));

  // ---- Admin users -------------------------------------------------------------------------
  r.get("/users", auth("admins.manage"), async (_req, res) => {
    const [admins, chapters] = await Promise.all([
      db.collection("admins").find({}, { projection: adminSecretsProjection }).sort({ createdAt: 1 }).limit(200).toArray(),
      db.collection("chapters").find({}, { projection: { name: 1 } }).sort({ name: 1 }).limit(500).toArray(),
    ]);
    res.json({ admins, chapters: chapters.map((c) => ({ id: String(c._id), name: c.name })) });
  });

  r.post("/users", auth("admins.manage"), async (req, res) => reply(res, await users.createAdmin(db, me(res), body(req)), 201));
  r.patch("/users/:id", auth("admins.manage"), async (req, res) => {
    await users.updateAdmin(db, me(res), { ...body(req), id: param(req) });
    res.json({ ok: "Saved." });
  });
  r.delete("/users/:id", auth("admins.manage"), async (req, res) => reply(res, await users.deleteAdmin(db, me(res), param(req))));

  // ---- Audit log (read-only) ---------------------------------------------------------------
  r.get("/audit", auth("audit.view"), async (req, res) => {
    const PAGE = 50;
    const sp = q(req);
    const page = Math.max(1, Number(sp.page) || 1);
    const text = typeof sp.q === "string" ? sp.q.trim().slice(0, 100) : "";
    const filter = text ? search(["actorEmail", "action"], text) : {};
    const col = db.collection("auditLogs");
    const [rows, total] = await Promise.all([col.find(filter).sort({ at: -1 }).skip((page - 1) * PAGE).limit(PAGE).toArray(), col.countDocuments(filter)]);
    res.json({ rows, total, page, pages: pages(total, PAGE) });
  });

  // ---- Tasks (same scope and rules as /admin/tasks) ----------------------------------------
  r.get("/tasks", auth("tasks.use"), async (req, res) => {
    const PAGE = 25;
    const query = q(req);
    const { page, q: text, status } = listParams(query);
    const one = (v: unknown) => (typeof v === "string" ? v.slice(0, 40) : "");
    const f = { q: text, status, priority: one(query.priority), assignee: one(query.assignee), sort: one(query.sort) };
    const filter = tasks.taskFilter(me(res), f);
    const col = db.collection("tasks");
    const [rows, total, summary] = await Promise.all([
      col.find(filter, { projection: { comments: 0 } }).sort(tasks.taskSort(f.sort)).skip((page - 1) * PAGE).limit(PAGE).toArray(),
      col.countDocuments(filter),
      tasks.taskSummary(db, me(res)),
    ]);
    res.json({ rows, total, page, pages: pages(total, PAGE), summary });
  });
  r.get("/tasks/:id", auth("tasks.use"), async (req, res) => {
    const t = await tasks.findTask(db, me(res), param(req));
    if (!t) return notFound(res);
    res.json({ task: t, canEdit: tasks.canEditAll(me(res), t), moves: tasks.allowedMoves(me(res), t), history: await history(db, `task:${t._id}`, 30) });
  });
  r.post("/tasks", auth("tasks.use"), async (req, res) => reply(res, await tasks.createTask(db, me(res), body(req)), 201));
  r.patch("/tasks/:id", auth("tasks.use"), async (req, res) => reply(res, await tasks.updateTask(db, me(res), param(req), body(req))));
  r.post("/tasks/:id/status", auth("tasks.use"), async (req, res) => reply(res, await tasks.setTaskStatus(db, me(res), param(req), body(req))));
  r.post("/tasks/:id/comments", auth("tasks.use"), async (req, res) => reply(res, await tasks.commentTask(db, me(res), param(req), body(req)), 201));
  r.delete("/tasks/:id", auth("tasks.use"), async (req, res) => reply(res, await tasks.deleteTask(db, me(res), param(req))));

  return r;
}
