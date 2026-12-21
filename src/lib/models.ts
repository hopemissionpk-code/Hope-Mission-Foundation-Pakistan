import type { Db } from "mongodb";
import { roles } from "./auth/roles.ts";

// Database-level models: MongoDB itself rejects documents missing these fields or with wrong types,
// whatever code writes them. Forms still validate first (zod) to give friendly messages.
// Only required fields are listed; extra optional fields are allowed.

const str = { bsonType: "string", minLength: 1 };
const date = { bsonType: "date" };
const bool = { bsonType: "bool" };
const oneOf = (values: readonly string[]) => ({ enum: [...values] });
const reviewStatus = oneOf(["pending", "under_review", "approved", "rejected"]);

// No field, listed or not, may be null or an empty string: blank optional fields are left out instead.
const model = (required: Record<string, object>) => ({
  $jsonSchema: { bsonType: "object", required: Object.keys(required), properties: required, additionalProperties: { not: { enum: [null, ""] } } },
});

export const models: Record<string, ReturnType<typeof model>> = {
  // Public website forms
  applications: model({ kind: oneOf(["member", "volunteer"]), name: str, email: str, phone: str, city: str, province: str, department: str, status: reviewStatus, active: bool, consentAt: date, createdAt: date }),
  chapterRequests: model({ name: str, email: str, phone: str, city: str, province: str, teamSize: { bsonType: ["int", "long", "double"], minimum: 1 }, plan: str, status: reviewStatus, consentAt: date, createdAt: date }),
  messages: model({ name: str, email: str, topic: str, message: str, status: oneOf(["new", "in_progress", "resolved", "spam"]), read: bool, createdAt: date }),
  donations: model({ receiptNo: str, token: str, projectSlug: str, projectTitle: str, name: str, whatsapp: str, amount: { bsonType: ["int", "long", "double"], minimum: 1 }, method: str, status: oneOf(["pending", "verified", "rejected"]), createdAt: date }),
  bloodDonors: model({ name: str, address: str, city: str, cnic: str, age: { bsonType: ["int", "long", "double"], minimum: 18, maximum: 65 }, phone: str, bloodGroup: oneOf(["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"]), createdAt: date }),
  bloodRequests: model({ type: oneOf(["camp", "patient"]), name: str, phone: str, city: str, note: str, status: oneOf(["new", "handled"]), createdAt: date }),
  pageViews: model({ at: date, sessionId: str, path: str, device: str }),
  // Admin portal
  chapters: model({ name: str, city: str, province: str, status: oneOf(["active", "inactive"]), leadership: { bsonType: "array" }, published: bool, updatedAt: date }),
  projects: model({ title: str, slug: str, summary: str, status: oneOf(["planned", "ongoing", "completed", "archived"]), published: bool, createdAt: date }),
  heroPhotos: model({ photo: str, updatedAt: date }), // _id is the slide key
  admins: model({ email: str, name: str, role: oneOf(roles), active: bool, passwordHash: str, createdAt: date }),
  tasks: model({ title: str, status: oneOf(["todo", "in_progress", "in_review", "done"]), priority: oneOf(["low", "medium", "high", "urgent"]), creatorId: { bsonType: "objectId" }, createdAt: date, updatedAt: date }),
  auditLogs: model({ at: date, actorId: { bsonType: "objectId" }, actorEmail: str, action: str }),
};

// Creates each collection with its model, or updates the model on an existing one.
// "moderate" checks every new document and updates to valid ones, without breaking on old records.
export async function applyModels(d: Db) {
  const existing = new Set((await d.listCollections({}, { nameOnly: true }).toArray()).map((c) => c.name));
  await Promise.all(
    Object.entries(models).map(([name, validator]) =>
      existing.has(name)
        ? d.command({ collMod: name, validator, validationLevel: "moderate", validationAction: "error" })
        : d.createCollection(name, { validator, validationLevel: "moderate", validationAction: "error" }),
    ),
  );
}

const blank = (v: unknown) => v === undefined || v === null || v === "";

// Drops blank fields so a record never stores null or "".
export function compact<T extends Record<string, unknown>>(doc: T): Partial<T> {
  return Object.fromEntries(Object.entries(doc).filter(([, v]) => !blank(v))) as Partial<T>;
}

// Update operators for a form save: filled fields are set, cleared fields are removed (not set to null).
export function changes(doc: Record<string, unknown>) {
  const unset = Object.fromEntries(Object.keys(doc).filter((k) => blank(doc[k])).map((k) => [k, ""]));
  return { $set: compact(doc), ...(Object.keys(unset).length && { $unset: unset }) };
}
