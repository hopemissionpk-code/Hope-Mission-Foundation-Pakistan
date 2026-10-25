// Shared admin building blocks: page header, fields, badges, pagination, history.
import Link from "next/link";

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
