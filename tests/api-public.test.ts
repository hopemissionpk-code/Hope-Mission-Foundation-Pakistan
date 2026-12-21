import { after, before, describe, test } from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import type { Db } from "mongodb";
import { createApp } from "../src/backend/app.ts";
import { applyModels } from "../src/lib/models.ts";
import { donationCauses } from "../src/lib/content.ts";
import * as submissions from "../src/lib/submissions.ts";
import { testDb } from "./test-db.ts";

const ORIGIN = "http://localhost:3000";
const SECRET = "test-proxy-secret-0123456789abcdef";
let t: Awaited<ReturnType<typeof testDb>>;
let n = 0;

before(async () => (t = await testDb("unused")));
after(() => t?.stop());

// A fresh database with the production validators, so every stored document is checked against the real models.
async function freshDb(): Promise<Db> {
  const db = t.client.db(`public_${++n}`);
  await applyModels(db);
  return db;
}
const post = (db: Db, path: string, body: object, ip = "203.0.113.1") =>
  request(createApp({ db, allowedOrigins: [ORIGIN], proxySecret: SECRET })).post(`/api/v1${path}`).set("Origin", ORIGIN).set("x-hm-proxy-secret", SECRET).set("x-hm-client-ip", ip).send(body);

const contact = { name: "Muhammad Ali", email: "ali@gmail.com", phone: "0300-1234567", topic: "Donation", message: "I would like to know more about your work." };
const volunteer = {
  kind: "volunteer", name: "Ayesha Khan", email: "ayesha@x.pk", phone: "03001234567", city: "Lahore", province: "Punjab", dateOfBirth: "1995-05-01",
  profession: "Teacher", education: "MA", skills: "Teaching, writing", department: "Finance Team", chapterPreference: "Lahore", availability: "Weekends", experience: "None", consent: "on",
};
const chapterReq = { name: "Bilal Ahmed", email: "b@x.pk", phone: "+923001234567", city: "Sukkur", province: "Sindh", profession: "Engineer", teamSize: "8", plan: "Ration drives and blood donation camps every month.", consent: "on" };
const donation = { project: donationCauses[0].slug, name: "Ali Raza", whatsapp: "03001234567", amount: "5,000", method: "Easypaisa", reference: "TX123" };

const forms = [
  { path: "/contact", body: contact, collection: "messages", submit: submissions.submitContact },
  { path: "/applications", body: volunteer, collection: "applications", submit: submissions.submitApplication },
  { path: "/chapter-requests", body: chapterReq, collection: "chapterRequests", submit: submissions.submitChapterRequest },
  { path: "/donations", body: donation, collection: "donations", submit: submissions.submitDonation },
];

describe("public routes", () => {
  for (const f of forms) {
    describe(f.path, () => {
      test("valid submission is stored and returns 201", async () => {
        const db = await freshDb();
        const r = await post(db, f.path, f.body);
        assert.equal(r.status, 201, JSON.stringify(r.body));
        assert.equal(await db.collection(f.collection).countDocuments(), 1);
      });

      test("invalid fields return 400 with the website's messages and the values", async () => {
        const db = await freshDb();
        const r = await post(db, f.path, { ...f.body, name: "A1" });
        assert.equal(r.status, 400);
        assert.deepEqual(r.body.fieldErrors.name, ["Use letters only (at least 2), e.g. Muhammad Ali."]);
        assert.equal(r.body.values.name, "A1");
        assert.equal(await db.collection(f.collection).countDocuments(), 0);
      });

      test("honeypot gets a fake success and nothing is stored", async () => {
        const db = await freshDb();
        const r = await post(db, f.path, { ...f.body, website: "http://spam" });
        assert.equal(r.status, 200);
        assert.equal(await db.collection(f.collection).countDocuments(), 0);
      });

      // Donations allow more: donors often share one mobile-carrier IP.
      const limit = f.collection === "donations" ? 50 : 5;
      test(`submission ${limit + 1} from one IP within an hour is 429`, async () => {
        const db = await freshDb();
        // Distinct emails so duplicate checks don't fire first.
        for (let i = 0; i < limit; i++) assert.equal((await post(db, f.path, { ...f.body, email: `u${i}@x.pk` })).status, 201);
        const r = await post(db, f.path, { ...f.body, email: "u9@x.pk" });
        assert.equal(r.status, 429);
        assert.match(r.body.error, /Too many/);
        assert.equal((await post(db, f.path, { ...f.body, email: "u10@x.pk" }, "203.0.113.2")).status, 201, "another IP is not blocked");
      });

      test("non-string values (e.g. Mongo operators) never reach the database", async () => {
        const db = await freshDb();
        const r = await post(db, f.path, { ...f.body, name: { $ne: "" } });
        assert.equal(r.status, 400);
        assert.equal(await db.collection(f.collection).countDocuments(), 0);
      });

      test("POST from another site is blocked", async () => {
        const db = await freshDb();
        const r = await request(createApp({ db, allowedOrigins: [ORIGIN], proxySecret: SECRET })).post(`/api/v1${f.path}`).set("Origin", "https://evil.example").send(f.body);
        assert.equal(r.status, 403);
      });
    });
  }

  test("a second open application with the same email is refused", async () => {
    const db = await freshDb();
    assert.equal((await post(db, "/applications", volunteer)).status, 201);
    const r = await post(db, "/applications", { ...volunteer, email: "AYESHA@x.pk" }, "203.0.113.9");
    assert.equal(r.status, 400);
    assert.deepEqual(r.body.fieldErrors.email, ["We already have an application with this email. Our team will contact you."]);
  });

  test("a second open chapter request with the same email is refused", async () => {
    const db = await freshDb();
    assert.equal((await post(db, "/chapter-requests", chapterReq)).status, 201);
    const r = await post(db, "/chapter-requests", chapterReq, "203.0.113.9");
    assert.equal(r.status, 400);
  });
});

