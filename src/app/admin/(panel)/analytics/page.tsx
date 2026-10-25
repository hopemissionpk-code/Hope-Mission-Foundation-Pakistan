import Link from "next/link";
import { Suspense } from "react";
import TrafficCard, { loadTraffic, TrafficSkeleton } from "./TrafficCard";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth/session";
import { donationAnalytics, operationsAnalytics, peopleAnalytics, projectAnalytics, rangeKey, ranges, trafficRangeKey } from "@/lib/admin/analytics";
import { statusLabels } from "../applications/filters";
import { PageHeader } from "../ui";
import { BarList, Donut, Empty, LineChart, num, pkr, Progress, shortLabel, statusColor } from "./charts";
import SubmissionsChart from "./SubmissionsChart";

export const instant = false;
export const metadata = { title: "Analytics" };

const projectStatus: Record<string, string> = { planned: "Planned", ongoing: "Ongoing", completed: "Completed", archived: "Archived" };
const requestColors: Record<string, string> = { pending: "#C99A2E", under_review: "#5B8DB8", approved: "#006D36", rejected: "#B70509" };
const toRows = (counts: Record<string, number>, labels: Record<string, string>, colors?: Record<string, string>) =>
  Object.entries(labels).map(([k, label]) => ({ label, value: counts[k] ?? 0, color: colors?.[k] }));

function Card({ title, intro, children, wide }: { title: string; intro?: string; children: React.ReactNode; wide?: boolean }) {
  return (
    <section className={`grid min-w-0 content-start gap-4 rounded-2xl border border-rule bg-white shadow-sm p-5 ${wide ? "lg:col-span-2" : ""}`}>
      <div>
        <h3 className="font-bold">{title}</h3>
        {intro && <p className="mt-0.5 text-xs text-muted">{intro}</p>}
      </div>
      {children}
    </section>
  );
}

function Stat({ label, value, note, tone }: { label: string; value: string; note?: React.ReactNode; tone?: string }) {
  return (
    <div className="rounded-2xl border border-rule bg-white shadow-sm p-4">
      <p className="text-xs font-bold uppercase tracking-wide text-muted">{label}</p>
      <p className={`mt-1 text-2xl font-extrabold tabular-nums ${tone ?? ""}`}>{value}</p>
      {note && <p className="mt-1 text-xs text-muted">{note}</p>}
    </div>
  );
}

function Change({ pct }: { pct: number | null }) {
  if (pct === null) return <>No verified funds in the previous period to compare with</>;
  const tone = pct > 0 ? "text-green" : pct < 0 ? "text-red" : "";
  return <><span className={`font-bold ${tone}`}>{pct > 0 ? "+" : ""}{pct}%</span> vs the previous period of the same length</>;
}

