import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth/session";
import { assignable } from "@/lib/admin/tasks";
import { PageHeader } from "../../ui";
import { createTask } from "../actions";
import { TaskForm } from "../forms";

export const instant = false;
export const metadata = { title: "New task" };

export default async function NewTaskPage() {
  const me = await requireAdmin("tasks.use");
  const admins = (await assignable(await db(), me)).map((a) => ({ id: String(a._id), name: a.name as string }));
  return (
    <div className="grid gap-6">
      <PageHeader title="New task" intro="The assignee and you will see this task. Central admins see every task." />
      <TaskForm action={createTask} admins={admins} submitLabel="Create task" />
    </div>
  );
}
