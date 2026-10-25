import TrafficChart from "./TrafficChart";
import { Empty, submissionBars } from "./charts";

// Form submissions per period, in the same smooth line style as website traffic.
export default function SubmissionsChart({ title, subs, bucket }: { title: string; subs: Parameters<typeof submissionBars>[0]; bucket: Parameters<typeof submissionBars>[1] }) {
  const { series, points } = submissionBars(subs, bucket);
  if (series.every((s) => s.total === 0)) return <Empty text="No forms were sent in this period." />;
  return (
    <div className="grid min-w-0 gap-3">
      <TrafficChart title={title} series={series} points={points} />
      <ul className="flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-muted">
        {series.map((s) => (
          <li key={s.name} className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full" style={{ background: s.color }} />{s.name}
            <span className="font-bold tabular-nums text-ink">{s.total.toLocaleString("en-PK")}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
