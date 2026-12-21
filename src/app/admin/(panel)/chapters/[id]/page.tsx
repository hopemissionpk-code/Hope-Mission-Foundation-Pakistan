import { notFound } from "next/navigation";
import { ObjectId } from "mongodb";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth/session";
import { can } from "@/lib/auth/roles";
import { History, PageHeader } from "../../ui";
import { updateChapter } from "../actions";
import ChapterForm, { DeleteChapter } from "../ChapterForm";

export const instant = false;
export const metadata = { title: "Edit chapter" };

export default async function EditChapterPage({ params, searchParams }: PageProps<"/admin/chapters/[id]">) {
  const me = await requireAdmin("chapters.manage");
  const { id } = await params;
  if (!ObjectId.isValid(id) || (me.role === "chapter_manager" && String(me.chapterId) !== id)) notFound();
  const d = await db();
  const [c, history, saved] = await Promise.all([
    d.collection("chapters").findOne({ _id: new ObjectId(id) }),
    d.collection("auditLogs").find({ target: `chapter:${id}` }).sort({ at: -1 }).limit(20).toArray(),
    searchParams.then((s) => s.saved === "1"),
  ]);
  if (!c) notFound();

  return (
    <div className="grid gap-6">
      <PageHeader title={c.name} intro={`${c.city}, ${c.province}`} />
      {saved && <p role="status" className="rounded-lg bg-mint px-4 py-3 text-sm font-semibold text-green">Saved.</p>}
      <ChapterForm
        action={updateChapter.bind(null, id)}
        submitLabel="Save changes"
        canException={can(me.role, "settings.manage")}
        values={{
          name: c.name, city: c.city, province: c.province, address: c.address, phone: c.phone, email: c.email, status: c.status,
          establishedAt: c.establishedAt?.toISOString().slice(0, 10), duplicateException: c.duplicateException, published: c.published,
          leadership: c.leadership,
        }}
      />
      {can(me.role, "chapters.approve") && <DeleteChapter id={id} />}
      <History rows={history as never} />
    </div>
  );
}
