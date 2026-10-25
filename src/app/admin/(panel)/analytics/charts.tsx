// Small SVG charts drawn on the server: no chart library, no client JavaScript.
// Hover tooltips come from <title>; every chart also has a screen-reader table of its numbers.

export const pkr = (n: number) => `Rs ${Math.round(n).toLocaleString("en-PK")}`;
export const num = (n: number) => n.toLocaleString("en-PK");

// Colours from the site palette; status colours keep verified funds visually apart from the rest.
const palette = ["#006D36", "#242E38", "#9ACD32", "#B70509", "#5B8DB8", "#C99A2E", "#7A6FB0", "#8A8F94"];
export const statusColor = { verified: "#006D36", pending: "#C99A2E", rejected: "#B70509" } as const;

export function Empty({ text = "No data for this period yet." }: { text?: string }) {
  return <p className="rounded-lg border border-dashed border-rule px-4 py-8 text-center text-sm text-muted">{text}</p>;
}

function DataTable({ caption, head, rows }: { caption: string; head: string[]; rows: (string | number)[][] }) {
  return (
    <table className="sr-only">
      <caption>{caption}</caption>
      <thead><tr>{head.map((h) => <th key={h} scope="col">{h}</th>)}</tr></thead>
      <tbody>{rows.map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j}>{c}</td>)}</tr>)}</tbody>
    </table>
  );
}

// Labels for bucket keys: 2026-10 → "Oct 26", 2026-10-05 → "5 Oct".
export function shortLabel(key: string) {
  const d = new Date(`${key.length === 7 ? `${key}-01` : key}T00:00:00Z`);
  return key.length === 7
    ? d.toLocaleDateString("en-PK", { month: "short", year: "2-digit", timeZone: "UTC" })
    : d.toLocaleDateString("en-PK", { day: "numeric", month: "short", timeZone: "UTC" });
}

type Line = { name: string; color: string; values: number[]; dashed?: boolean };
export function LineChart({ title, labels, lines, format = num }: { title: string; labels: string[]; lines: Line[]; format?: (n: number) => string }) {
  if (labels.length === 0 || lines.every((l) => l.values.every((v) => v === 0))) return <Empty />;
  const W = 640, H = 220, L = 8, R = 8, T = 12, B = 28;
  const max = Math.max(1, ...lines.flatMap((l) => l.values));
  const x = (i: number) => L + (labels.length === 1 ? (W - L - R) / 2 : (i * (W - L - R)) / (labels.length - 1));
  const y = (v: number) => T + (H - T - B) * (1 - v / max);
  // Unique per chart so gradients don't clash when several charts share a page.
  const gid = title.replace(/[^a-z0-9]/gi, "").slice(0, 40);
  const step = Math.ceil(labels.length / 8); // at most ~8 axis labels so they stay readable on phones
  return (
    <figure className="grid gap-2">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={title} className="h-auto w-full">
        {[0, 0.5, 1].map((f) => <line key={f} x1={L} x2={W - R} y1={y(max * f)} y2={y(max * f)} stroke="currentColor" className="text-rule" strokeWidth="1" strokeDasharray="3 4" />)}
        <text x={L} y={y(max) - 2} fontSize="11" className="fill-muted">{format(max)}</text>
        <defs>
          {lines.map((l, k) => (
            <linearGradient key={k} id={`fill-${gid}-${k}`} x1="0" x2="0" y1="0" y2="1">
              <stop offset="0%" stopColor={l.color} stopOpacity="0.22" />
              <stop offset="100%" stopColor={l.color} stopOpacity="0" />
            </linearGradient>
          ))}
        </defs>
        {lines.map((l, k) => !l.dashed && k === 0 && (
          <polygon key={`a${k}`} fill={`url(#fill-${gid}-${k})`} points={`${x(0)},${y(0)} ${l.values.map((v, i) => `${x(i)},${y(v)}`).join(" ")} ${x(l.values.length - 1)},${y(0)}`} />
        ))}
        {lines.map((l) => (
          <g key={l.name}>
            <polyline fill="none" stroke={l.color} strokeWidth="2.5" strokeDasharray={l.dashed ? "6 5" : undefined} strokeLinejoin="round" points={l.values.map((v, i) => `${x(i)},${y(v)}`).join(" ")} />
            {l.values.map((v, i) => (
              <circle key={i} cx={x(i)} cy={y(v)} r={l.dashed ? 3 : 4} fill={l.dashed ? "white" : l.color} stroke={l.color} strokeWidth="2">
                <title>{`${l.name}, ${labels[i]}: ${format(v)}`}</title>
              </circle>
            ))}
          </g>
        ))}
        {labels.map((lb, i) => i % step === 0 && <text key={i} x={x(i)} y={H - 8} fontSize="11" textAnchor="middle" className="fill-muted">{lb}</text>)}
      </svg>
      {lines.length > 1 && (
        <figcaption className="flex flex-wrap gap-4 text-xs text-muted">
          {lines.map((l) => <span key={l.name} className="flex items-center gap-1.5"><span className="inline-block h-0.5 w-5" style={{ background: l.color, borderTop: l.dashed ? `2px dashed ${l.color}` : undefined }} />{l.name}</span>)}
        </figcaption>
      )}
      <DataTable caption={title} head={["Period", ...lines.map((l) => l.name)]} rows={labels.map((lb, i) => [lb, ...lines.map((l) => format(l.values[i]))])} />
    </figure>
  );
}

