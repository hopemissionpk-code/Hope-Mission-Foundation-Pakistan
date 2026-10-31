import { after, before, beforeEach, describe, test } from "node:test";
import assert from "node:assert/strict";
import { ObjectId, type Db } from "mongodb";
import { can, roles, type Role } from "../src/lib/auth/roles.ts";
import type { Admin } from "../src/lib/auth/scope.ts";
import { failed } from "../src/lib/admin/core.ts";
import * as tasks from "../src/lib/admin/tasks.ts";
import { applyModels } from "../src/lib/models.ts";
import { taskSchema } from "../src/lib/schemas/admin.ts";
import { testDb } from "./test-db.ts";
import sharp from "sharp";

// A real (tiny) JPEG; uploads are decoded and re-encoded, so fake JPEG headers no longer pass.
const realJpeg = (n: number) => sharp({ create: { width: 8, height: 8, channels: 3, background: { r: n * 20, g: 80, b: 60 } } }).jpeg().toBuffer();

let t: Awaited<ReturnType<typeof testDb>>;
let n = 0;
let db: Db;
before(async () => (t = await testDb("unused")));
after(() => t?.stop());

const chA = new ObjectId();
const chB = new ObjectId();
let people: Record<"central" | "finance" | "content" | "chapA" | "chapA2" | "chapB" | "chapless", Admin>;

async function addAdmin(role: Role, extra: Partial<Admin> = {}): Promise<Admin> {
  const doc = { email: `${role}${++n}@x.pk`, name: `${role} ${n}`, role, active: true, passwordHash: "x", createdAt: new Date(), ...extra };
  const { insertedId } = await db.collection("admins").insertOne(doc);
  return { _id: insertedId, ...doc } as Admin;
}

beforeEach(async () => {
  db = t.client.db(`tasks_${++n}`);
  await applyModels(db);
  people = {
    central: await addAdmin("admin"),
    finance: await addAdmin("finance_officer"),
    content: await addAdmin("content_manager"),
    chapA: await addAdmin("chapter_manager", { chapterId: chA }),
    chapA2: await addAdmin("chapter_manager", { chapterId: chA }),
    chapB: await addAdmin("chapter_manager", { chapterId: chB }),
    chapless: await addAdmin("chapter_manager"),
  };
});

async function create(me: Admin, v: Record<string, string> = {}) {
  const r = await tasks.createTask(db, me, { title: "Pack ration bags", ...v });
  assert.ok(!failed(r), JSON.stringify(r));
  return (r as { id: string }).id;
}
const get = (id: string) => db.collection<tasks.Task>("tasks").findOne({ _id: new ObjectId(id) });

describe("task permissions", () => {
  test("every role can use tasks; only central admins manage all", () => {
    for (const r of roles) {
      assert.ok(can(r, "tasks.use"), r);
      assert.equal(can(r, "tasks.manage"), r === "super_admin" || r === "admin", r);
    }
  });
});

describe("task validation", () => {
  const ok = { title: "Visit school", description: "", status: "todo", priority: "high", assigneeId: "", dueDate: "2026-11-01", category: "" };
  test("accepts a valid task", () => assert.ok(taskSchema.safeParse(ok).success));
  test("rejects bad values", () => {
    for (const bad of [{ title: "ab" }, { status: "archived" }, { priority: "critical" }, { assigneeId: "nope" }, { dueDate: "01/11/2026" }, { title: "x".repeat(141) }, { goal: "-5" }, { raised: "12.5" }, { public: "yes" }]) {
      assert.ok(!taskSchema.safeParse({ ...ok, ...bad }).success, JSON.stringify(bad));
    }
  });
  test("create rejects invalid input and writes nothing", async () => {
    assert.ok(failed(await tasks.createTask(db, people.central, { title: "x" })));
    assert.equal(await db.collection("tasks").countDocuments(), 0);
  });
});

