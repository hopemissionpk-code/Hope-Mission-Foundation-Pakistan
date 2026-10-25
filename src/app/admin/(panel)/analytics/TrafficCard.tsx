import Link from "next/link";
import { cache } from "react";
import { db } from "@/lib/db";
import { RETENTION_DAYS, trafficAnalytics, trafficRanges, type TrafficRange } from "@/lib/admin/analytics";
import TrafficChart from "./TrafficChart";

const utc = (key: string) => new Date(`${key.length === 7 ? `${key}-01` : key}T00:00:00Z`);
const fmt = (d: Date, o: Intl.DateTimeFormatOptions) => d.toLocaleDateString("en-PK", { ...o, timeZone: "UTC" });
const labels = {
  day: (k: string) => ({ label: fmt(utc(k), { day: "numeric", month: "short" }), full: fmt(utc(k), { weekday: "short", day: "numeric", month: "short", year: "numeric" }) }),
  week: (k: string) => ({ label: fmt(utc(k), { day: "numeric", month: "short" }), full: `Week of ${fmt(utc(k), { day: "numeric", month: "short", year: "numeric" })}` }),
  month: (k: string) => ({ label: fmt(utc(k), { month: "short", year: "2-digit" }), full: fmt(utc(k), { month: "long", year: "numeric" }) }),
};

function Metric({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div className="rounded-xl bg-paper px-4 py-3">
      <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-muted"><span className="h-2 w-2 rounded-full" style={{ background: color }} />{label}</p>
      <p className="mt-1 text-2xl font-extrabold tabular-nums">{value.toLocaleString("en-PK")}</p>
    </div>
  );
}

// A change is shown only when the previous period was fully tracked; see trafficAnalytics().
function ChangeBadge({ label, pct }: { label: string; pct: number | null }) {
  if (pct === null) return null;
  const tone = pct > 0 ? "bg-mint text-green" : pct < 0 ? "bg-red/10 text-red" : "bg-paper text-muted";
  return <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold ${tone}`}>{pct > 0 ? "▲" : pct < 0 ? "▼" : "•"} {pct > 0 ? "+" : ""}{pct}% {label}</span>;
}

export function TrafficSkeleton() {
  return (
    <div className="grid animate-pulse gap-4 rounded-2xl border border-rule bg-white p-5 shadow-sm" aria-busy="true" aria-label="Loading website traffic">
      <div className="h-5 w-40 rounded bg-rule" />
      <div className="grid grid-cols-3 gap-3">{[0, 1, 2].map((i) => <div key={i} className="h-16 rounded-xl bg-paper" />)}</div>
      <div className="h-64 rounded-xl bg-paper" />
    </div>
  );
}

// One traffic query set per request. Pages call it early (before their own queries finish) so the card's data
// loads in parallel instead of after the rest of the page.
export const loadTraffic = cache(async (range: TrafficRange) => trafficAnalytics(await db(), range));

// Website traffic card. `href` builds the link for another range, keeping the page's other filters.
export default async function TrafficCard({ range, href, className = "" }: { range: TrafficRange; href: (r: TrafficRange) => string; className?: string }) {
  let t: Awaited<ReturnType<typeof trafficAnalytics>>;
  try {
    t = await loadTraffic(range);
  } catch {
    return (
      <div role="alert" className={`rounded-2xl border border-red/30 bg-white p-5 ${className}`}>
        <h3 className="font-bold text-red">Website traffic couldn&apos;t load.</h3>
        <p className="mt-1 text-sm text-muted">Reload the page to try again.</p>
      </div>
    );
  }
  const points = t.points.map((p) => ({ ...labels[t.bucket](p.key), values: [p.views, p.visits] }));
  const hasData = t.points.some((p) => p.views !== null);
  const sinceText = t.since && t.since.toLocaleDateString("en-PK", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Karachi" });
  const compared = t.viewsChange !== null || t.visitsChange !== null;

  return (
    <section aria-labelledby="h-traffic" className={`grid min-w-0 content-start gap-4 rounded-2xl border border-rule bg-white p-5 shadow-sm ${className}`}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 id="h-traffic" className="font-bold">Website traffic</h3>
          <p className="text-xs text-muted">Page views and visits per {t.bucket}, Pakistan time</p>
        </div>
        <nav aria-label="Traffic range" className="flex rounded-lg bg-paper p-1 text-xs font-bold">
          {(Object.keys(trafficRanges) as TrafficRange[]).map((k) => (
            <Link key={k} href={href(k)} scroll={false} aria-current={k === range ? "page" : undefined} className={`rounded-md px-3 py-1.5 transition ${k === range ? "bg-white text-green shadow-sm" : "text-muted hover:text-ink"}`}>{trafficRanges[k].label}</Link>
          ))}
        </nav>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <Metric label="Page views" value={t.views} color="#006D36" />
        <Metric label="Visits" value={t.visits} color="#242E38" />
        <div className="rounded-xl bg-paper px-4 py-3">
          <p className="text-xs font-bold uppercase tracking-wide text-muted">vs previous {trafficRanges[range].label}</p>
          {compared ? (
            <div className="mt-2 flex flex-wrap gap-1.5"><ChangeBadge label="views" pct={t.viewsChange} /><ChangeBadge label="visits" pct={t.visitsChange} /></div>
          ) : <p className="mt-1.5 text-xs text-muted">Not enough history yet: the previous {trafficRanges[range].label} weren&apos;t fully tracked.</p>}
        </div>
      </div>

      {hasData ? <TrafficChart points={points} /> : <p className="rounded-xl border border-dashed border-rule px-4 py-16 text-center text-sm text-muted">No visits recorded yet. Traffic appears here once people open the public website.</p>}

      {hasData && (sinceText || t.limited) && (
        <p className="text-xs text-muted">
          {sinceText && <>Tracking data starts {sinceText}; earlier periods show as a gap, not as zero. </>}
          {t.limited && <>Visit logs are kept for {RETENTION_DAYS} days, so a 1-year view only fills its last 3 months.</>}
        </p>
      )}
    </section>
  );
}
