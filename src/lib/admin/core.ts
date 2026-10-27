// Shared by the admin server actions and the Express admin API. No Next imports: callers pass the
// database and the signed-in admin, and handle revalidation/redirects themselves.
import type { Db, ObjectId } from "mongodb";
import { compact } from "../models.ts";

// A returned failure, shown to the admin in the form. code is the HTTP status the API answers with.
// field: the form field the error is about, so the form can highlight it.
export type Fail = { error: string; code: 400 | 403 | 404 | 409; field?: string };
export const fail = (error: string, code: Fail["code"] = 400, field?: string): Fail => ({ error, code, ...(field && { field }) });
// The first validation problem, pointed at its field.
export const invalid = (e: { issues: { message: string; path: PropertyKey[] }[] }): Fail => fail(e.issues[0].message, 400, String(e.issues[0].path[0] ?? ""));
export const failed = (r: object): r is Fail => "error" in r;

// Thrown where the server actions have always thrown (plain buttons with no form state).
export class AdminError extends Error {
  code: Fail["code"];
  constructor(message: string, code: Fail["code"] = 400) {
    super(message);
    this.code = code;
  }
}

// Append-only: nothing in the app updates or deletes auditLogs.
export async function writeAudit(db: Db, actor: { _id: ObjectId; email: string }, action: string, target?: string, meta?: Record<string, unknown>) {
  await db.collection("auditLogs").insertOne(compact({ at: new Date(), actorId: actor._id, actorEmail: actor.email, action, target, meta: meta && compact(meta) }));
}