describe("task CRUD", () => {
  test("fundraising targets: only public tasks are listed, without internal fields", async () => {
    await create(people.central, { title: "Food packs", goal: "50000", raised: "1200", public: "on" });
    await create(people.central, { title: "Hidden target", goal: "9000", public: "" });
    const rows = await tasks.publicTargets(db);
    assert.equal(rows.length, 1);
    assert.deepEqual({ ...rows[0], slug: "" }, { slug: "", title: "Food packs", text: "", photo: undefined, goal: 50000, raised: 1200 });
    await db.collection("tasks").deleteMany({});
  });
  test("fundraising fields: goal and raised stored as numbers, public only when ticked, raised change audited", async () => {
    const id = await create(people.central, { title: "Food packs", goal: "50000", raised: "0", public: "on" });
    const off = await create(people.central, { title: "Internal job" });
    assert.deepEqual([(await get(id))!.goal, (await get(id))!.raised, (await get(id))!.public], [50000, 0, true]);
    assert.equal((await get(off))!.public, false);
    assert.equal((await get(off))!.goal, undefined);
    const r = await tasks.updateTask(db, people.central, id, { title: "Food packs", status: "in_progress", priority: "high", goal: "50000", raised: "7500", public: "on" });
    assert.ok(!failed(r));
    assert.equal((await get(id))!.raised, 7500);
    const log = await db.collection("auditLogs").findOne({ action: "task.update", target: `task:${id}` });
    assert.equal(log?.meta?.raised, 7500);
    await db.collection("tasks").deleteMany({});
  });
  test("public targets: no goal shows as 0, sorted oldest first", async () => {
    await create(people.central, { title: "First", public: "on" });
    await create(people.central, { title: "Second", goal: "100", public: "on" });
    const rows = await tasks.publicTargets(db);
    assert.deepEqual(rows.map((r) => [r.title, r.goal, r.raised]), [["First", 0, 0], ["Second", 100, 0]]);
    await db.collection("tasks").deleteMany({});
  });
  test("deleting a task deletes its uploaded photo", async () => {
    const id = await create(people.central, { title: "Photo task", photoData: `data:image/jpeg;base64,${(await realJpeg(9)).toString("base64")}` });
    assert.equal(await db.collection("images").countDocuments(), 1);
    assert.ok(!failed(await tasks.deleteTask(db, people.central, id)));
    assert.equal(await db.collection("images").countDocuments(), 0);
  });
  test("a stale save is refused and stores no photo", async () => {
    const id = await create(people.central, { title: "Stale photo" });
    const r = await tasks.updateTask(db, people.central, id, { title: "Stale photo", status: "todo", priority: "medium", version: "2000-01-01T00:00:00.000Z", photoData: `data:image/jpeg;base64,${(await realJpeg(7)).toString("base64")}` });
    assert.ok(failed(r));
    assert.equal(await db.collection("images").countDocuments(), 0);
    await db.collection("tasks").deleteMany({});
  });
  test("card photo: stored on create, replaced and removed with the old image deleted, non-JPEG rejected", async () => {
    const jpeg = async (n: number) => `data:image/jpeg;base64,${(await realJpeg(n)).toString("base64")}`;
    assert.ok(failed(await tasks.createTask(db, people.central, { title: "Bad photo", photoData: `data:image/jpeg;base64,${Buffer.from("<svg>").toString("base64")}` })));
    const id = await create(people.central, { title: "With photo", photoData: await jpeg(1) });
    const first = (await get(id))!.photo as string;
    assert.match(first, /^\/api\/images\/[0-9a-f]{24}$/);
    const edit = async (v: Record<string, string>) => tasks.updateTask(db, people.central, id, { title: "With photo", status: "todo", priority: "medium", ...v });
    await edit({ photoData: await jpeg(2) });
    const second = (await get(id))!.photo as string;
    assert.notEqual(second, first);
    assert.equal(await db.collection("images").countDocuments(), 1);
    await edit({});
    assert.equal((await get(id))!.photo, second, "saving without a new photo keeps it");
    await edit({ removePhoto: "on" });
    assert.equal((await get(id))!.photo, undefined);
    assert.equal(await db.collection("images").countDocuments(), 0);
    await db.collection("tasks").deleteMany({});
  });

  test("create stores only whitelisted fields, sets creator and audits", async () => {
    const id = await create(people.finance, { priority: "urgent", dueDate: "2026-11-01", creatorId: String(people.central._id), chapterId: String(chB), comments: "x" } as never);
    const doc = (await get(id))!;
    assert.ok(doc.creatorId.equals(people.finance._id));
    assert.equal(doc.chapterId, undefined);
    assert.equal(doc.comments, undefined);
    assert.equal(doc.priority, "urgent");
    assert.equal(doc.dueAt?.toISOString(), "2026-11-01T18:59:59.000Z");
    assert.equal(await db.collection("auditLogs").countDocuments({ action: "task.create", target: `task:${id}` }), 1);
  });

  test("chapter admin tasks belong to their chapter; chapterless chapter admins can't create", async () => {
    const id = await create(people.chapA);
    assert.ok((await get(id))!.chapterId!.equals(chA));
    assert.equal((await tasks.createTask(db, people.chapless, { title: "Anything" }) as { code: number }).code, 403);
  });

  test("creator edits, clears fields and deletes", async () => {
    const id = await create(people.content, { description: "Old", dueDate: "2026-11-01" });
    const r = await tasks.updateTask(db, people.content, id, { title: "Renamed", status: "in_review", priority: "low", description: "", dueDate: "" });
    assert.ok(!failed(r));
    const doc = (await get(id))!;
    assert.equal(doc.title, "Renamed");
    assert.equal(doc.description, undefined);
    assert.equal(doc.dueAt, undefined);
    assert.ok(!failed(await tasks.deleteTask(db, people.content, id)));
    assert.equal(await get(id), null);
    assert.equal(await db.collection("auditLogs").countDocuments({ action: "task.delete" }), 1);
  });

  test("comments are appended by anyone who can see the task", async () => {
    const id = await create(people.finance, { assigneeId: String(people.content._id) });
    assert.ok(!failed(await tasks.commentTask(db, people.content, id, { text: "On it" })));
    assert.ok(failed(await tasks.commentTask(db, people.content, id, { text: "  " })));
    assert.equal((await tasks.commentTask(db, people.chapB, id, { text: "Hi" }) as { code: number }).code, 404);
    assert.deepEqual((await get(id))!.comments!.map((c) => c.text), ["On it"]);
  });
});

