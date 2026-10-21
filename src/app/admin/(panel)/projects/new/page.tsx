import { requireAdmin } from "@/lib/auth/session";
import { PageHeader } from "../../ui";
import { createProject } from "../actions";
import ProjectForm from "../ProjectForm";

export const instant = false;
export const metadata = { title: "New project" };

export default async function NewProjectPage() {
  await requireAdmin("projects.manage");
  return (
    <div className="grid gap-6">
      <PageHeader title="New project" intro="Leave “Published” unticked to save it as a draft." />
      <ProjectForm action={createProject} submitLabel="Create project" />
    </div>
  );
}
