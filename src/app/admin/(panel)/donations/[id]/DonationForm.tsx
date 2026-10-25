"use client";

import { useActionState } from "react";
import { Field, inputClass } from "../../ui";
import { updateDonation } from "../actions";

const statuses = { pending: "Awaiting confirmation", verified: "Verified: payment received", rejected: "Rejected: payment not found" };

export default function DonationForm({ id, status }: { id: string; status: string }) {
  const [state, action, pending] = useActionState(updateDonation.bind(null, id), undefined);
  return (
    <form action={action} className="grid gap-3 rounded-2xl border border-rule bg-white shadow-sm p-5">
      <h2 className="font-bold">Confirm payment</h2>
      <p className="text-sm text-muted">Check the amount reached the account before verifying. The donor&rsquo;s receipt shows this status.</p>
      <Field label="Status">
        <select name="status" defaultValue={status} className={inputClass}>
          {Object.entries(statuses).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
      </Field>
      <Field label="Add a private note"><textarea name="note" rows={3} maxLength={2000} className={inputClass} /></Field>
      <button disabled={pending} className="rounded-xl bg-green px-4 py-2 text-sm font-bold text-white shadow-md shadow-green/20 transition hover:bg-green-dark disabled:opacity-60">{pending ? "Saving…" : "Save"}</button>
      {state?.error && <p role="alert" className="text-sm font-semibold text-red">{state.error}</p>}
      {state?.ok && <p role="status" className="text-sm font-semibold text-green">{state.ok}</p>}
    </form>
  );
}
