"use client";

import { useActionState } from "react";
import { Field, inputClass } from "../../ui";
import { updateMessage } from "../actions";

const statuses = { new: "New", in_progress: "In progress", resolved: "Resolved", spam: "Spam" };

export default function MessageForm({ id, status, assignedTo, admins }: { id: string; status: string; assignedTo: string; admins: { id: string; name: string }[] }) {
  const [state, action, pending] = useActionState(updateMessage.bind(null, id), undefined);
  return (
    <form action={action} className="grid gap-3 rounded-2xl border border-rule bg-white shadow-sm p-5">
      <h2 className="font-bold">Handle message</h2>
      <Field label="Status">
        <select name="status" defaultValue={status} className={inputClass}>
          {Object.entries(statuses).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
      </Field>
      <Field label="Responsible admin">
        <select name="assignedTo" defaultValue={assignedTo} className={inputClass}>
          <option value="">Unassigned</option>
          {admins.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
        </select>
      </Field>
      <Field label="Add a private note"><textarea name="note" rows={3} maxLength={2000} className={inputClass} /></Field>
      <label className="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" name="read" value="false" className="h-4 w-4 accent-green" /> Mark as unread</label>
      <button disabled={pending} className="rounded-xl bg-green px-4 py-2 text-sm font-bold text-white shadow-md shadow-green/20 transition hover:bg-green-dark disabled:opacity-60">{pending ? "Saving…" : "Save"}</button>
      {state?.error && <p role="alert" className="text-sm font-semibold text-red">{state.error}</p>}
      {state?.ok && <p role="status" className="text-sm font-semibold text-green">{state.ok}</p>}
    </form>
  );
}
