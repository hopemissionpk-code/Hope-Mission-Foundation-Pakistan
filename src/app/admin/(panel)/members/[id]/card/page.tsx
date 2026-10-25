import Image from "next/image";
import { notFound } from "next/navigation";
import { ObjectId } from "mongodb";
import { db } from "@/lib/db";
import { chapterScope, requireAdmin } from "@/lib/auth/session";
import PrintButton from "./PrintButton";

export const instant = false;
export const metadata = { title: "Membership card" };

export default async function CardPage({ params }: PageProps<"/admin/members/[id]/card">) {
  const me = await requireAdmin("members.manage");
  const { id } = await params;
  if (!ObjectId.isValid(id)) notFound();
  const d = await db();
  const m = await d.collection("applications").findOne({ _id: new ObjectId(id), kind: "member", status: "approved", ...chapterScope(me) });
  if (!m?.memberId) notFound();
  const chapter = m.chapterId ? await d.collection("chapters").findOne({ _id: m.chapterId }, { projection: { name: 1 } }) : null;

  return (
    <div className="grid grid-cols-1 justify-items-start gap-6">
      <PrintButton />
      {/* Credit-card proportions; print CSS in globals.css hides the admin chrome */}
      <article id="member-card" className="w-[85.6mm] max-w-full overflow-hidden rounded-xl border border-rule bg-white text-ink shadow-lg print:shadow-none">
        <header className="flex items-center gap-2 bg-green-dark px-4 py-2.5 text-white">
          <Image src="/logo.png" alt="" width={28} height={28} className="rounded-full bg-white" />
          <span className="text-xs font-bold leading-tight">Hope Mission Foundation Pakistan<br /><span className="font-normal text-lime">Membership card</span></span>
        </header>
        <div className="grid gap-1 px-4 py-3 text-xs">
          <p className="text-base font-extrabold">{m.name}</p>
          <p className="font-mono text-sm font-bold text-green">{m.memberId}</p>
          <p>{m.department}{chapter ? ` · ${chapter.name}` : ""}</p>
          <p className="text-muted">
            Member since {(m.activeSince ?? m.reviewedAt).toLocaleDateString("en-PK", { month: "short", year: "numeric" })}
            {m.expiresAt && ` · Valid until ${m.expiresAt.toLocaleDateString("en-PK", { month: "short", year: "numeric" })}`}
          </p>
          {!m.active && <p className="font-bold text-red">INACTIVE</p>}
        </div>
      </article>
    </div>
  );
}
