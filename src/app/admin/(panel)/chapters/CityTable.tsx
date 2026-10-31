import Link from "next/link";
import type { CityRow } from "@/lib/admin/analytics";
import { Badge } from "../ui";

// City-wise chapters and requests, shared by Chapter requests and the dashboard. limit: show only the first rows.
export default function CityTable({ rows, limit, showRequests }: { rows: CityRow[]; limit?: number; showRequests: boolean }) {
  const shown = limit ? rows.slice(0, limit) : rows;
  return (
    <div className="overflow-x-auto rounded-2xl border border-rule bg-white shadow-sm">
      <table className="w-full text-left text-sm">
        <thead className="border-b border-rule bg-paper/70 text-[11px] font-bold uppercase tracking-wider text-muted">
          <tr>
            <th className="px-4 py-3">City</th><th className="px-4 py-3">Chapter</th><th className="px-4 py-3">President</th>
            <th className="px-4 py-3 text-right">Members</th><th className="px-4 py-3 text-right">Volunteers</th>
            {showRequests && <th className="px-4 py-3 text-right">Requests</th>}
          </tr>
        </thead>
        <tbody className="divide-y divide-rule">
          {shown.length === 0 && <tr><td colSpan={showRequests ? 6 : 5} className="px-4 py-10 text-center text-muted">No chapters or requests yet.</td></tr>}
          {shown.map((r) => (
            <tr key={r.city} className="transition hover:bg-mint/40">
              <td className="px-4 py-3 font-semibold"><Link href={`/admin/cities/${encodeURIComponent(r.city.trim())}`} className="text-green-dark hover:underline">{r.city} →</Link></td>
              <td className="px-4 py-3">
                {r.chapterId
                  ? <span className="flex items-center gap-2"><Link href={`/admin/chapters/${r.chapterId}`} className="font-semibold text-green-dark hover:underline">{r.chapter}</Link><Badge value={r.status ?? "active"} /></span>
                  : <span className="text-muted">No chapter yet</span>}
              </td>
              <td className="px-4 py-3">{r.president ?? <span className="text-muted">{r.chapterId ? "Vacant" : "—"}</span>}</td>
              <td className="px-4 py-3 text-right tabular-nums">{r.members}</td>
              <td className="px-4 py-3 text-right tabular-nums">{r.volunteers}</td>
              {showRequests && (
                <td className="px-4 py-3 text-right tabular-nums">
                  {r.requests}{r.waiting > 0 && <Link href={`/admin/chapter-requests?q=${encodeURIComponent(r.city)}`} className="ml-2 rounded-full bg-red px-2 py-0.5 text-[11px] font-bold text-white">{r.waiting} waiting</Link>}
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
