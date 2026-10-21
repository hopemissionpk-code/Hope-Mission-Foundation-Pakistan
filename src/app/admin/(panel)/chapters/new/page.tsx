import { requireAdmin } from "@/lib/auth/session";
import { can } from "@/lib/auth/roles";
import { PageHeader } from "../../ui";
import { createChapter } from "../actions";
import ChapterForm from "../ChapterForm";

export const instant = false;
export const metadata = { title: "New chapter" };

export default async function NewChapterPage() {
  const me = await requireAdmin("chapters.approve");
  return (
    <div className="grid gap-6">
      <PageHeader title="New chapter" />
      <ChapterForm action={createChapter} submitLabel="Create chapter" canException={can(me.role, "settings.manage")} />
    </div>
  );
}