export default async function AnalyticsPage({ searchParams }: PageProps<"/admin/analytics">) {
  const me = await requireAdmin("dashboard.view");
  const sp = await searchParams;
  const range = rangeKey(sp.range);
  const traffic = trafficRangeKey(sp.traffic);
  loadTraffic(traffic).catch(() => {}); // start now; TrafficCard shows any error
  const d = await db();
  const [donations, projects, people, ops] = await Promise.all([
    donationAnalytics(d, me, range),
    projectAnalytics(d, me),
    peopleAnalytics(d, me),
    operationsAnalytics(d, me, range),
  ]);
  const label = ranges[range].label.toLowerCase();

  return (
    <div className="grid gap-8">
      <PageHeader title="Analytics" intro="Figures come straight from the records in the portal. Dates use Pakistan time. You only see sections your role covers." />

      <nav aria-label="Date range" className="flex flex-wrap gap-1 rounded-lg border border-rule bg-white p-1 text-sm font-semibold sm:w-fit">
        {Object.entries(ranges).map(([k, r]) => (
          <Link key={k} href={`/admin/analytics?range=${k}&traffic=${traffic}`} aria-current={range === k ? "page" : undefined} className={`rounded-md px-3 py-1.5 ${range === k ? "bg-green text-white" : "hover:bg-paper"}`}>{r.label}</Link>
        ))}
      </nav>

      {donations && (
        <section aria-labelledby="h-donations" className="grid gap-4">
          <h2 id="h-donations" className="text-lg font-extrabold">Donations</h2>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <Stat label="Verified funds" value={pkr(donations.status.verified.amount)} tone="text-green" note={<Change pct={donations.change} />} />
            <Stat label="Verified donations" value={num(donations.status.verified.count)} note={`In the ${label}`} />
            <Stat label="Awaiting confirmation" value={pkr(donations.status.pending.amount)} note={`${num(donations.status.pending.count)} pledges · not counted as funds`} />
            <Stat label="Rejected" value={pkr(donations.status.rejected.amount)} note={`${num(donations.status.rejected.count)} · not counted as funds`} />
          </div>
          <div className="grid gap-4 lg:grid-cols-2">
            <Card wide title={`Verified funds, ${label}`} intro={`Per ${ranges[range].bucket}, by the date the donor submitted the form. The dashed line is the previous period.`}>
              <LineChart
                title={`Verified donation funds per ${ranges[range].bucket}`}
                labels={donations.trend.map((p) => shortLabel(p.key))}
                format={pkr}
                lines={[
                  { name: "This period", color: "#006D36", values: donations.trend.map((p) => p.value) },
                  { name: "Previous period", color: "#8A8F94", dashed: true, values: donations.previousTrend.map((p) => p.value) },
                ]}
              />
            </Card>
            <Card title="By status" intro="Amounts submitted in this period. Only verified money is counted as received.">
              <Donut title="Donations by status" format={pkr} rows={(["verified", "pending", "rejected"] as const).map((s) => ({ label: s === "pending" ? "Awaiting confirmation" : s[0].toUpperCase() + s.slice(1), value: donations.status[s].amount, color: statusColor[s] }))} />
            </Card>
            <Card title="Verified funds by payment method" intro="Only methods that appear in verified donations.">
              <BarList title="Verified funds by payment method" format={pkr} rows={donations.methods.map((m) => ({ label: m.label, value: m.amount, note: `${num(m.count)}` }))} />
            </Card>
            <Card wide title="Verified funds by project" intro="Top 12 causes in this period. Donations without a project count as the general fund.">
              <BarList title="Verified funds by project" format={pkr} rows={donations.projects.map((p) => ({ label: p.title, value: p.amount, note: `${num(p.count)} donations` }))} />
            </Card>
          </div>
          {donations.invalid > 0 && <p role="note" className="rounded-lg bg-red/10 px-4 py-3 text-sm font-semibold text-red">{num(donations.invalid)} donation record(s) in this period have a missing or invalid amount and are left out of every total.</p>}
        </section>
      )}

      {projects && (
        <section aria-labelledby="h-projects" className="grid gap-4">
          <h2 id="h-projects" className="text-lg font-extrabold">Projects</h2>
          <div className="grid gap-4 lg:grid-cols-2">
            <Card title="Projects by status">
              <Donut title="Projects by status" rows={toRows(projects.statuses, projectStatus)} />
            </Card>
            {projects.withFunds && (
              <Card title="Verified funds against budget" intro="All-time verified donations for each project, next to the budget entered on the project. Projects without a budget are not shown.">
                {projects.projects.some((p) => p.budget) ? (
                  <div className="grid gap-3">{projects.projects.filter((p) => p.budget).map((p) => <Progress key={p.title} label={p.title} value={p.raised ?? 0} max={p.budget!} format={pkr} />)}</div>
                ) : <Empty text="No project has a budget entered yet." />}
              </Card>
            )}
            <Card title="People served against target" intro="Uses the beneficiary counts entered on each project. Projects missing either number are not shown.">
              {projects.projects.some((p) => p.target && p.served !== undefined) ? (
                <div className="grid gap-3">{projects.projects.filter((p) => p.target && p.served !== undefined).map((p) => <Progress key={p.title} label={p.title} value={p.served!} max={p.target!} />)}</div>
              ) : <Empty text="No project has both a target and a served count yet." />}
            </Card>
          </div>
        </section>
      )}

      {people && (
        <section aria-labelledby="h-people" className="grid gap-4">
          <h2 id="h-people" className="text-lg font-extrabold">Members, volunteers and chapters</h2>
          {me.role === "chapter_manager" && <p className="text-sm text-muted">Showing only records assigned to your chapter.</p>}
          <div className="grid gap-4 lg:grid-cols-2">
            {people.memberTrend && (
              <Card wide title="Membership applications per month" intro="Last 12 months, by the date the form was sent.">
                <LineChart title="Membership applications per month" labels={people.memberTrend.map((p) => shortLabel(p.key))} lines={[{ name: "Applications", color: "#242E38", values: people.memberTrend.map((p) => p.value) }]} />
              </Card>
            )}
            {people.memberStatus && <Card title="Membership applications by status"><Donut title="Membership applications by status" rows={toRows(people.memberStatus, statusLabels, requestColors)} /></Card>}
            {people.volunteerStatus && <Card title="Volunteer applications by status"><Donut title="Volunteer applications by status" rows={toRows(people.volunteerStatus, statusLabels, requestColors)} /></Card>}
            {people.chapters.length > 0 && (
              <Card title="Active members and volunteers by chapter" intro="Approved, active and assigned to a chapter.">
                <BarList title="Active members and volunteers by chapter" rows={people.chapters.slice(0, 12).map((c) => ({ label: c.name, value: c.members + c.volunteers, note: `${num(c.members)} members · ${num(c.volunteers)} volunteers` }))} />
              </Card>
            )}
            {people.requests && <Card title="Chapter requests by status"><Donut title="Chapter requests by status" rows={toRows(people.requests, statusLabels, requestColors)} /></Card>}
          </div>
        </section>
      )}

      <section aria-labelledby="h-ops" className="grid gap-4">
        <h2 id="h-ops" className="text-lg font-extrabold">Website and operations</h2>
        <div className="grid gap-4 lg:grid-cols-2">
          <Suspense fallback={<TrafficSkeleton />}>
            <TrafficCard range={traffic} href={(r) => `/admin/analytics?range=${range}&traffic=${r}`} className="lg:col-span-2" />
          </Suspense>
          {ops.submissions.length > 0 && (
            <Card wide title={`Form submissions, ${label}`} intro={`Per ${ranges[range].bucket}. Spam messages are left out.`}>
              <SubmissionsChart title="Public form submissions" subs={ops.submissions} bucket={ranges[range].bucket} />
            </Card>
          )}
          <Card title="Needs attention">
            {ops.queue.length === 0 ? <Empty text="Nothing to review." /> : (
              <ul className="divide-y divide-rule text-sm">
                {ops.queue.map((q) => (
                  <li key={q.label}><Link href={q.href} className="flex justify-between gap-3 py-2 hover:text-green"><span className="font-semibold">{q.label}</span><span className={`tabular-nums font-bold ${q.n > 0 ? "text-red" : "text-muted"}`}>{num(q.n)}</span></Link></li>
                ))}
              </ul>
            )}
          </Card>
          {ops.recent && (
            <Card title="Recent activity" intro="Latest changes from the audit log.">
              {ops.recent.length === 0 ? <Empty text="No activity yet." /> : (
                <ul className="divide-y divide-rule text-sm">
                  {ops.recent.map((r) => (
                    <li key={String(r._id)} className="flex flex-wrap justify-between gap-2 py-2">
                      <span className="[overflow-wrap:anywhere]"><span className="font-semibold">{r.actorEmail}</span> · {r.action}</span>
                      <time className="text-muted">{r.at.toLocaleString("en-PK", { timeZone: "Asia/Karachi" })}</time>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          )}
        </div>
      </section>
    </div>
  );
}
