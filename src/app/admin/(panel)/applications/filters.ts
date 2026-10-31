import type { Document, Filter } from "mongodb";
import { escapeRegex, listParams } from "../../../../lib/filters.ts";

type Kind = "member" | "volunteer";

export const statusLabels: Record<string, string> = { pending: "Pending", under_review: "Under review", approved: "Approved", rejected: "Rejected" };

// Shared by list page and CSV export so both apply the same filters and chapter scope.
export function buildFilter(kind: Kind, sp: Record<string, string | string[] | undefined>, scope: Record<string, unknown>) {
  const { q, status } = listParams(sp);
  const department = typeof sp.department === "string" ? sp.department : "";
  const filter: Filter<Document> = { kind, ...scope };
  if (q) filter.$or = ["name", "email", "phone", "city", "memberId"].map((f) => ({ [f]: { $regex: escapeRegex(q), $options: "i" } }));
  if (status === "active" || status === "inactive") Object.assign(filter, { status: "approved", active: status === "active" });
  else if (status === "waiting") filter.status = { $in: ["pending", "under_review"] };
  else if (status) filter.status = status;
  if (department) filter.department = department;
  return { filter, q, status, department };
}
