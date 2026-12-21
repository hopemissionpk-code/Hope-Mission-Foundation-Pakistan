"use client";

import { askFirst } from "@/components/ConfirmPopup";
import { useState } from "react";
import { Field, inputClass } from "../ui";
import { decideRequest } from "./actions";
import { useKeptForm } from "../useKeptForm";

export default function DecisionForm({ id }: { id: string }) {
  const { state, pending, form } = useKeptForm(decideRequest.bind(null, id));
  const [choice, setChoice] = useState("under_review");
  return (
    <form {...form} className="mt-4 grid gap-3 border-t border-rule pt-4">
      <Field label="Decision">
        <select name="status" value={choice} onChange={(e) => setChoice(e.target.value)} className={inputClass}>
          <option value="under_review">Mark under review</option>
          <option value="approved">Approve</option>
          <option value="rejected">Reject</option>
        </select>
      </Field>
      <Field label={choice === "rejected" ? "Reason (required)" : "Notes (optional)"}>
        <textarea name="reason" rows={2} maxLength={500} required={choice === "rejected"} className={inputClass} />
      </Field>
      <button
        disabled={pending}
        onClick={(e) => { if (choice !== "under_review") askFirst(e, choice === "approved" ? "Approve this chapter request? Its chapter will appear on the website with the applicant as President." : "Reject this chapter request?", choice === "rejected"); }}
        className="rounded-xl bg-green px-4 py-2 text-sm font-bold text-white shadow-md shadow-green/20 transition hover:bg-green-dark disabled:opacity-60"
      >
        {pending ? "Saving…" : "Save decision"}
      </button>
      {state?.error && <p role="alert" className="text-sm font-semibold text-red">{state.error}</p>}
      {state?.ok && <p role="status" className="text-sm font-semibold text-green">{state.ok}</p>}
    </form>
  );
}
