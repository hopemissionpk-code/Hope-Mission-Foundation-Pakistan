import Link from "next/link";
import { notFound } from "next/navigation";
import { ObjectId } from "mongodb";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth/session";
import { Badge, History, PageHeader } from "../../ui";
import { statusLabels } from "../../applications/filters";
import DeleteButton from "../../DeleteButton";
import { deleteRequest } from "../actions";
import DecisionForm from "../DecisionForm";

export const instant = false;
export const metadata = { title: "Chapter request" };

export default async function ChapterRequestPage({ params }: PageProps<"/admin/chapter-requests/[id]">) {
  await requireAdmin("chapters.approve");
  const { id } = await params;
  if (!ObjectId.isValid(id)) notFound();
  const d = await db();
  const [r, history] = await Promise.all([
    d.collection("chapterRequests").findOne({ _id: new ObjectId(id) }),
    d.collection("auditLogs").find({ target: `chapterRequest:${id}` }).sort({ at: -1 }).limit(30).toArray(),
  ]);
  if (!r) notFound();

  const open = r.status === "pending" || r.status === "under_review";
  const rows: [string, unknown][] = [
    ["Email", r.email], ["Phone", r.phone], ["City", `${r.city}, ${r.province}`], ["Profession", r.profession],
    ["Team size", r.teamSize], ["Plan", r.plan],
    ["Sent", r.createdAt.toLocaleString("en-PK")], ["Consent given", r.consentAt?.toLocaleString("en-PK")],
    ["Decision", r.reviewedAt && `${statusLabels[r.status]} by ${r.reviewedByEmail} on ${r.reviewedAt.toLocaleString("en-PK")}`],
    ["Reason / notes", r.decisionReason],
  ];

  return (
    <div className="grid gap-6">
      <PageHeader title={r.name} intro={`Chapter request for ${r.city}`} />
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_22rem]">
        <dl className="grid gap-x-6 gap-y-3 rounded-2xl border border-rule bg-white shadow-sm p-5 text-sm sm:grid-cols-[10rem_1fr]">
          {rows.filter(([, v]) => v).map(([k, v]) => (
            <div key={k} className="contents"><dt className="font-semibold text-muted">{k}</dt><dd className="whitespace-pre-line break-words">{String(v)}</dd></div>
          ))}
        </dl>
        <section className="content-start rounded-2xl border border-rule bg-white shadow-sm p-5">
          <h2 className="font-bold">Status</h2>
          <p className="mt-2"><Badge value={statusLabels[r.status].toLowerCase()} /></p>
          {open && <DecisionForm id={id} />}
          {r.status === "approved" && !r.chapterId && <p className="mt-4 text-sm text-muted">No chapter is linked to this request. If {r.city} already has an active chapter, tick “Allow another active chapter in this city” when you create this one.</p>}
          {r.status === "approved" && (
            <Link href={r.chapterId ? `/admin/chapters/${r.chapterId}` : `/admin/chapters/new?from=${id}`} className="mt-4 block rounded-lg bg-green px-4 py-2 text-center text-sm font-bold text-white hover:bg-green-dark">{r.chapterId ? "Open the chapter →" : "Create chapter from this request →"}</Link>
          )}
          <div className="mt-4 border-t border-rule pt-4"><DeleteButton action={deleteRequest.bind(null, id)} what="request" warning="A chapter already created from it is kept." /></div>
        </section>
      </div>
      <History rows={history as never} />
    </div>
  );
}
