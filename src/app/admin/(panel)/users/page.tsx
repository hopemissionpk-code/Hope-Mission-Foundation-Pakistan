import { db } from "@/lib/db";
import { requireAdmin, type Admin } from "@/lib/auth/session";
import { roleLabels, roles } from "@/lib/auth/roles";
import DeleteButton from "../DeleteButton";
import { deleteAdmin, updateAdmin } from "./actions";
import CreateAdminForm from "./CreateAdminForm";
import { adminSecretsProjection } from "@/lib/auth/mfa";

// Every admin page reads the session per request, so navigation waits on the server.
export const instant = false;
export const metadata = { title: "Admin users" };

export default async function UsersPage() {
  const me = await requireAdmin("admins.manage");
  const d = await db();
  const [admins, chapterDocs] = await Promise.all([
    d.collection<Admin & { lastLoginAt?: Date }>("admins").find({}, { projection: adminSecretsProjection }).sort({ createdAt: 1 }).limit(200).toArray(),
    d.collection("chapters").find({}, { projection: { name: 1 } }).sort({ name: 1 }).limit(500).toArray(),
  ]);
  const chapters = chapterDocs.map((c) => ({ id: String(c._id), name: c.name as string }));

  return (
    <div className="grid gap-8">
      <div>
        <h1 className="text-2xl font-extrabold">Admin users</h1>
        <p className="mt-1 text-muted">Only Super Admins can add people or change roles. Every change is recorded in the audit log.</p>
      </div>

      <section className="rounded-2xl border border-rule bg-white shadow-sm p-5">
        <h2 className="mb-4 font-bold">Add an admin</h2>
        <CreateAdminForm chapters={chapters} />
      </section>

      <div className="overflow-x-auto rounded-2xl border border-rule bg-white shadow-sm">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-rule bg-paper/70 text-[11px] font-bold uppercase tracking-wider text-muted">
            <tr><th className="px-4 py-3">Name</th><th className="px-4 py-3">Email</th><th className="px-4 py-3">Last sign-in</th><th className="px-4 py-3">Role and status</th></tr>
          </thead>
          <tbody className="divide-y divide-rule">
            {admins.map((a) => (
              <tr key={String(a._id)}>
                <td className="px-4 py-3 font-semibold">{a.name}</td>
                <td className="px-4 py-3">{a.email}</td>
                <td className="px-4 py-3 text-muted">{a.lastLoginAt?.toLocaleString("en-PK") ?? "Never"}</td>
                <td className="px-4 py-3">
                  {a._id.equals(me._id) ? (
                    <span className="text-muted">{roleLabels[a.role]} (you)</span>
                  ) : (
                    <div className="flex flex-wrap items-start gap-2">
                    <form action={updateAdmin} className="flex flex-wrap items-center gap-2">
                      <input type="hidden" name="id" value={String(a._id)} />
                      <label className="sr-only" htmlFor={`name-${a._id}`}>Name</label>
                      <input id={`name-${a._id}`} name="name" required minLength={2} maxLength={80} defaultValue={a.name} className="w-40 rounded-lg border border-rule px-2 py-1.5" />
                      <label className="sr-only" htmlFor={`role-${a._id}`}>Role</label>
                      <select id={`role-${a._id}`} name="role" defaultValue={a.role} className="rounded-lg border border-rule px-2 py-1.5">
                        {roles.map((r) => <option key={r} value={r}>{roleLabels[r]}</option>)}
                      </select>
                      <label className="sr-only" htmlFor={`active-${a._id}`}>Status</label>
                      <select id={`active-${a._id}`} name="active" defaultValue={String(a.active)} className="rounded-lg border border-rule px-2 py-1.5">
                        <option value="true">Active</option>
                        <option value="false">Deactivated</option>
                      </select>
                      <label className="sr-only" htmlFor={`chapter-${a._id}`}>Chapter</label>
                      <select id={`chapter-${a._id}`} name="chapterId" defaultValue={a.chapterId ? String(a.chapterId) : ""} className="rounded-lg border border-rule px-2 py-1.5">
                        <option value="">No chapter</option>
                        {chapters.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                      </select>
                      <button className="rounded-lg border border-green px-3 py-1.5 font-semibold text-green hover:bg-mint">Save</button>
                    </form>
                    <DeleteButton small action={deleteAdmin.bind(null, String(a._id))} what="admin account" warning="They are signed out right away and can no longer sign in." />
                    </div>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
