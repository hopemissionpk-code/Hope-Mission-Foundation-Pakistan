import { ObjectId } from "mongodb";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth/session";
import { can } from "@/lib/auth/roles";
import { PageHeader } from "../../ui";
import { createChapter } from "../actions";
import ChapterForm from "../ChapterForm";

export const instant = false;
export const metadata = { title: "New chapter" };

export default async function NewChapterPage({ searchParams }: PageProps<"/admin/chapters/new">) {
  const me = await requireAdmin("chapters.approve");
  // ?from=<request id> prefills the form from an approved chapter request.
  const { from } = await searchParams;
  const r = typeof from === "string" && ObjectId.isValid(from) ? await (await db()).collection("chapterRequests").findOne({ _id: new ObjectId(from), status: "approved" }) : null;
  const values = r ? { name: `Hope Mission ${r.city}`, city: r.city, province: r.province, phone: r.phone, email: r.email, leadership: [{ position: "President", name: r.name, phone: r.phone }] } : undefined;
  return (
    <div className="grid gap-6">
      <PageHeader title="New chapter" />
      <ChapterForm action={createChapter} values={values} submitLabel="Create chapter" canException={can(me.role, "settings.manage")} />
    </div>
  );
}
