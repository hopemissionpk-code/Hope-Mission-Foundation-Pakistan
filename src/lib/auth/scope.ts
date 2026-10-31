// Pure (no Next imports) so the Next app and the Express API share it.
import type { ObjectId } from "mongodb";
import type { Role } from "./roles.ts";

export type Admin = { _id: ObjectId; email: string; name: string; role: Role; active: boolean; chapterId?: ObjectId; mfa?: { enabled?: boolean } };

// Chapter admins only see records of their assigned chapter; everyone else is unscoped.
// A chapter admin without an assigned chapter sees nothing.
export function chapterScope(admin: Admin, field = "chapterId"): Record<string, unknown> {
  if (admin.role !== "chapter_manager") return {};
  return { [field]: admin.chapterId ?? "__none__" };
}
