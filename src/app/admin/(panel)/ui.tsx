// Shared admin building blocks: page header, fields, badges, pagination, history.
import Link from "next/link";
import Icon from "@/components/Icon";

export const inputClass = "w-full rounded-xl border border-rule bg-white px-3 py-2 font-normal shadow-sm transition focus:border-green focus:outline-none focus:ring-4 focus:ring-green/15";

export function PageHeader({ title, intro, action }: { title: string; intro?: string; action?: { href: string; label: string } }) {
  return (
    <div className="relative flex flex-wrap items-end justify-between gap-4 overflow-hidden rounded-2xl bg-gradient-to-br from-white via-white to-mint px-6 py-5 shadow-sm ring-1 ring-rule">
      <span aria-hidden className="absolute inset-y-0 left-0 w-1.5 bg-gradient-to-b from-green to-lime" />
      <div className="max-w-3xl">
        <h1 className="text-2xl font-extrabold tracking-tight md:text-[1.7rem]">{title}</h1>
        {intro && <p className="mt-1 text-sm text-muted md:text-base">{intro}</p>}
      </div>
      {action && <Link href={action.href} className="rounded-xl bg-green px-5 py-2.5 text-sm font-bold text-white shadow-md shadow-green/25 transition hover:-translate-y-0.5 hover:bg-green-dark">+ {action.label}</Link>}
    </div>
  );
}

export function Field({ label, children, wide, hint }: { label: string; children: React.ReactNode; wide?: boolean; hint?: string }) {
  return (
    <label className={`grid content-start gap-1.5 text-sm font-semibold ${wide ? "sm:col-span-2" : ""}`}>
      {label}
      {children}
      {hint && <span className="text-xs font-normal text-muted">{hint}</span>}
    </label>
  );
}

const tones: Record<string, string> = {
  planned: "bg-paper text-navy", ongoing: "bg-mint text-green", completed: "bg-green text-white", archived: "bg-rule text-muted",
  verified: "bg-green text-white", rejected: "bg-red/10 text-red",
  "to do": "bg-paper text-navy", "in progress": "bg-mint text-green", "in review": "bg-navy text-white", done: "bg-green text-white",
  low: "bg-paper text-muted", medium: "bg-mint text-green", high: "bg-red/10 text-red", urgent: "bg-red text-white",
  eligible: "bg-green text-white", "recently donated": "bg-red/10 text-red",
  active: "bg-mint text-green", inactive: "bg-rule text-muted", published: "bg-green text-white", draft: "bg-paper text-muted",
};
export function Badge({ value }: { value: string }) {
  return <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-bold capitalize ring-1 ring-inset ring-black/5 ${tones[value] ?? "bg-paper"}`}>{value}</span>;
}

export function Pagination({ page, pages, total, href }: { page: number; pages: number; total: number; href: (n: number) => string }) {
  return (
    <nav aria-label="Pagination" className="flex items-center justify-between text-sm">
      <span className="text-muted">Page {page} of {pages} · {total} total</span>
      <span className="flex gap-2">
        {page > 1 && <Link href={href(page - 1)} className="rounded-xl border border-rule bg-white px-4 py-2 font-semibold shadow-sm transition hover:border-green hover:text-green">← Previous</Link>}
        {page < pages && <Link href={href(page + 1)} className="rounded-xl border border-rule bg-white px-4 py-2 font-semibold shadow-sm transition hover:border-green hover:text-green">Next →</Link>}
      </span>
    </nav>
  );
}

export function History({ rows }: { rows: { _id: unknown; at: Date; actorEmail: string; action: string }[] }) {
  return (
    <section className="rounded-2xl border border-rule bg-white shadow-sm p-5">
      <h2 className="font-bold">History</h2>
      {rows.length === 0 ? <p className="mt-3 text-sm text-muted">No changes recorded.</p> : (
        <ul className="mt-3 divide-y divide-rule text-sm">
          {rows.map((r) => (
            <li key={String(r._id)} className="flex flex-wrap justify-between gap-2 py-2">
              <span className="[overflow-wrap:anywhere]"><span className="font-semibold">{r.actorEmail}</span> · {r.action}</span>
              <time className="text-muted">{r.at.toLocaleString("en-PK")}</time>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

// Reads ?page=&q=&status= consistently across list pages.
export { escapeRegex, listParams } from "@/lib/filters";

// Summary cards at the top of a list page. An "alert" card turns red and should link to the items waiting.
export type Stat = { label: string; value: string; note?: string; icon: string; alert?: boolean; tone?: "up" | "down"; href?: string };
export function StatCards({ stats }: { stats: Stat[] }) {
  return (
    <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {stats.map((k) => {
        const body = (
          <>
            <span className="min-w-0">
              <span className="block text-sm font-semibold text-muted">{k.label}</span>
              <span className={`mt-2 block truncate text-3xl font-extrabold tabular-nums ${k.alert ? "text-red" : "text-ink"}`}>{k.value}</span>
              {k.note && <span className={`mt-1 block text-xs font-semibold ${k.alert || k.tone === "down" ? "text-red" : k.tone === "up" ? "text-green" : "text-muted"}`}>{k.note}</span>}
            </span>
            <span aria-hidden className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${k.alert ? "bg-red/10 text-red" : "bg-mint text-green"}`}><Icon name={k.icon} className="h-5 w-5" /></span>
          </>
        );
        const cls = `flex h-full items-start justify-between gap-3 rounded-2xl border bg-white p-5 shadow-sm ${k.alert ? "border-red/30" : "border-rule"}`;
        return <li key={k.label}>{k.href ? <Link href={k.href} className={`${cls} transition hover:-translate-y-0.5 hover:shadow-md`}>{body}</Link> : <div className={cls}>{body}</div>}</li>;
      })}
    </ul>
  );
}

export function Panel({ title, aside, children, className = "" }: { title: string; aside?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <div className={`rounded-2xl border border-rule bg-white p-5 shadow-sm ${className}`}>
      <div className="flex flex-wrap items-baseline justify-between gap-2"><h2 className="font-bold">{title}</h2>{aside}</div>
      <div className="mt-3">{children}</div>
    </div>
  );
}

// "New in the last 30 days" with the change against the 30 days before.
const DAY = 86_400_000;
export const daysAgo = (n: number) => new Date(Date.now() - n * DAY);
export function last30Group(field = "$createdAt", value: unknown = 1) {
  const now = Date.now(), a = new Date(now - 30 * DAY), b = new Date(now - 60 * DAY);
  return {
    last30: { $sum: { $cond: [{ $gte: [field, a] }, value, 0] } },
    prev30: { $sum: { $cond: [{ $and: [{ $gte: [field, b] }, { $lt: [field, a] }] }, value, 0] } },
  };
}
export function trendStat(last: number, prev: number, format: (n: number) => string = (n) => n.toLocaleString("en-PK")): Pick<Stat, "note" | "tone"> {
  const d = last - prev;
  return d === 0 ? { note: "Same as the 30 days before" } : { note: `${d > 0 ? "▲" : "▼"} ${format(Math.abs(d))} vs the 30 days before`, tone: d > 0 ? "up" : "down" };
}