describe("task visibility and authorization", () => {
  test("others' tasks are invisible and unchangeable (404)", async () => {
    const id = await create(people.finance);
    for (const who of [people.content, people.chapA, people.chapB]) {
      assert.equal(await tasks.findTask(db, who, id), null);
      assert.equal((await tasks.updateTask(db, who, id, { title: "Hack", status: "done", priority: "low" }) as { code: number }).code, 404);
      assert.equal((await tasks.setTaskStatus(db, who, id, { status: "done" }) as { code: number }).code, 404);
      assert.equal((await tasks.deleteTask(db, who, id) as { code: number }).code, 404);
    }
    assert.ok(await tasks.findTask(db, people.central, id));
    assert.equal((await get(id))!.title, "Pack ration bags");
  });

  test("chapter admins see their chapter's tasks only", async () => {
    const a = await create(people.chapA);
    const b = await create(people.chapB);
    assert.ok(await tasks.findTask(db, people.chapA2, a));
    assert.equal(await tasks.findTask(db, people.chapA2, b), null);
    assert.equal(await tasks.findTask(db, people.chapless, a), null);
    // Seeing a chapter task doesn't let a non-creator edit it.
    assert.equal((await tasks.updateTask(db, people.chapA2, a, { title: "Mine now", status: "todo", priority: "low" }) as { code: number }).code, 403);
  });

  test("chapter admins can only assign within their chapter", async () => {
    assert.equal((await tasks.createTask(db, people.chapA, { title: "Cross", assigneeId: String(people.chapB._id) }) as { code: number }).code, 403);
    assert.equal((await tasks.createTask(db, people.chapA, { title: "Report upward", assigneeId: String(people.central._id) }) as { code: number }).code, 403);
    await create(people.chapA, { assigneeId: String(people.chapA2._id) });
  });

  test("can't assign to inactive or unknown admins", async () => {
    await db.collection("admins").updateOne({ _id: people.content._id }, { $set: { active: false } });
    assert.equal((await tasks.createTask(db, people.central, { title: "Gone", assigneeId: String(people.content._id) }) as { code: number }).code, 403);
    assert.equal((await tasks.createTask(db, people.central, { title: "Ghost", assigneeId: String(new ObjectId()) }) as { code: number }).code, 403);
  });

  test("assignee can't edit fields, reassign or delete", async () => {
    const id = await create(people.central, { assigneeId: String(people.finance._id) });
    assert.equal((await tasks.updateTask(db, people.finance, id, { title: "Mine", status: "todo", priority: "low", assigneeId: String(people.finance._id) }) as { code: number }).code, 403);
    assert.equal((await tasks.deleteTask(db, people.finance, id) as { code: number }).code, 403);
  });
});

