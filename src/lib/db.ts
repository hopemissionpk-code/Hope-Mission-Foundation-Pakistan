import "server-only";
import { MongoClient, type Db } from "mongodb";
import { seedProjects } from "@/lib/admin/projects";
import { applyModels } from "@/lib/models";

const uri = process.env.DATABASE_URL;
if (!uri) throw new Error("DATABASE_URL is not set");

// One client per server instance; reused across hot reloads in dev.
// minPoolSize keeps connections warm: each new Atlas connection costs several round trips (TLS + auth).
const g = globalThis as unknown as { mongo?: Promise<MongoClient>; indexed?: Promise<void> };
const clientPromise = (g.mongo ??= new MongoClient(uri, { ignoreUndefined: true, minPoolSize: 5 }).connect());

export async function db(): Promise<Db> {
  const d = (await clientPromise).db("hope_mission");
  // On globalThis too, so dev reloads don't redo index setup; a failure is cleared so the next request retries.
  await (g.indexed ??= ensureIndexes(d).catch((e) => {
    g.indexed = undefined;
    throw e;
  }));
  return d;
}

async function ensureIndexes(d: Db) {
  await applyModels(d);
  await Promise.all([
    d.collection("admins").createIndex({ email: 1 }, { unique: true }),
    d.collection("sessions").createIndex({ tokenHash: 1 }, { unique: true }),
    d.collection("sessions").createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
    d.collection("loginAttempts").createIndex({ at: 1 }, { expireAfterSeconds: 15 * 60 }),
    d.collection("loginAttempts").createIndex({ email: 1 }),
    d.collection("auditLogs").createIndex({ at: -1 }),
    d.collection("auditLogs").createIndex({ target: 1, at: -1 }),
    d.collection("projects").createIndex({ slug: 1 }, { unique: true }),
    d.collection("projects").createIndex({ published: 1, status: 1, updatedAt: -1 }),
    // One active chapter per city: cityLock is set only on active chapters without an approved exception.
    d.collection("chapters").createIndex({ cityLock: 1 }, { unique: true, sparse: true }),
    d.collection("chapters").createIndex({ city: 1 }),
    d.collection("applications").createIndex({ kind: 1, status: 1, createdAt: -1 }),
    d.collection("applications").createIndex({ kind: 1, email: 1 }),
    d.collection("applications").createIndex({ chapterId: 1 }),
    d.collection("applications").createIndex({ memberId: 1 }, { unique: true, sparse: true }),
    d.collection("messages").createIndex({ status: 1, createdAt: -1 }),
    d.collection("publicSubmissions").createIndex({ at: 1 }, { expireAfterSeconds: 60 * 60 }),
    d.collection("publicSubmissions").createIndex({ key: 1 }),
    d.collection("chapterRequests").createIndex({ status: 1, createdAt: -1 }),
    d.collection("bloodDonors").createIndex({ cnic: 1 }, { unique: true }),
    d.collection("bloodDonors").createIndex({ bloodGroup: 1, createdAt: -1 }),
    d.collection("bloodRequests").createIndex({ type: 1, createdAt: -1 }),
    // Receipts are opened by an unguessable token; receipt numbers are shown to people.
    d.collection("donations").createIndex({ token: 1 }, { unique: true }),
    d.collection("donations").createIndex({ receiptNo: 1 }, { unique: true }),
    d.collection("donations").createIndex({ status: 1, createdAt: -1 }),
    d.collection("donations").createIndex({ projectId: 1 }),
    // Analytics read donations and messages by date across every status.
    d.collection("donations").createIndex({ createdAt: -1 }),
    d.collection("messages").createIndex({ createdAt: -1 }),
    d.collection("tasks").createIndex({ status: 1, updatedAt: -1 }),
    d.collection("tasks").createIndex({ assigneeId: 1, status: 1 }),
    d.collection("tasks").createIndex({ creatorId: 1 }),
    d.collection("tasks").createIndex({ chapterId: 1 }),
    d.collection("tasks").createIndex({ dueAt: 1 }),
    // Visitor log keeps 90 days.
    d.collection("pageViews").createIndex({ at: 1 }, { expireAfterSeconds: 90 * 24 * 60 * 60 }),
    d.collection("pageViews").createIndex({ sessionId: 1, at: 1 }),
  ]);
  await seedProjects(d); // after the unique slug index exists
}
