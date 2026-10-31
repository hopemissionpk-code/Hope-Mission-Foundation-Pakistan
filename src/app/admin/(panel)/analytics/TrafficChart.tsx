"use client";

import { useEffect, useRef, useState } from "react";

// A point per period; values line up with `series`. null = no data (drawn as a gap, not zero).
export type ChartPoint = { label: string; full: string; values: (number | null)[] };
export type ChartSeries = { name: string; color: string };
const TRAFFIC: ChartSeries[] = [{ name: "Page views", color: "#006D36" }, { name: "Visits", color: "#242E38" }];
const H = 260;
const PAD = { top: 16, right: 16, bottom: 30, left: 44 };

// Round the axis top up to a friendly number (1, 2, 2.5, 5 × 10ⁿ) so the grid reads cleanly.
function niceMax(v: number) {
  if (v <= 4) return 4;
  const p = 10 ** Math.floor(Math.log10(v));
  return ([1, 2, 2.5, 5, 10].find((m) => m * p >= v) ?? 10) * p;
}
const fmt = (n: number) => n.toLocaleString("en-PK");
const short = (n: number) => (n >= 1000 ? `${+(n / 1000).toFixed(1)}k` : String(n));

// Smooth curve through the points that never overshoots (monotone cubic), so a quiet day
// is never drawn as dipping below zero.
function smooth(pts: [number, number][]) {
  if (pts.length < 2) return pts.length ? `M${pts[0][0]},${pts[0][1]}` : "";
  const n = pts.length;
  const d = pts.slice(1).map((p, i) => (p[1] - pts[i][1]) / (p[0] - pts[i][0]));
  const m = pts.map((_, i) => (i === 0 ? d[0] : i === n - 1 ? d[n - 2] : d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) / 2));
  let path = `M${pts[0][0]},${pts[0][1]}`;
  for (let i = 0; i < n - 1; i++) {
    const [x0, y0] = pts[i], [x1, y1] = pts[i + 1], h = (x1 - x0) / 3;
    path += ` C${x0 + h},${y0 + m[i] * h} ${x1 - h},${y1 - m[i + 1] * h} ${x1},${y1}`;
  }
  return path;
}

// Splits a series at nulls: each run of known values is drawn separately, so missing data is a gap.
function runs(values: (number | null)[]) {
  const out: number[][] = [];
  values.forEach((v, i) => {
    if (v === null) return;
    if (i > 0 && values[i - 1] !== null && out.length) out.at(-1)!.push(i);
    else out.push([i]);
  });
  return out;
}