describe("donations and receipts", () => {
  test("receipt numbers are sequential and unique under 20 parallel donations", async () => {
    const db = await freshDb();
    const year = new Date().getFullYear();
    const rs = await Promise.all(Array.from({ length: 20 }, (_, i) => post(db, "/donations", donation, `198.51.100.${i}`)));
    assert.ok(rs.every((r) => r.status === 201));
    const nos = rs.map((r) => r.body.receiptNo).sort();
    assert.deepEqual(nos, Array.from({ length: 20 }, (_, i) => `HM-${year}-${String(i + 1).padStart(5, "0")}`));
    assert.equal(new Set(rs.map((r) => r.body.token)).size, 20);
  });

  test("donating to a managed project works while it is live, and stops when it is archived or unknown", async () => {
    const db = await freshDb();
    await db.collection("projects").insertOne({ title: "New well", slug: "new-well", summary: "A project summary.", status: "ongoing", published: true, createdAt: new Date() });
    const ok = await post(db, "/donations", { ...donation, project: "new-well" });
    assert.equal((await db.collection("donations").findOne({ token: ok.body.token }))?.projectTitle, "New well");
    await db.collection("projects").updateOne({ slug: "new-well" }, { $set: { status: "archived" } });
    for (const project of ["new-well", "no-such-project"]) {
      const r = await post(db, "/donations", { ...donation, project });
      assert.equal(r.status, 400);
      assert.deepEqual(r.body.fieldErrors.project, ["Choose a project to support."]);
    }
  });

  test("donation links the admin project with the same slug and starts pending", async () => {
    const db = await freshDb();
    const { insertedId } = await db.collection("projects").insertOne({ title: "P", slug: donation.project, summary: "A project summary.", status: "ongoing", published: true, createdAt: new Date() });
    const r = await post(db, "/donations", donation);
    const d = await db.collection("donations").findOne({ token: r.body.token });
    assert.deepEqual(d?.projectId, insertedId);
    assert.equal(d?.status, "pending");
    assert.equal(d?.amount, 5000);
  });

  test("receipt returns only the public fields", async () => {
    const db = await freshDb();
    const { body } = await post(db, "/donations", donation);
    await db.collection("donations").updateOne({ token: body.token }, { $set: { notes: [{ text: "private" }], verifiedBy: "finance@x.pk" } });
    const r = await request(createApp({ db, allowedOrigins: [ORIGIN], proxySecret: SECRET })).get(`/api/v1/donations/receipt/${body.token}`);
    assert.equal(r.status, 200);
    assert.equal(r.headers["cache-control"], "private, no-store");
    assert.deepEqual(Object.keys(r.body).sort(), ["amount", "createdAt", "method", "name", "projectTitle", "receiptNo", "reference", "status", "whatsapp"]);
  });

  test("malformed and unknown receipt tokens are 404", async () => {
    const app = createApp({ db: await freshDb(), allowedOrigins: [ORIGIN], proxySecret: SECRET });
    assert.equal((await request(app).get("/api/v1/donations/receipt/short")).status, 404);
    assert.equal((await request(app).get(`/api/v1/donations/receipt/${"a".repeat(22)}`)).status, 404);
  });
});

