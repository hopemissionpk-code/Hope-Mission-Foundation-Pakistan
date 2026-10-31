import { db } from "@/lib/db";
import { audit } from "@/lib/audit";
import { csvFilename, toCsv } from "@/lib/csv";
import { chapterScope, requireAdmin } from "@/lib/auth/session";
import { buildFilter, statusLabels } from "./filters";

const MAX_ROWS = 10_000;

export async function exportCsv(kind: "member" | "volunteer", req: Request) {
  const me = await requireAdmin(kind === "member" ? "members.manage" : "volunteers.manage");
  const sp = Object.fromEntries(new URL(req.url).searchParams);
  const { filter } = buildFilter(kind, sp, chapterScope(me));
  const rows = await (await db()).collection("applications").find(filter).sort({ createdAt: -1 }).limit(MAX_ROWS).toArray();
  await audit(me, `${kind}.export`, undefined, { rows: rows.length, filter: sp });

  const csv = toCsv(
    ["Member ID", "Name", "Email", "Phone", "City", "Province", "Department", "Status", "Active", "Applied", "Decided"],
    rows.map((r) => [r.memberId, r.name, r.email, r.phone, r.city, r.province, r.department, statusLabels[r.status], r.status === "approved" ? (r.active ? "Yes" : "No") : "", r.createdAt, r.reviewedAt]),
  );
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${csvFilename(kind === "member" ? "Members" : "Volunteers")}"`,
      "Cache-Control": "no-store",
    },
  });
}