// Smooth line chart; the first series gets the soft gradient fill. Used for website traffic and form submissions.
export default function TrafficChart({ points, series = TRAFFIC, title = "Page views and visits" }: { points: ChartPoint[]; series?: ChartSeries[]; title?: string }) {
  const box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const [active, setActive] = useState<number | null>(null);

  // Draw at the real pixel width so text never stretches or gets clipped.
  useEffect(() => {
    const el = box.current!;
    const ro = new ResizeObserver(([e]) => setWidth(Math.round(e.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const n = points.length;
  const max = niceMax(Math.max(0, ...points.flatMap((p) => p.values.map((v) => v ?? 0))));
  const innerW = Math.max(1, width - PAD.left - PAD.right);
  const x = (i: number) => PAD.left + (n === 1 ? innerW / 2 : (i * innerW) / (n - 1));
  const y = (v: number) => PAD.top + (H - PAD.top - PAD.bottom) * (1 - v / max);
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((f) => max * f);
  // Room for about one label per 80px, always including the last.
  const every = Math.max(1, Math.ceil(n / Math.max(2, Math.floor(innerW / 80))));
  const showLabel = (i: number) => i === n - 1 || (i % every === 0 && n - 1 - i >= every / 2);

  const col = (k: number) => points.map((p) => p.values[k]);
  const line = (k: number) => runs(col(k)).map((r) => smooth(r.map((i) => [x(i), y(points[i].values[k]!)])));
  const area = runs(col(0)).map((r) => `${smooth(r.map((i) => [x(i), y(points[i].values[0]!)]))} L${x(r.at(-1)!)},${y(0)} L${x(r[0])},${y(0)} Z`);
  const fillId = `fill-${title.replace(/[^a-z0-9]/gi, "")}`;

  const pick = (clientX: number) => {
    const rect = box.current!.getBoundingClientRect();
    const i = Math.round(((clientX - rect.left - PAD.left) / innerW) * (n - 1));
    setActive(Math.min(n - 1, Math.max(0, n === 1 ? 0 : i)));
  };
  const a = active === null ? null : points[active];

  return (
    <div ref={box} className="relative w-full min-w-0 overflow-hidden" onPointerLeave={() => setActive(null)}>
      {width === 0 ? (
        <div className="animate-pulse rounded-xl bg-paper" style={{ height: H }} aria-busy="true" aria-label="Loading chart" />
      ) : (
        <svg
          width={width}
          height={H}
          role="img"
          aria-label={`${title} over time. Use the left and right arrow keys to read each point.`}
          tabIndex={0}
          className="chart-draw block max-w-full touch-pan-y select-none outline-none focus-visible:ring-2 focus-visible:ring-green/40 rounded-lg"
          onPointerMove={(e) => pick(e.clientX)}
          onPointerDown={(e) => pick(e.clientX)}
          onFocus={() => setActive((v) => v ?? n - 1)}
          onBlur={() => setActive(null)}
          onKeyDown={(e) => {
            if (e.key === "ArrowLeft") setActive((v) => Math.max(0, (v ?? n) - 1));
            if (e.key === "ArrowRight") setActive((v) => Math.min(n - 1, (v ?? -1) + 1));
          }}
        >
          <defs>
            <linearGradient id={fillId} x1="0" x2="0" y1="0" y2="1">
              <stop offset="0%" stopColor={series[0].color} stopOpacity="0.28" />
              <stop offset="100%" stopColor={series[0].color} stopOpacity="0" />
            </linearGradient>
          </defs>
          {ticks.map((t) => (
            <g key={t}>
              <line x1={PAD.left} x2={width - PAD.right} y1={y(t)} y2={y(t)} stroke="#E4E7E2" strokeDasharray={t === 0 ? undefined : "4 4"} />
              <text x={PAD.left - 10} y={y(t) + 4} textAnchor="end" fontSize="11" fill="#7A8079">{short(t)}</text>
            </g>
          ))}
          {points.map((p, i) => showLabel(i) && (
            <text key={i} x={x(i)} y={H - 8} fontSize="11" fill="#7A8079" textAnchor={n === 1 ? "middle" : i === 0 ? "start" : i === n - 1 ? "end" : "middle"}>{p.label}</text>
          ))}
          {area.map((d, i) => <path key={i} d={d} fill={`url(#${fillId})`} />)}
          {/* Drawn last-to-first so the main (first) series sits on top. */}
          {series.map((s, k) => series.length - 1 - k).map((k) => line(k).map((d, i) => <path key={`${k}-${i}`} d={d} fill="none" stroke={series[k].color} strokeWidth={k === 0 ? 2.75 : 2} strokeLinecap="round" />))}
          {/* Lone points (a run of one) would otherwise be invisible. */}
          {series.flatMap((s, k) => runs(col(k)).filter((r) => r.length === 1).map((r) => (
            <circle key={`${k}-${r[0]}`} cx={x(r[0])} cy={y(points[r[0]].values[k]!)} r="3.5" fill={s.color} />
          )))}
          {a && active !== null && (
            <g pointerEvents="none">
              <line x1={x(active)} x2={x(active)} y1={PAD.top} y2={y(0)} stroke="#B8BDB6" strokeDasharray="3 3" />
              {series.map((s, k) => series.length - 1 - k).map((k) => a.values[k] !== null && <circle key={k} cx={x(active)} cy={y(a.values[k]!)} r={k === 0 ? 5.5 : 5} fill="white" stroke={series[k].color} strokeWidth={k === 0 ? 3 : 2.5} />)}
            </g>
          )}
        </svg>
      )}
      {a && active !== null && width > 0 && (
        <div
          role="status"
          className="pointer-events-none absolute top-2 z-10 w-52 rounded-xl border border-rule bg-white/95 p-3 text-xs shadow-lg backdrop-blur"
          style={{ left: Math.min(Math.max(x(active) - 104, 0), width - 208) }}
        >
          <p className="font-bold text-ink">{a.full}</p>
          {a.values.every((v) => v === null) ? <p className="mt-1.5 text-muted">No data recorded for this period</p> : (
            <dl className="mt-1.5 grid grid-cols-[1fr_auto] gap-x-3 gap-y-1">
              {series.map((s, k) => (
                <div key={s.name} className="contents">
                  <dt className="flex items-center gap-1.5 text-muted"><span className="h-2 w-2 shrink-0 rounded-full" style={{ background: s.color }} />{s.name}</dt>
                  <dd className="font-bold tabular-nums">{fmt(a.values[k] ?? 0)}</dd>
                </div>
              ))}
            </dl>
          )}
        </div>
      )}
      <table className="sr-only">
        <caption>{title}</caption>
        <thead><tr><th scope="col">Period</th>{series.map((s) => <th key={s.name} scope="col">{s.name}</th>)}</tr></thead>
        <tbody>{points.map((p) => <tr key={p.full}><td>{p.full}</td>{p.values.map((v, k) => <td key={k}>{v ?? "No data"}</td>)}</tr>)}</tbody>
      </table>
    </div>
  );
}