describe("visitor IP for the rate limit", () => {
  const raw = (db: Db, headers: Record<string, string>) => {
    let r = request(createApp({ db, allowedOrigins: [ORIGIN], proxySecret: SECRET })).post("/api/v1/contact").set("Origin", ORIGIN);
    for (const [k, v] of Object.entries(headers)) r = r.set(k, v);
    return r.send({ ...contact, email: `x${Math.random()}@x.pk` });
  };

  test("a spoofed X-Forwarded-For cannot get past the limit", async () => {
    const db = await freshDb();
    for (let i = 0; i < 5; i++) assert.equal((await raw(db, { "X-Forwarded-For": `10.0.0.${i}` })).status, 201);
    assert.equal((await raw(db, { "X-Forwarded-For": "9.9.9.9" })).status, 429);
  });

  test("x-hm-client-ip without the right secret is ignored", async () => {
    const db = await freshDb();
    for (let i = 0; i < 5; i++) assert.equal((await raw(db, { "x-hm-client-ip": `10.0.1.${i}`, "x-hm-proxy-secret": "wrong" })).status, 201);
    assert.equal((await raw(db, { "x-hm-client-ip": "10.0.1.99" })).status, 429);
  });

  test("with the secret, each signed IP has its own limit", async () => {
    const db = await freshDb();
    for (let i = 0; i < 5; i++) assert.equal((await raw(db, { "x-hm-client-ip": "203.0.113.50", "x-hm-proxy-secret": SECRET })).status, 201);
    assert.equal((await raw(db, { "x-hm-client-ip": "203.0.113.50", "x-hm-proxy-secret": SECRET })).status, 429);
    assert.equal((await raw(db, { "x-hm-client-ip": "203.0.113.51", "x-hm-proxy-secret": SECRET })).status, 201);
  });

  test("an empty configured secret never trusts the header", async () => {
    const db = await freshDb();
    const app = createApp({ db, allowedOrigins: [ORIGIN], proxySecret: "" });
    const send = (ip: string) => request(app).post("/api/v1/contact").set("Origin", ORIGIN).set("x-hm-client-ip", ip).set("x-hm-proxy-secret", "").send({ ...contact, email: `${ip}@x.pk` });
    for (let i = 0; i < 5; i++) assert.equal((await send(`10.0.2.${i}`)).status, 201);
    assert.equal((await send("10.0.2.99")).status, 429);
  });
});

// The Next server actions run submissions.formValues(FormData) -> submissions.submitX(db, values, ip).
// Express runs formValues(JSON body) -> the same submitX. These tests feed the same input through both
// paths and require identical stored documents.
describe("old action vs new route parity", () => {
  // Ids, timestamps and random tokens always differ between two runs.
  const strip = (d: Record<string, unknown> | null) => Object.fromEntries(Object.entries(d ?? {}).filter(([k]) => !["_id", "createdAt", "consentAt", "token"].includes(k)));
  const toForm = (body: Record<string, string>) => {
    const fd = new FormData();
    for (const [k, v] of Object.entries(body)) fd.append(k, v);
    fd.append("website", "");
    return fd;
  };

  for (const f of forms) {
    test(`${f.path} stores the same document either way`, async () => {
      const [viaAction, viaApi] = [await freshDb(), await freshDb()];
      const a = await f.submit(viaAction, submissions.formValues(toForm(f.body)), "203.0.113.1");
      const r = await post(viaApi, f.path, { ...f.body, website: "" });
      assert.ok(a.ok);
      assert.equal(r.status, 201);
      assert.deepEqual(strip(await viaApi.collection(f.collection).findOne()), strip(await viaAction.collection(f.collection).findOne()));
    });

    test(`${f.path} returns the same errors either way`, async () => {
      const bad = { ...f.body, name: "A1", phone: "123" };
      const a = await f.submit(await freshDb(), submissions.formValues(toForm(bad)), "203.0.113.1");
      const r = await post(await freshDb(), f.path, bad);
      assert.ok(!a.ok);
      assert.deepEqual(r.body.fieldErrors, a.fieldErrors);
      assert.equal(r.body.error, a.error);
    });
  }
});

describe("blood donation routes", () => {
  const donor = { name: "Ali Raza", address: "House 5, Street 2", town: "Model Town", city: "Lahore", cnic: "42101-1234567-1", age: "25", phone: "03001234567", bloodGroup: "O+" };
  const camp = { name: "Ali Raza", phone: "03001234567", institution: "GC Lahore", city: "Lahore", date: "2999-01-01", donors: "50", note: "Main hall, 9am" };
  const need = { patientName: "Sara Khan", bloodGroup: "B-", units: "2", hospital: "Mayo Hospital", city: "Lahore", name: "Ali Raza", phone: "03001234567", note: "Ward 3, by tonight" };

  for (const [path, body, collection] of [["/blood-donors", donor, "bloodDonors"], ["/blood-camps", camp, "bloodRequests"], ["/blood-requests", need, "bloodRequests"]] as const) {
    test(`${path}: valid is stored (passing the database model), missing field is 400 with values kept`, async () => {
      const db = await freshDb();
      assert.equal((await post(db, path, body)).status, 201);
      assert.equal(await db.collection(collection).countDocuments(), 1);
      const r = await post(db, path, { ...body, city: "" }, "203.0.113.9");
      assert.equal(r.status, 400);
      assert.ok(r.body.fieldErrors.city);
      assert.equal(r.body.values.name, body.name);
    });
  }

  test("a CNIC can register only once", async () => {
    const db = await freshDb();
    assert.equal((await post(db, "/blood-donors", donor)).status, 201);
    const r = await post(db, "/blood-donors", { ...donor, cnic: "4210112345671" });
    assert.equal(r.status, 400);
    assert.deepEqual(r.body.fieldErrors.cnic, ["This CNIC is already registered as a donor."]);
  });
});