// Horizontal bars: readable on phones even with long labels.
export function BarList({ title, rows, format = num }: { title: string; rows: { label: string; value: number; note?: string; color?: string }[]; format?: (n: number) => string }) {
  if (rows.length === 0 || rows.every((r) => r.value === 0)) return <Empty />;
  const max = Math.max(...rows.map((r) => r.value));
  return (
    <ul aria-label={title} className="grid gap-3">
      {rows.map((r, i) => (
        <li key={r.label} className="grid gap-1 text-sm">
          <span className="flex justify-between gap-3"><span className="truncate font-semibold">{r.label}</span><span className="shrink-0 tabular-nums">{format(r.value)}{r.note && <span className="text-muted"> · {r.note}</span>}</span></span>
          <span className="h-2.5 overflow-hidden rounded-full bg-paper" aria-hidden>
            <span className="block h-full rounded-full" style={{ width: `${max ? (r.value / max) * 100 : 0}%`, background: r.color ?? palette[i % palette.length] }} />
          </span>
        </li>
      ))}
    </ul>
  );
}

export function Donut({ title, rows, format = num }: { title: string; rows: { label: string; value: number; color?: string }[]; format?: (n: number) => string }) {
  const total = rows.reduce((a, r) => a + r.value, 0);
  if (total === 0) return <Empty />;
  const R = 15.9155; // circumference 100, so dash lengths are percentages
  const pcts = rows.map((r) => (r.value / total) * 100);
  // Each slice starts where the previous ones end, from 12 o'clock.
  const offsets = pcts.map((_, i) => 25 - pcts.slice(0, i).reduce((a, b) => a + b, 0));
  return (
    <div className="flex flex-wrap items-center gap-5">
      <svg viewBox="0 0 42 42" role="img" aria-label={title} className="h-32 w-32 shrink-0">
        <circle cx="21" cy="21" r={R} fill="none" stroke="currentColor" className="text-paper" strokeWidth="6" />
        {rows.map((r, i) => {
          const pct = pcts[i];
          return (
            <circle key={r.label} cx="21" cy="21" r={R} fill="none" stroke={r.color ?? palette[i % palette.length]} strokeWidth="6" strokeDasharray={`${pct} ${100 - pct}`} strokeDashoffset={offsets[i]}>
              <title>{`${r.label}: ${format(r.value)} (${Math.round(pct)}%)`}</title>
            </circle>
          );
        })}
      </svg>
      <ul className="grid gap-1.5 text-sm">
        {rows.map((r, i) => (
          <li key={r.label} className="flex items-center gap-2">
            <span aria-hidden className="inline-block h-3 w-3 rounded-sm" style={{ background: r.color ?? palette[i % palette.length] }} />
            <span className="font-semibold">{r.label}</span>
            <span className="tabular-nums text-muted">{format(r.value)} · {Math.round((r.value / total) * 100)}%</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function Progress({ label, value, max, format = num }: { label: string; value: number; max: number; format?: (n: number) => string }) {
  const pct = Math.round((value / max) * 100);
  return (
    <div className="grid gap-1 text-sm">
      <span className="flex justify-between gap-3"><span className="truncate font-semibold">{label}</span><span className="shrink-0 tabular-nums text-muted">{format(value)} of {format(max)} · {pct}%</span></span>
      <span role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={max} aria-valuenow={value} className="h-2.5 overflow-hidden rounded-full bg-paper">
        <span className="block h-full rounded-full bg-green" style={{ width: `${Math.min(100, pct)}%` }} />
      </span>
    </div>
  );
}

// Form submissions (from operationsAnalytics) as stacked-bar data.
export const submissionColors = ["#006D36", "#242E38", "#9ACD32", "#5B8DB8", "#C99A2E"];
export function submissionBars(subs: { label: string; series: { key: string; value: number }[] }[], bucket: "day" | "week" | "month") {
  const full = (key: string) => {
    const d = new Date(`${key.length === 7 ? `${key}-01` : key}T00:00:00Z`);
    const o = { timeZone: "UTC" } as const;
    if (bucket === "month") return d.toLocaleDateString("en-PK", { ...o, month: "long", year: "numeric" });
    const day = d.toLocaleDateString("en-PK", { ...o, day: "numeric", month: "short", year: "numeric" });
    return bucket === "week" ? `Week of ${day}` : d.toLocaleDateString("en-PK", { ...o, weekday: "short", day: "numeric", month: "short", year: "numeric" });
  };
  return {
    series: subs.map((s, i) => ({ name: s.label, color: submissionColors[i % submissionColors.length], total: s.series.reduce((sum, p) => sum + p.value, 0) })),
    points: (subs[0]?.series ?? []).map((p, i) => ({ label: shortLabel(p.key), full: full(p.key), values: subs.map((s) => s.series[i].value) })),
  };
}
