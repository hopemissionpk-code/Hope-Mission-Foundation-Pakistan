import { notFound } from "next/navigation";
import { ObjectId } from "mongodb";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth/session";
import { can } from "@/lib/auth/roles";
import { waNumber } from "@/lib/form-rules";
import { Badge, History, PageHeader } from "../../ui";
import DeleteButton from "../../DeleteButton";
import { deleteDonation } from "../actions";
import DonationForm from "./DonationForm";

export const instant = false;
export const metadata = { title: "Donation" };

export default async function DonationPage({ params }: PageProps<"/admin/donations/[id]">) {
  const me = await requireAdmin("donations.view");
  const { id } = await params;
  if (!ObjectId.isValid(id)) notFound();
  const d = await db();
  const [r, history] = await Promise.all([
    d.collection("donations").findOne({ _id: new ObjectId(id) }),
    d.collection<{ at: Date; actorEmail: string; action: string }>("auditLogs").find({ target: `donation:${id}` }).sort({ at: -1 }).limit(20).toArray(),
  ]);
  if (!r) notFound();
  const rows: [string, React.ReactNode][] = [
    ["Amount", <span key="a" className="font-extrabold tabular-nums">PKR {r.amount.toLocaleString("en-PK")}</span>],
    ["Project", r.projectTitle],
    ["Donor", r.name],
    ["WhatsApp", <a key="w" href={`https://wa.me/${waNumber(r.whatsapp)}`} target="_blank" rel="noopener noreferrer" className="text-green hover:underline">{r.whatsapp}</a>],
    ["Sent via", r.method],
    ["Transaction ID", r.reference ?? "—"],
    ["Recorded", r.createdAt.toLocaleString("en-PK", { timeZone: "Asia/Karachi" })],
    ...(r.verifiedAt ? [["Verified", `${r.verifiedAt.toLocaleString("en-PK", { timeZone: "Asia/Karachi" })} by ${r.verifiedBy}`] as [string, string]] : []),
  ];

  return (
    <div className="grid gap-6">
      <PageHeader title={`Receipt ${r.receiptNo}`} intro={`${r.name} · ${r.projectTitle}`} />
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="grid content-start gap-4">
          <section className="rounded-2xl border border-rule bg-white shadow-sm p-5">
            <div className="flex items-center justify-between gap-4">
              <Badge value={r.status} />
              <a href={`/donate/receipt/${r.token}`} target="_blank" rel="noopener noreferrer" className="text-sm font-semibold text-green hover:underline">Open donor receipt ↗</a>
            </div>
            <dl className="mt-4 grid gap-x-6 gap-y-2 text-sm sm:grid-cols-[8rem_1fr]">
              {rows.map(([label, value]) => (
                <div key={label} className="contents"><dt className="font-semibold text-muted">{label}</dt><dd>{value}</dd></div>
              ))}
            </dl>
          </section>
          <section className="rounded-2xl border border-rule bg-white shadow-sm p-5">
            <h2 className="font-bold">Internal notes</h2>
            {(r.notes ?? []).length === 0 ? <p className="mt-2 text-sm text-muted">No notes yet.</p> : (
              <ul className="mt-3 grid gap-3 text-sm">
                {r.notes.map((n: { text: string; by: string; at: Date }, i: number) => (
                  <li key={i} className="rounded-lg bg-paper p-3"><p className="whitespace-pre-wrap">{n.text}</p><p className="mt-1 text-xs text-muted">{n.by} · {n.at.toLocaleString("en-PK")}</p></li>
                ))}
              </ul>
            )}
          </section>
          <History rows={history} />
        </div>
        <div className="grid content-start gap-4">
          {can(me.role, "donations.verify")
            ? <DonationForm id={id} status={r.status} />
            : <p className="rounded-2xl border border-rule bg-white shadow-sm p-5 text-sm text-muted">Only the finance team can confirm donations.</p>}
          {can(me.role, "donations.verify") && (r.status === "verified"
            ? <p className="text-sm text-muted">Verified donations can&rsquo;t be deleted. Change the status first.</p>
            : <DeleteButton action={deleteDonation.bind(null, id)} what="donation" warning="The donor's receipt link will stop working." />)}
        </div>
      </div>
    </div>
  );
}
