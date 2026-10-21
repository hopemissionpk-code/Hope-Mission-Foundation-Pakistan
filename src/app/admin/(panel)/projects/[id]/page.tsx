import { notFound } from "next/navigation";
import { ObjectId } from "mongodb";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth/session";
import { History, PageHeader } from "../../ui";
import { deleteProject, updateProject } from "../actions";
import ProjectForm from "../ProjectForm";

export const instant = false;
export const metadata = { title: "Edit project" };

const day = (d?: Date) => d?.toISOString().slice(0, 10);

export default async function EditProjectPage({ params, searchParams }: PageProps<"/admin/projects/[id]">) {
  await requireAdmin("projects.manage");
  const { id } = await params;
  if (!ObjectId.isValid(id)) notFound();
  const d = await db();
  const [p, history, saved] = await Promise.all([
    d.collection("projects").findOne({ _id: new ObjectId(id) }),
    d.collection("auditLogs").find({ target: `project:${id}` }).sort({ at: -1 }).limit(20).toArray(),
    searchParams.then((s) => s.saved === "1"),
  ]);
  if (!p) notFound();

  return (
    <div className="grid gap-6">
      <PageHeader title={p.title} intro="Changes appear on the website as soon as you save a published project." />
      {saved && <p role="status" className="rounded-lg bg-mint px-4 py-3 text-sm font-semibold text-green">Saved.</p>}
      <ProjectForm
        action={updateProject.bind(null, id)}
        submitLabel="Save changes"
        values={{
          // Only plain fields: ObjectId/Date values can't cross into a client component.
          title: p.title, slug: p.slug, summary: p.summary, description: p.description, department: p.department,
          city: p.city, location: p.location, status: p.status, coverImage: p.coverImage, featured: p.featured, published: p.published,
          objectives: p.objectives?.join("\n"),
          videoLinks: p.videoLinks?.join("\n"),
          startDate: day(p.startDate),
          endDate: day(p.endDate),
          targetBeneficiaries: p.targetBeneficiaries?.toString(),
          actualBeneficiaries: p.actualBeneficiaries?.toString(),
          budget: p.budget?.toString(),
        }}
      />
      <History rows={history as never} />
      {!p.published && (
        <form action={deleteProject.bind(null, id)} className="rounded-xl border border-red/30 bg-white p-5">
          <h2 className="font-bold text-red">Delete draft</h2>
          <p className="mt-1 text-sm text-muted">Only unpublished projects without donations can be deleted. Otherwise set the status to Archived.</p>
          <button className="mt-3 rounded-lg border border-red px-4 py-2 text-sm font-bold text-red hover:bg-red hover:text-white">Delete permanently</button>
        </form>
      )}
    </div>
  );
}
