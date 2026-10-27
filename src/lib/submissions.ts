// The public form submissions, shared by the Next server actions and the Express API so both
// validate, rate-limit and store exactly the same way. No Next imports: the caller passes the
// database and the visitor's IP. Relative .ts imports keep it loadable by plain Node.
import { createHash, randomBytes } from "node:crypto";
import type { Db } from "mongodb";
import { z } from "zod";
import { donationCauses } from "./content.ts";
import { compact } from "./models.ts";
import { parseApplication, parseChapterRequest, parseContact, parseDonation, type FormValues } from "./schemas/public.ts";

export type SubmitResult =
  | { ok: true; token?: string; receiptNo?: string }
  | { ok?: undefined; error: string; status: 400 | 429; fieldErrors?: Record<string, string[] | undefined>; values: FormValues };

const MAX_PER_HOUR = 5;
// Donors often share one mobile-carrier IP, so a fundraising push must not hit the form limit.
const MAX_DONATIONS_PER_HOUR = 50;

// String fields only, without the honeypot: what the form refills itself with. Non-strings
// (files, or objects like {"$ne": ""} sent as JSON) are dropped, so they can never reach a query.
export const formValues = (entries: Iterable<[string, unknown]>): FormValues =>
  Object.fromEntries([...entries].filter(([k, v]) => typeof v === "string" && k !== "website")) as FormValues;

// Hidden "website" field: humans leave it empty, most bots fill it.
export const isBot = (website: unknown) => Boolean(website);

// False when this visitor has sent too many forms this hour. Stores only a hash of the IP.
// One counter per form, IP and clock hour, raised atomically: parallel requests each get their own
// number, so exactly `max` get through (an earlier insert-then-count could turn a whole burst away).
// The TTL index on `at` removes old counters.
export async function allowSubmission(db: Db, form: string, ip: string, max = MAX_PER_HOUR): Promise<boolean> {
  const hour = Math.floor(Date.now() / 3600e3);
  const _id = createHash("sha256").update(`${form}:${ip}:${hour}`).digest("hex");
  const counter = await db.collection<{ _id: string; n: number; at: Date }>("publicSubmissions")
    .findOneAndUpdate({ _id }, { $inc: { n: 1 }, $setOnInsert: { at: new Date() } }, { upsert: true, returnDocument: "after" });
  return counter!.n <= max;
}

const invalid = (error: z.ZodError, values: FormValues): SubmitResult => ({ error: "Please fix the highlighted fields.", status: 400, fieldErrors: z.flattenError(error).fieldErrors, values });
const duplicate = (message: string, values: FormValues): SubmitResult => ({ error: "Please fix the highlighted fields.", status: 400, fieldErrors: { email: [message] }, values });
const tooMany = (error: string, values: FormValues): SubmitResult => ({ error, status: 429, values });

export async function submitContact(db: Db, values: FormValues, ip: string): Promise<SubmitResult> {
  const p = parseContact(values);
  if (!p.success) return invalid(p.error, values);
  if (!(await allowSubmission(db, "contact", ip))) return tooMany("Too many messages from your connection. Please try again later.", values);
  await db.collection("messages").insertOne({ ...compact(p.data), status: "new", read: false, notes: [], createdAt: new Date() });
  return { ok: true };
}

export async function submitApplication(db: Db, values: FormValues, ip: string): Promise<SubmitResult> {
  const p = parseApplication(values);
  if (!p.success) return invalid(p.error, values);
  const col = db.collection("applications");
  // Limit before the duplicate check, so the check can't be used to probe emails without limit.
  if (!(await allowSubmission(db, "application", ip))) return tooMany("Too many submissions from your connection. Please try again later.", values);
  // One open or approved application per email per kind.
  if (await col.findOne({ kind: p.data.kind, email: p.data.email, status: { $ne: "rejected" } }, { projection: { _id: 1 } })) {
    return duplicate("We already have an application with this email. Our team will contact you.", values);
  }
  const { consent: _, ...data } = p.data;
  await col.insertOne({ ...compact(data), consentAt: new Date(), status: "pending", active: false, createdAt: new Date() });
  return { ok: true };
}

export async function submitChapterRequest(db: Db, values: FormValues, ip: string): Promise<SubmitResult> {
  const p = parseChapterRequest(values);
  if (!p.success) return invalid(p.error, values);
  const col = db.collection("chapterRequests");
  if (!(await allowSubmission(db, "chapter", ip))) return tooMany("Too many submissions from your connection. Please try again later.", values);
  if (await col.findOne({ email: p.data.email, status: { $in: ["pending", "under_review"] } }, { projection: { _id: 1 } })) {
    return duplicate("We already have an open chapter request with this email. Our team will contact you.", values);
  }
  const { consent: _, ...data } = p.data;
  await col.insertOne({ ...compact(data), consentAt: new Date(), status: "pending", createdAt: new Date() });
  return { ok: true };
}

// Records the donation as pending (finance verifies the payment) and returns its receipt token.
export async function submitDonation(db: Db, values: FormValues, ip: string): Promise<SubmitResult> {
  const p = parseDonation(values);
  if (!p.success) return invalid(p.error, values);
  if (!(await allowSubmission(db, "donation", ip, MAX_DONATIONS_PER_HOUR))) return tooMany("Too many submissions from your connection. Please try again later.", values);
  const { project: slug, ...data } = p.data;
  const [counter, project] = await Promise.all([
    db.collection<{ _id: string; seq: number }>("counters").findOneAndUpdate({ _id: "donationReceipt" }, { $inc: { seq: 1 } }, { upsert: true, returnDocument: "after" }),
    // Links the donation to the admin project with the same slug, when there is one.
    db.collection("projects").findOne({ slug }, { projection: { _id: 1 } }),
  ]);
  const createdAt = new Date();
  const token = randomBytes(16).toString("base64url");
  // The year in Pakistan (UTC+5), not the server's UTC clock.
  const receiptNo = `HM-${new Date(createdAt.getTime() + 5 * 3600e3).getUTCFullYear()}-${String(counter!.seq).padStart(5, "0")}`;
  await db.collection("donations").insertOne(compact({
    ...data,
    receiptNo,
    token,
    projectSlug: slug,
    projectTitle: donationCauses.find((c) => c.slug === slug)!.title,
    projectId: project?._id,
    status: "pending",
    createdAt,
  }));
  return { ok: true, token, receiptNo };
}

// What a donor's receipt shows; private fields (notes, verifiedBy, ids) are never included.
export const receiptFields = { _id: 0, receiptNo: 1, projectTitle: 1, name: 1, whatsapp: 1, amount: 1, method: 1, reference: 1, status: 1, createdAt: 1, verifiedAt: 1 } as const;
export const isReceiptToken = (token: string) => /^[\w-]{22}$/.test(token);
