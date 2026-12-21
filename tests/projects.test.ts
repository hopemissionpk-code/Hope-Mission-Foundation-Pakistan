import { after, before, beforeEach, test } from "node:test";
import assert from "node:assert/strict";
import { ObjectId, type Db } from "mongodb";
import sharp from "sharp";
import type { Admin } from "../src/lib/auth/scope.ts";
import * as projects from "../src/lib/admin/projects.ts";
import { defaultProjects } from "../src/lib/content.ts";
import { applyModels } from "../src/lib/models.ts";
import { testDb } from "./test-db.ts";

let t: Awaited<ReturnType<typeof testDb>>;
let db: Db;
let n = 0;
before(async () => (t = await testDb("unused")));
after(() => t?.stop());
beforeEach(async () => {
  db = t.client.db(`projects_${++n}`);
  await applyModels(db);
  await db.collection("projects").createIndex({ slug: 1 }, { unique: true });
});

const me = { _id: new ObjectId(), email: "pm@x.pk", name: "PM", role: "project_manager", active: true } as Admin;
const form = { title: "New well", summary: "A new water well.", description: "First.\r\n\r\nSecond.", status: "ongoing", published: "on" };
const create = async (v: Record<string, string>) => {
  const r = await projects.createProject(db, me, v);
  assert.ok("id" in r, JSON.stringify(r));
  return r.id;
};
const jpeg = async (r: number) => `data:image/jpeg;base64,${(await sharp({ create: { width: 8, height: 8, channels: 3, background: { r, g: 80, b: 60 } } }).jpeg().toBuffer()).toString("base64")}`;
const slugs = async () => (await projects.publicProjects(db)).map((p) => p.slug);

test("seed copies the original projects once, in order; edits and deletions survive a restart", async () => {
  await projects.seedProjects(db);
  const pub = await projects.publicProjects(db);
  assert.deepEqual(pub.map(({ slug, title, text, photo, goal, raised, details }) => ({ slug, title, text, goal, raised, photo, details })), defaultProjects);
  const [first, second] = await db.collection("projects").find().sort({ createdAt: 1 }).toArray();
  await projects.deleteProject(db, me, String(first._id));
  await projects.updateProject(db, me, String(second._id), { ...form, title: "Renamed" });
  await projects.seedProjects(db);
  const after = await projects.publicProjects(db);
  assert.equal(after.length, defaultProjects.length - 1);
  assert.deepEqual([after[0].slug, after[0].title], [second.slug, "Renamed"]);
});

test("create: slug from the title, never a clash with another project or a general cause; drafts and archived stay hidden", async () => {
  await create(form);
  await create(form);
  await create({ ...form, title: "General" });
  const { published: _, ...draft } = form;
  await create({ ...draft, title: "Hidden draft" });
  await create({ ...form, title: "Old one", status: "archived" });
  assert.deepEqual(await slugs(), ["new-well", "new-well-2", "general-2"]);
  assert.deepEqual((await projects.publicProjects(db))[0].details, ["First.", "Second."]);
  assert.ok("error" in (await projects.createProject(db, me, { ...form, title: "ab" })));
});

test("photo: replacing or removing it, or deleting the project, deletes the old upload", async () => {
  const id = await create({ ...form, photoData: await jpeg(20) });
  const photo = async () => (await db.collection("projects").findOne({ _id: new ObjectId(id) }))?.photo;
  const images = () => db.collection("images").countDocuments();
  const one = await photo();
  assert.match(one, /^\/api\/images\/[0-9a-f]{24}$/);
  await projects.updateProject(db, me, id, form);
  assert.equal(await photo(), one, "a save without a new photo keeps it");
  await projects.updateProject(db, me, id, { ...form, photoData: await jpeg(200) });
  assert.notEqual(await photo(), one);
  assert.equal(await images(), 1);
  await projects.updateProject(db, me, id, { ...form, removePhoto: "on" });
  assert.equal(await photo(), undefined);
  assert.equal(await images(), 0);
  await projects.updateProject(db, me, id, { ...form, photoData: await jpeg(90) });
  assert.ok("ok" in (await projects.deleteProject(db, me, id)));
  assert.equal(await images(), 0);
  assert.ok("error" in (await projects.deleteProject(db, me, id)));
  assert.equal((await db.collection("auditLogs").find({ action: "project.delete" }).toArray())[0].meta.title, "New well");
});
