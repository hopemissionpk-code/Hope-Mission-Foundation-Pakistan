"use client";

import CitySelect from "@/components/CitySelect";
import { askFirst } from "@/components/ConfirmPopup";
import { useState, useTransition } from "react";
import { Field, inputClass } from "../ui";
import { decide, editRecord, setActive, type ActionState } from "./actions";
import { useKeptForm } from "../useKeptForm";

type Kind = "member" | "volunteer";

function Feedback({ state }: { state: ActionState }) {
  if (state?.error) return <p role="alert" className="text-sm font-semibold text-red">{state.error}</p>;
  if (state?.ok) return <p role="status" className="text-sm font-semibold text-green">{state.ok}</p>;
  return null;
}

export function DecisionForm({ kind, id, canApprove }: { kind: Kind; id: string; canApprove: boolean }) {
  const { state, pending, form } = useKeptForm(decide.bind(null, kind, id));
  // The clicked button's value is the decision; the note box is only required when rejecting.
  const [rejecting, setRejecting] = useState(false);
  const btn = "flex-1 rounded-xl px-4 py-2.5 text-sm font-bold shadow-sm transition disabled:opacity-60";
  return (
    <form {...form} className="mt-4 grid gap-3 border-t border-rule pt-4">
      <Field label={rejecting ? "Reason for rejection (required)" : "Notes (optional)"}>
        <textarea name="reason" rows={2} maxLength={500} required={rejecting} className={inputClass} />
      </Field>
      <div className="flex flex-wrap gap-2">
        {canApprove && (
          <button name="status" value="approved" disabled={pending} onClick={(e) => { setRejecting(false); askFirst(e, "Approve this application?"); }} className={`${btn} bg-green text-white hover:bg-green-dark`}>
            ✓ Approve
          </button>
        )}
        <button name="status" value="rejected" disabled={pending} onClick={(e) => {
          const box = e.currentTarget.form?.elements.namedItem("reason") as HTMLTextAreaElement | null;
          setRejecting(true);
          if ((box?.value.trim().length ?? 0) < 5) { e.preventDefault(); box?.focus(); }
          else askFirst(e, "Reject this application?", true);
        }} className={`${btn} border border-red bg-white text-red hover:bg-red/5`}>
          ✕ Reject
        </button>
      </div>
      <button name="status" value="under_review" disabled={pending} onClick={() => setRejecting(false)} className="text-sm font-semibold text-muted hover:text-ink">
        {pending ? "Saving…" : "Mark as under review"}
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
  const { state, pending, form } = useKeptForm(editRecord.bind(null, kind, id));
  return (
    <form {...form} className="grid gap-3 rounded-2xl border border-rule bg-white shadow-sm p-5">
      <h2 className="font-bold">Edit record</h2>
      <Field label="Full name"><input name="name" required minLength={2} maxLength={80} defaultValue={values.name} className={inputClass} /></Field>
      <Field label="Phone"><input name="phone" required defaultValue={values.phone} className={inputClass} /></Field>
      <Field label="Email"><input name="email" type="email" required defaultValue={values.email} className={inputClass} /></Field>
      <Field label="City"><CitySelect name="city" required defaultValue={values.city} className={inputClass} /></Field>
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

// One-click approve from the list, for applications still waiting; reject still needs the detail page (a reason).
export function QuickApprove({ kind, id, href, canApprove }: { kind: Kind; id: string; href: string; canApprove: boolean }) {
  const { pending, form } = useKeptForm(decide.bind(null, kind, id));
  return (
    <form {...form} className="relative z-10 ml-2 inline-flex items-center gap-2">
      {canApprove && (
        <button name="status" value="approved" disabled={pending} onClick={(e) => askFirst(e, "Approve this application?")}
          className="rounded-lg bg-green px-3 py-1 text-xs font-bold text-white shadow-sm transition hover:bg-green-dark disabled:opacity-60">
          {pending ? "…" : "✓ Approve"}
        </button>
      )}
      <a href={href} className="text-xs font-bold text-green hover:underline">Review →</a>
    </form>
  );
}

