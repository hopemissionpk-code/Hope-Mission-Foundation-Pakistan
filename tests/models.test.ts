import { after, before, describe, test } from "node:test";
import assert from "node:assert/strict";
import { MongoClient, ObjectId, type Db } from "mongodb";
import { applyModels, changes, compact } from "../src/lib/models.ts";

// Runs against a throwaway database that is dropped afterwards; real data is never touched.
const uri = process.env.DATABASE_URL;
const now = new Date();

const valid: Record<string, Record<string, unknown>> = {
  applications: { kind: "member", name: "Ali", email: "a@x.pk", phone: "03001234567", city: "Lahore", province: "Punjab", department: "Finance Team", status: "pending", active: false, consentAt: now, createdAt: now },
  chapterRequests: { name: "Ali", email: "a@x.pk", phone: "03001234567", city: "Sukkur", province: "Sindh", teamSize: 8, plan: "Ration drive and blood camp.", status: "pending", consentAt: now, createdAt: now },
  messages: { name: "Ali", email: "a@x.pk", topic: "Donation", message: "Hello there, a question.", status: "new", read: false, createdAt: now },
  donations: { receiptNo: "HM-2026-00001", token: "t1", projectSlug: "water-taps", projectTitle: "Water taps", name: "Ali", whatsapp: "03001234567", amount: 5000, method: "Easypaisa", status: "pending", createdAt: now },
  pageViews: { at: now, sessionId: "s1", path: "/", device: "Mobile" },
  chapters: { name: "Hope Mission Lahore", city: "Lahore", province: "Punjab", status: "active", leadership: [], published: false, updatedAt: now },
  projects: { title: "Clean water", slug: "clean-water", summary: "Water taps in Thar.", status: "ongoing", published: true, createdAt: now },
  admins: { email: "a@x.pk", name: "Ali", role: "admin", active: true, passwordHash: "x", createdAt: now },
  auditLogs: { at: now, actorId: new ObjectId(), actorEmail: "a@x.pk", action: "project.create" },
};

// One field per model whose value must be from a fixed list.
const enumField: Record<string, string> = {
  applications: "status", chapterRequests: "status", messages: "status", donations: "status", chapters: "status", projects: "status", admins: "role",
};

describe("database models", { skip: !uri && "DATABASE_URL not set" }, () => {
  let client: MongoClient;
  let d: Db;
  const rejected = (name: string, doc: Record<string, unknown>) =>
    assert.rejects(d.collection(name).insertOne(doc), (e: { code?: number }) => e.code === 121, `${name} should reject ${JSON.stringify(doc)}`);

  before(async () => {
    client = await MongoClient.connect(uri!);
    d = client.db(`hope_mission_model_test_${process.pid}`);
    await applyModels(d);
  });
  after(async () => {
    await d?.dropDatabase();
    await client?.close();
  });

  for (const [name, doc] of Object.entries(valid)) {
    describe(name, () => {
      test("accepts a complete record", async () => {
        await d.collection(name).insertOne({ ...doc });
      });

      test("rejects a record missing any required field", async () => {
        for (const field of Object.keys(doc)) {
          const { [field]: _, ...missing } = doc;
          await rejected(name, missing);
        }
      });

      test("rejects wrong types", async () => {
        for (const field of Object.keys(doc)) await rejected(name, { ...doc, [field]: { wrong: true } });
      });

      if (enumField[name]) {
        test(`rejects an unknown ${enumField[name]}`, async () => {
          await rejected(name, { ...doc, [enumField[name]]: "not-a-real-value" });
        });
      }

      test("allows extra optional fields", async () => {
        await d.collection(name).insertOne({ ...doc, note: "optional extra" });
      });

      test("rejects null or empty values in any field", async () => {
        for (const field of Object.keys(doc)) {
          await rejected(name, { ...doc, [field]: null });
          if (typeof doc[field] === "string") await rejected(name, { ...doc, [field]: "" });
        }
        await rejected(name, { ...doc, note: null });
        await rejected(name, { ...doc, note: "" });
      });
    });
  }

  test("donation amount must be at least 1", async () => {
    await rejected("donations", { ...valid.donations, amount: 0 });
  });

  test("chapter request team size must be at least 1", async () => {
    await rejected("chapterRequests", { ...valid.chapterRequests, teamSize: 0 });
  });

  test("updates are checked too", async () => {
    const { insertedId } = await d.collection("applications").insertOne({ ...valid.applications });
    await assert.rejects(d.collection("applications").updateOne({ _id: insertedId }, { $set: { status: "deleted" } }), (e: { code?: number }) => e.code === 121);
  });

  test("clearing a field with changes() removes it instead of storing null", async () => {
    const { insertedId } = await d.collection("chapters").insertOne({ ...valid.chapters, address: "Main road" });
    await d.collection("chapters").updateOne({ _id: insertedId }, changes({ address: "", phone: undefined, email: null, name: "Renamed" }));
    const after = await d.collection("chapters").findOne({ _id: insertedId });
    assert.equal(after?.name, "Renamed");
    assert.ok(!("address" in after!) && !("phone" in after!) && !("email" in after!));
  });

  test("applying models twice is safe (app restarts)", async () => {
    await applyModels(d);
  });
});

test("compact drops null, undefined and empty strings but keeps false, 0 and []", () => {
  assert.deepEqual(compact({ a: "x", b: "", c: null, d: undefined, e: false, f: 0, g: [] }), { a: "x", e: false, f: 0, g: [] });
});

test("changes sets filled fields and unsets cleared ones", () => {
  assert.deepEqual(changes({ a: "x", b: "", c: null }), { $set: { a: "x" }, $unset: { b: "", c: "" } });
  assert.deepEqual(changes({ a: "x" }), { $set: { a: "x" } });
});
