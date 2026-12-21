import type { Document, Filter } from "mongodb";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth/session";
import { eligibilityFilter, eligibleFrom, isEligible } from "@/lib/eligibility";
import { bloodGroups } from "@/lib/schemas/public";
import Link from "next/link";
import DeleteButton from "../DeleteButton";
import { addDonor, deleteDonor, deleteRequest, markHandled } from "./actions";
import { DonorForm } from "@/app/(site)/blood-donation/BloodForms";
import { Badge, escapeRegex, inputClass, listParams, PageHeader, Pagination } from "../ui";
import Form from "next/form";

export const instant = false;
export const metadata = { title: "Blood donation" };
const PAGE = 25;
const day = (d: Date) => d.toLocaleDateString("en-PK", { timeZone: "UTC" });

export default async function BloodDonorsPage({ searchParams }: PageProps<"/admin/blood-donors">) {
  await requireAdmin("volunteers.manage");
  const sp = await searchParams;
  const view = sp.view === "camp" || sp.view === "patient" ? sp.view : "donors";
  // New (unhandled) requests per tab: the same count as the menu badge, shown where they live.
  const newCount = Object.fromEntries((await (await db()).collection("bloodRequests").aggregate<{ _id: string; n: number }>([{ $match: { status: "new" } }, { $group: { _id: "$type", n: { $sum: 1 } } }]).toArray()).map((r) => [r._id, r.n]));
  const tabs = (
    <nav aria-label="Blood donation" className="flex flex-wrap gap-2">
      {([["donors", "Donors"], ["patient", "Blood requests"], ["camp", "Camp requests"]] as const).map(([k, l]) => (
        <Link key={k} href={`/admin/blood-donors?view=${k}`} scroll={false} aria-current={view === k ? "page" : undefined} className={`rounded-full px-5 py-2 text-sm font-bold ${view === k ? "bg-navy text-white" : "bg-white text-navy ring-1 ring-rule hover:bg-paper"}`}>{l}{newCount[k] ? <span className="ml-2 rounded-full bg-red px-2 py-0.5 text-xs text-white">{newCount[k]} new</span> : null}</Link>
      ))}
    </nav>
  );
  if (view !== "donors") return <Requests type={view} page={listParams(sp).page} tabs={tabs} />;
  const { page, q, status } = listParams(sp);
  const group = bloodGroups.find((g) => g === sp.group) ?? "";
  const filter: Filter<Document> = { ...(group && { bloodGroup: group }), ...eligibilityFilter(status) };
  if (q) filter.$or = ["name", "city", "town", "phone", "cnic"].map((f) => ({ [f]: { $regex: escapeRegex(q), $options: "i" } }));

  const col = (await db()).collection("bloodDonors");
  const [rows, total] = await Promise.all([
    col.find(filter).sort({ createdAt: -1 }).skip((page - 1) * PAGE).limit(PAGE).toArray(),
    col.countDocuments(filter),
  ]);
  const qs = (n: number) => `/admin/blood-donors?${new URLSearchParams({ view, q, group, status, page: String(n) })}`;

  return (
    <div className="grid gap-6">
      <PageHeader title="Blood donation" intro="Donors, urgent blood requests and camp requests from the website's blood donation page. Private; call donors only for real needs." />
      {tabs}
      <details className="rounded-2xl border border-rule bg-white p-5 shadow-sm">
        <summary className="cursor-pointer font-bold text-green">+ Add a donor</summary>
        <div className="mt-5"><DonorForm submit={addDonor} success="Donor added. They now appear in the public donor list on the website." /></div>
      </details>
      <Form id="list" action="/admin/blood-donors" scroll={false} className="scroll-mt-24 flex flex-wrap items-center gap-2">
        <label className="sr-only" htmlFor="q">Search</label>
        <input id="q" name="q" defaultValue={q} placeholder="Search name, city, phone or CNIC" className={`${inputClass} max-w-xs`} />
        <label className="sr-only" htmlFor="group">Blood group</label>
        <select id="group" name="group" defaultValue={group} className={`${inputClass} w-auto!`}>
          <option value="">All blood groups</option>
          {bloodGroups.map((g) => <option key={g}>{g}</option>)}
        </select>
        <label className="sr-only" htmlFor="status">Eligibility</label>
        <select id="status" name="status" defaultValue={status} className={`${inputClass} w-auto!`}>
          <option value="">All donors</option>
          <option value="eligible">Eligible to donate</option>
          <option value="recent">Recently donated / not yet eligible</option>
        </select>
        <button className="rounded-xl bg-navy px-5 py-2 text-sm font-bold text-white shadow-sm transition hover:bg-ink">Apply</button>
      </Form>
      <div className="overflow-x-auto rounded-2xl border border-rule bg-white shadow-sm">
        <table className="w-full text-left text-sm">
          <thead className="bg-paper text-xs uppercase text-muted">
            <tr><th className="px-4 py-3">Name</th><th className="px-4 py-3">Group</th><th className="px-4 py-3">Eligibility</th><th className="px-4 py-3">Phone</th><th className="px-4 py-3">City / Town</th><th className="px-4 py-3">Age</th><th className="px-4 py-3">CNIC</th><th className="px-4 py-3">Registered</th><th className="px-4 py-3">Actions</th></tr>
          </thead>
          <tbody className="divide-y divide-rule">
            {rows.length === 0 && <tr><td colSpan={9} className="px-4 py-10 text-center text-muted">{q || group || status ? "No donors match these filters." : "No donors yet."}</td></tr>}
            {rows.map((r) => (
              <tr key={String(r._id)}>
                <td className="px-4 py-3 font-semibold">{r.name}<span className="block text-xs font-normal text-muted">{r.address}</span></td>
                <td className="px-4 py-3 font-extrabold text-red">{r.bloodGroup}</td>
                <td className="px-4 py-3">
                  <Badge value={isEligible(r.lastDonated) ? "eligible" : "recently donated"} />
                  <span className="mt-1 block text-xs text-muted">{r.lastDonated ? `Last donated ${day(r.lastDonated)}` : "No donation recorded"}</span>
                  {!isEligible(r.lastDonated) && <span className="block text-xs text-muted">Eligible from {day(eligibleFrom(r.lastDonated))}</span>}
                </td>
                <td className="px-4 py-3"><a href={`tel:${r.phone}`} className="text-green hover:underline">{r.phone}</a></td>
                <td className="px-4 py-3">{r.city}{r.town && ` / ${r.town}`}</td>
                <td className="px-4 py-3">{r.age}</td>
                <td className="px-4 py-3">{r.cnic.replace(/^(\d{5})(\d{7})(\d)$/, "$1-$2-$3")}</td>
                <td className="px-4 py-3 text-muted">{r.createdAt.toLocaleDateString("en-PK")}</td>
                <td className="px-4 py-3">
                  <div className="flex items-start gap-2">
                    <Link href={`/admin/blood-donors/${r._id}`} className="rounded-lg border border-green px-3 py-1.5 text-xs font-bold text-green hover:bg-mint">Edit</Link>
                    <DeleteButton small action={deleteDonor.bind(null, String(r._id))} what="donor" />
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Pagination page={page} pages={Math.max(1, Math.ceil(total / PAGE))} total={total} href={qs} />
    </div>
  );
}

async function Requests({ type, page, tabs }: { type: "camp" | "patient"; page: number; tabs: React.ReactNode }) {
  const col = (await db()).collection("bloodRequests");
  const [rows, total] = await Promise.all([
    col.find({ type }).sort({ status: -1, createdAt: -1 }).skip((page - 1) * PAGE).limit(PAGE).toArray(),
    col.countDocuments({ type }),
  ]);
  return (
    <div className="grid gap-6">
      <PageHeader title="Blood donation" intro={type === "patient" ? "Urgent blood requests for patients. Call back quickly, then mark them handled." : "Institutions asking to host a blood camp."} />
      {tabs}
      <ul id="list" className="grid scroll-mt-24 gap-3">
        {rows.length === 0 && <li className="rounded-2xl border border-rule bg-white px-4 py-10 text-center text-muted">No requests yet.</li>}
        {rows.map((r) => (
          <li key={String(r._id)} className="flex flex-wrap items-start justify-between gap-4 rounded-2xl border border-rule bg-white p-5 shadow-sm">
            <div className="grid gap-1 text-sm">
              {type === "patient" ? (
                <p className="text-base font-bold"><span className="text-red">{r.bloodGroup}</span> · {r.units} bag{r.units > 1 && "s"} for {r.patientName}</p>
              ) : (
                <p className="text-base font-bold">{r.institution} · about {r.donors} donors</p>
              )}
              <p>{type === "patient" ? `${r.hospital}, ${r.city}` : `${r.city} · preferred ${r.date.toLocaleDateString("en-PK")}`}</p>
              <p>{r.name} · <a href={`tel:${r.phone}`} className="text-green hover:underline">{r.phone}</a></p>
              {r.note && <p className="text-muted">{r.note}</p>}
              <p className="text-xs text-muted">{r.createdAt.toLocaleString("en-PK")}</p>
            </div>
            <div className="flex items-center gap-3">
              <Badge value={r.status === "new" ? "new" : "resolved"} />
              {r.status === "new" && (
                <form action={markHandled.bind(null, String(r._id))}>
                  <button className="rounded-xl bg-green px-4 py-2 text-sm font-bold text-white hover:bg-green-dark">Mark handled</button>
                </form>
              )}
              <DeleteButton small action={deleteRequest.bind(null, String(r._id))} what="request" />
            </div>
          </li>
        ))}
      </ul>
      <Pagination page={page} pages={Math.max(1, Math.ceil(total / PAGE))} total={total} href={(n) => `/admin/blood-donors?view=${type}&page=${n}`} />
    </div>
  );
}
