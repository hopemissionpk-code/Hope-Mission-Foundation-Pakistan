"use client";

import { PhotoField } from "../PhotoField";
import { Field, inputClass } from "../ui";
import { useKeptForm } from "../useKeptForm";
import type { FormState } from "./actions";

export type ProjectValues = Partial<Record<"title" | "summary" | "description" | "location" | "status" | "goal" | "raised" | "photo", string>> & { published?: boolean };

export default function ProjectForm({ action, values: v = {}, submitLabel }: { action: (s: FormState, f: FormData) => Promise<FormState>; values?: ProjectValues; submitLabel: string }) {
  const { state, pending, form } = useKeptForm(action);
  return (
    <form {...form} className="grid gap-4 rounded-2xl border border-rule bg-white shadow-sm p-5 sm:grid-cols-2">
      <Field label="Title" wide><input name="title" required minLength={3} maxLength={120} defaultValue={v.title} className={inputClass} /></Field>
      <Field label="Short summary" wide hint="Shown on cards and at the top of the project."><textarea name="summary" required minLength={10} maxLength={300} rows={2} defaultValue={v.summary} className={inputClass} /></Field>
      <Field label="Full description" wide hint="Each new line starts a paragraph. Paragraphs after the second open with “Read more”."><textarea name="description" rows={9} maxLength={10000} defaultValue={v.description} className={inputClass} /></Field>
      {/* The key resets the picked file once a new photo has been saved. */}
      <PhotoField key={v.photo} current={v.photo} label="Project photo" hint="Shown wherever the project appears on the website. JPG, PNG or WebP." />
      <Field label="Location" hint="Optional, e.g. Tharparkar, Sindh"><input name="location" maxLength={160} defaultValue={v.location} className={inputClass} /></Field>
      <Field label="Status" hint="Archived projects are hidden from the website.">
        <select name="status" defaultValue={v.status ?? "ongoing"} className={inputClass}>
          <option value="planned">Planned</option><option value="ongoing">Ongoing</option><option value="completed">Completed</option><option value="archived">Archived</option>
        </select>
      </Field>
      <Field label="Fundraising goal (PKR)" hint="Optional. Shown on the home page cards when there are no monthly targets."><input name="goal" type="number" min={0} step={1} defaultValue={v.goal} className={inputClass} /></Field>
      <Field label="Raised so far (PKR)" hint="Blood donation counts its verified donations instead."><input name="raised" type="number" min={0} step={1} defaultValue={v.raised} className={inputClass} /></Field>
      <label className="flex items-center gap-2 text-sm font-semibold text-navy sm:col-span-2"><input type="checkbox" name="published" defaultChecked={v.published ?? true} className="h-4 w-4 accent-green" /> Published on the website</label>
      <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
        <button disabled={pending} className="rounded-xl bg-green px-5 py-2.5 text-sm font-bold text-white shadow-md shadow-green/20 transition hover:bg-green-dark disabled:opacity-60">{pending ? "Saving…" : submitLabel}</button>
        {state?.error && <p role="alert" className="text-sm font-semibold text-red">{state.error}</p>}
        {state?.ok && <p role="status" className="text-sm font-semibold text-green">{state.ok}</p>}
      </div>
    </form>
  );
}