describe("task status transitions", () => {
  test("assignee moves between open statuses but never to or from Done", async () => {
    const id = await create(people.central, { assigneeId: String(people.finance._id) });
    for (const s of ["in_progress", "in_review", "todo"]) assert.ok(!failed(await tasks.setTaskStatus(db, people.finance, id, { status: s })), s);
    assert.equal((await tasks.setTaskStatus(db, people.finance, id, { status: "done" }) as { code: number }).code, 403);
    assert.ok(!failed(await tasks.setTaskStatus(db, people.central, id, { status: "done" })));
    assert.equal((await tasks.setTaskStatus(db, people.finance, id, { status: "in_progress" }) as { code: number }).code, 403);
    assert.equal((await get(id))!.status, "done");
    const log = await db.collection("auditLogs").find({ action: "task.status" }).toArray();
    assert.deepEqual(log.map((l) => l.meta.to), ["in_progress", "in_review", "todo", "done"]);
  });

  test("creator can mark done and reopen; bad status rejected", async () => {
    const id = await create(people.content);
    assert.ok(!failed(await tasks.setTaskStatus(db, people.content, id, { status: "done" })));
    assert.ok(!failed(await tasks.setTaskStatus(db, people.content, id, { status: "todo" })));
    assert.ok(failed(await tasks.setTaskStatus(db, people.content, id, { status: "archived" })));
  });
});

describe("task conflicts and board moves", () => {
  test("a save from a stale form is refused (409) and changes nothing", async () => {
    const id = await create(people.content);
    const opened = (await get(id))!.updatedAt.toISOString();
    assert.ok(!failed(await tasks.updateTask(db, people.content, id, { title: "First save", status: "todo", priority: "low", version: opened })));
    const r = await tasks.updateTask(db, people.content, id, { title: "Second save", status: "todo", priority: "low", version: opened });
    assert.equal((r as { code: number }).code, 409);
    assert.equal((await get(id))!.title, "First save");
  });

  test("allowedMoves follows the status rules", async () => {
    const id = await create(people.central, { assigneeId: String(people.finance._id) });
    const task = (await get(id))!;
    assert.deepEqual(tasks.allowedMoves(people.finance, task), ["in_progress", "in_review"]);
    assert.deepEqual(tasks.allowedMoves(people.central, task), ["in_progress", "in_review", "done"]);
    assert.deepEqual(tasks.allowedMoves(people.finance, { ...task, status: "done" }), []);
    assert.deepEqual(tasks.allowedMoves(people.content, task), []);
  });
});

describe("task filters and summary", () => {
  test("filters by text, status, priority and assignee within scope", async () => {
    await create(people.central, { title: "Iftar logistics", priority: "high", assigneeId: String(people.finance._id) });
    await create(people.central, { title: "Budget review", status: "in_review" });
    await create(people.finance, { title: "Receipts (audit)", category: "Finance" });
    const find = async (me: Admin, f: Partial<tasks.TaskQuery>) =>
      (await db.collection("tasks").find(tasks.taskFilter(me, { q: "", status: "", priority: "", assignee: "", sort: "", ...f })).toArray()).map((x) => x.title).sort();

    assert.deepEqual(await find(people.central, { q: "IFTAR" }), ["Iftar logistics"]);
    assert.deepEqual(await find(people.central, { q: "(audit" }), ["Receipts (audit)"]); // regex characters are escaped
    assert.deepEqual(await find(people.central, { status: "in_review" }), ["Budget review"]);
    assert.deepEqual(await find(people.central, { priority: "high" }), ["Iftar logistics"]);
    assert.deepEqual(await find(people.central, { assignee: "none" }), ["Budget review", "Receipts (audit)"]);
    assert.deepEqual(await find(people.finance, {}), ["Iftar logistics", "Receipts (audit)"]);
    assert.deepEqual(await find(people.finance, { assignee: "me" }), ["Iftar logistics"]);
    // Unknown values are ignored rather than passed to MongoDB.
    assert.deepEqual(await find(people.finance, { status: "{$ne:1}", priority: "x", assignee: "junk" }), ["Iftar logistics", "Receipts (audit)"]);
    assert.deepEqual(tasks.taskSort("nope"), tasks.taskSorts.updated);
  });

  test("summary counts by status, overdue and due soon, within scope", async () => {
    const now = new Date("2026-11-10T12:00:00+05:00");
    await create(people.finance, { dueDate: "2026-11-01" }); // overdue
    await create(people.finance, { dueDate: "2026-11-12", status: "in_progress" }); // due soon
    await create(people.finance, { dueDate: "2026-11-01", status: "done" }); // done: not overdue
    await create(people.central, { title: "Not mine" });
    const s = await tasks.taskSummary(db, people.finance, now);
    assert.equal(s.total, 3);
    assert.deepEqual(s.counts, { todo: 1, in_progress: 1, in_review: 0, done: 1 });
    assert.equal(s.overdue, 1);
    assert.equal(s.dueSoon, 1);
    assert.equal((await tasks.taskSummary(db, people.central, now)).total, 4);
  });
});
