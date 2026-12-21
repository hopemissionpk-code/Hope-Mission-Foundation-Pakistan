import { ObjectId, type Db } from "mongodb";
import type { Admin } from "../auth/scope.ts";
import { changes } from "../models.ts";
import { decisionSchema } from "../schemas/admin.ts";
import type { FormValues } from "../schemas/public.ts";
import { saveChapter } from "./chapters.ts";
import { fail, failed, writeAudit, type Fail } from "./core.ts";

// Approving also creates the city's chapter, live on the website, with the applicant as President.
export async function decideRequest(db: Db, me: Admin, id: string, v: FormValues): Promise<Fail | { ok: string }> {
  if (!ObjectId.isValid(id)) return fail("Invalid record.", 404);
  const p = decisionSchema.safeParse({ reason: "", ...v });
  if (!p.success) return fail("Choose a valid decision.");
  const { status, reason } = p.data;
  if (status === "rejected" && reason.length < 5) return fail("Write a short reason for the rejection.", 400, "reason");
  // Only open requests can change; a second click on an already-decided request does nothing.
  const requests = db.collection("chapterRequests");
  const r = await requests.findOneAndUpdate(
    { _id: new ObjectId(id), status: { $in: ["pending", "under_review"] } },
    changes({ status, decisionReason: reason, reviewedBy: me._id, reviewedByEmail: me.email, reviewedAt: new Date() }),
  );
  if (!r) return fail("This request was already decided.", 409);
  await writeAudit(db, me, `chapterRequest.${status}`, `chapterRequest:${id}`, { reason: reason || undefined });
  if (status !== "approved") return { ok: "Saved." };
  const chapter = await saveChapter(db, me, null, { name: `Hope Mission ${r.city}`, city: r.city, province: r.province, address: "", phone: r.phone, email: r.email, status: "active", published: "on", lead_name_0: r.name, lead_phone_0: r.phone });
  // Usually the city already has an active chapter. The request stays approved and its page links to the prefilled new-chapter form.
  if (failed(chapter)) return { ok: `Approved, but no chapter was created: ${chapter.error}` };
  await requests.updateOne({ _id: r._id }, { $set: { chapterId: new ObjectId(chapter.id) } });
  return { ok: "Approved. The chapter is now live on the website." };
}

export async function deleteRequest(db: Db, me: Admin, id: string): Promise<Fail | { ok: string }> {
  const r = ObjectId.isValid(id) && (await db.collection("chapterRequests").findOneAndDelete({ _id: new ObjectId(id) }));
  if (!r) return fail("Request not found.", 404);
  await writeAudit(db, me, "chapterRequest.delete", `chapterRequest:${id}`, { name: r.name, city: r.city, status: r.status });
  return { ok: "Deleted." };
}
