import { notFound } from "next/navigation";
import { ObjectId } from "mongodb";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth/session";
import DeleteButton from "../../DeleteButton";
import { History, PageHeader } from "../../ui";
import { deleteProject, updateProject } from "../actions";
import ProjectForm from "../ProjectForm";

export const instant = false;
export const metadata = { title: "Edit project" };

export default async function EditProjectPage({ params }: PageProps<"/admin/projects/[id]">) {
  await requireAdmin("projects.manage");
  const { id } = await params;
  if (!ObjectId.isValid(id)) notFound();
  const d = await db();
  const [p, history] = await Promise.all([
    d.collection("projects").findOne({ _id: new ObjectId(id) }),
    d.collection("auditLogs").find({ target: `project:${id}` }).sort({ at: -1 }).limit(20).toArray(),
  ]);
  if (!p) notFound();

  return (
    <div className="grid gap-6">
      <PageHeader title={p.title} intro="Changes to a published project appear on the website as soon as you save." />
      <ProjectForm
        action={updateProject.bind(null, id)}
        submitLabel="Save changes"
        values={{ title: p.title, summary: p.summary, description: p.description, location: p.location, status: p.status, goal: p.goal?.toString(), raised: p.raised?.toString(), photo: p.photo, published: p.published }}
      />
      <History rows={history as never} />
      <div className="sm:max-w-xs"><DeleteButton action={deleteProject.bind(null, id)} what="project" warning="It leaves the website; its donations and receipts are kept." /></div>
    </div>
  );
}
