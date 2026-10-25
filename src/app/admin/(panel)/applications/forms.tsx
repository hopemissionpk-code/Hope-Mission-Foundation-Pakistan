"use client";

import { useActionState, useState, useTransition } from "react";
import { Field, inputClass } from "../ui";
import { decide, editRecord, setActive, type ActionState } from "./actions";

type Kind = "member" | "volunteer";

function Feedback({ state }: { state: ActionState }) {
  if (state?.error) return <p role="alert" className="text-sm font-semibold text-red">{state.error}</p>;
  if (state?.ok) return <p role="status" className="text-sm font-semibold text-green">{state.ok}</p>;
  return null;
}

export function DecisionForm({ kind, id, canApprove }: { kind: Kind; id: string; canApprove: boolean }) {
  const [state, action, pending] = useActionState(decide.bind(null, kind, id), undefined);
  const [choice, setChoice] = useState("under_review");
  return (
    <form action={action} className="mt-4 grid gap-3 border-t border-rule pt-4">
      <Field label="Decision">
        <select name="status" value={choice} onChange={(e) => setChoice(e.target.value)} className={inputClass}>
          <option value="under_review">Mark under review</option>
          {canApprove && <option value="approved">Approve</option>}
          <option value="rejected">Reject</option>
        </select>
      </Field>
      <Field label={choice === "rejected" ? "Reason (required)" : "Notes (optional)"}>
        <textarea name="reason" rows={2} maxLength={500} required={choice === "rejected"} className={inputClass} />
      </Field>
      <button
        disabled={pending}
        onClick={(e) => { if (choice !== "under_review" && !confirm(`${choice === "approved" ? "Approve" : "Reject"} this application?`)) e.preventDefault(); }}
        className="rounded-xl bg-green px-4 py-2 text-sm font-bold text-white shadow-md shadow-green/20 transition hover:bg-green-dark disabled:opacity-60"
      >
        {pending ? "Saving…" : "Save decision"}
      </button>
      {!canApprove && <p className="text-xs text-muted">Membership approval is done by central admins.</p>}
      <Feedback state={state} />
    </form>
  );
}

export function ActiveToggle({ kind, id, active }: { kind: Kind; id: string; active: boolean }) {
  const [pending, start] = useTransition();
  return (
    <button
      disabled={pending}
      onClick={() => start(() => setActive(kind, id, !active))}
      className={`mt-4 w-full rounded-lg border px-4 py-2 text-sm font-bold disabled:opacity-60 ${active ? "border-red text-red hover:bg-red/5" : "border-green text-green hover:bg-mint"}`}
    >
      {pending ? "Saving…" : active ? "Mark inactive" : "Mark active"}
    </button>
  );
}

export function EditForm({ kind, id, values, chapters, departments }: { kind: Kind; id: string; values: Record<string, string>; chapters: { id: string; name: string }[]; departments: string[] }) {
  const [state, action, pending] = useActionState(editRecord.bind(null, kind, id), undefined);
  return (
    <form action={action} className="grid gap-3 rounded-2xl border border-rule bg-white shadow-sm p-5">
      <h2 className="font-bold">Edit record</h2>
      <Field label="Phone"><input name="phone" required defaultValue={values.phone} className={inputClass} /></Field>
      <Field label="Email"><input name="email" type="email" required defaultValue={values.email} className={inputClass} /></Field>
      <Field label="City"><input name="city" required defaultValue={values.city} className={inputClass} /></Field>
      <Field label="Department">
        <select name="department" defaultValue={values.department} className={inputClass}>{departments.map((d) => <option key={d}>{d}</option>)}</select>
      </Field>
      <Field label="Assigned chapter">
        <select name="chapterId" defaultValue={values.chapterId} className={inputClass}>
          <option value="">Not assigned</option>
          {chapters.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </Field>
      {kind === "member" && <Field label="Membership expiry (optional)"><input name="expiresAt" type="date" defaultValue={values.expiresAt} className={inputClass} /></Field>}
      <button disabled={pending} className="rounded-lg border border-green px-4 py-2 text-sm font-bold text-green hover:bg-mint disabled:opacity-60">{pending ? "Saving…" : "Save changes"}</button>
      <Feedback state={state} />
    </form>
  );
}
