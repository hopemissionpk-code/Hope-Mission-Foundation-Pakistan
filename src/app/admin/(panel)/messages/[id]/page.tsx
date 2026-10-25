import { notFound } from "next/navigation";
import { ObjectId } from "mongodb";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth/session";
import { can } from "@/lib/auth/roles";
import { PageHeader } from "../../ui";
import { deleteSpam } from "../actions";
import MessageForm from "./MessageForm";

export const instant = false;
export const metadata = { title: "Message" };

export default async function MessagePage({ params }: PageProps<"/admin/messages/[id]">) {
  await requireAdmin("messages.manage");
  const { id } = await params;
  if (!ObjectId.isValid(id)) notFound();
  const d = await db();
  // Opening a message marks it read; nothing else changes on view.
  const m = await d.collection("messages").findOneAndUpdate({ _id: new ObjectId(id) }, { $set: { read: true } }, { returnDocument: "after" });
  if (!m) notFound();
  const admins = (await d.collection("admins").find({ active: true }, { projection: { name: 1, role: 1 } }).sort({ name: 1 }).toArray())
    .filter((a) => can(a.role, "messages.manage"))
    .map((a) => ({ id: String(a._id), name: a.name as string }));

  return (
    <div className="grid gap-6">
      <PageHeader title={m.topic} intro={`From ${m.name} · ${m.createdAt.toLocaleString("en-PK")}`} />
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="grid content-start gap-4">
          <section className="rounded-2xl border border-rule bg-white shadow-sm p-5">
            <dl className="grid gap-x-6 gap-y-2 text-sm sm:grid-cols-[6rem_1fr]">
              <dt className="font-semibold text-muted">Email</dt><dd><a href={`mailto:${m.email}`} className="text-green hover:underline">{m.email}</a></dd>
              {m.phone && <><dt className="font-semibold text-muted">Phone</dt><dd><a href={`tel:${m.phone}`} className="text-green hover:underline">{m.phone}</a></dd></>}
              {m.city && <><dt className="font-semibold text-muted">City</dt><dd>{m.city}</dd></>}
            </dl>
            <p className="mt-4 whitespace-pre-wrap border-t border-rule pt-4">{m.message}</p>
          </section>
          <section className="rounded-2xl border border-rule bg-white shadow-sm p-5">
            <h2 className="font-bold">Internal notes</h2>
            {(m.notes ?? []).length === 0 ? <p className="mt-2 text-sm text-muted">No notes yet.</p> : (
              <ul className="mt-3 grid gap-3 text-sm">
                {m.notes.map((n: { text: string; by: string; at: Date }, i: number) => (
                  <li key={i} className="rounded-lg bg-paper p-3"><p className="whitespace-pre-wrap">{n.text}</p><p className="mt-1 text-xs text-muted">{n.by} · {n.at.toLocaleString("en-PK")}</p></li>
                ))}
              </ul>
            )}
          </section>
        </div>
        <div className="grid content-start gap-4">
          <MessageForm id={id} status={m.status} assignedTo={m.assignedTo ? String(m.assignedTo) : ""} admins={admins} />
          {m.status === "spam" && (
            <form action={deleteSpam.bind(null, id)}>
              <button className="w-full rounded-lg border border-red px-4 py-2 text-sm font-bold text-red hover:bg-red hover:text-white">Delete spam permanently</button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
