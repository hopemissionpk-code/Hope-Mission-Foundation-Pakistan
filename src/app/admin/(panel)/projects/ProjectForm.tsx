"use client";

import { useState } from "react";
import { slugify } from "@/lib/slug";
import { Field, inputClass } from "../ui";
import type { FormState } from "./actions";
import { useKeptForm } from "../useKeptForm";

export type ProjectValues = Partial<Record<"title" | "slug" | "summary" | "description" | "objectives" | "department" | "city" | "location" | "startDate" | "endDate" | "status" | "targetBeneficiaries" | "actualBeneficiaries" | "budget" | "coverImage" | "videoLinks", string>> & { featured?: boolean; published?: boolean };

export default function ProjectForm({ action, values = {}, submitLabel }: { action: (s: FormState, f: FormData) => Promise<FormState>; values?: ProjectValues; submitLabel: string }) {
  const { state, pending, form } = useKeptForm(action);
  const v = values;
  // Preview only: the server sets the slug from the title on create and never changes it after.
  const [title, setTitle] = useState(v.title ?? "");
  return (
    <form {...form} className="grid gap-6">
      <fieldset className="grid gap-4 rounded-2xl border border-rule bg-white shadow-sm p-5 sm:grid-cols-2">
        <legend className="px-1 font-bold">Basics</legend>
        <Field label="Title"><input name="title" required minLength={3} maxLength={120} defaultValue={v.title} onChange={(e) => setTitle(e.target.value)} className={inputClass} /></Field>
        <Field label="Web address" hint={v.slug ? "Fixed so shared links keep working." : "Made automatically from the title."}><output className={`${inputClass} block truncate bg-paper text-muted`}>/projects/{v.slug ?? (title.trim() ? slugify(title) : "…")}</output></Field>
        <Field label="Short summary" wide><textarea name="summary" required minLength={10} maxLength={300} rows={2} defaultValue={v.summary} className={inputClass} /></Field>
        <Field label="Full description" wide><textarea name="description" rows={6} maxLength={10000} defaultValue={v.description} className={inputClass} /></Field>
        <Field label="Objectives" wide hint="One per line"><textarea name="objectives" rows={3} defaultValue={v.objectives} className={inputClass} /></Field>
      </fieldset>

      <fieldset className="grid gap-4 rounded-2xl border border-rule bg-white shadow-sm p-5 sm:grid-cols-2">
        <legend className="px-1 font-bold">Where and when</legend>
        <Field label="Department"><input name="department" defaultValue={v.department} className={inputClass} /></Field>
        <Field label="City"><input name="city" defaultValue={v.city} className={inputClass} /></Field>
        <Field label="Location" wide><input name="location" defaultValue={v.location} className={inputClass} /></Field>
        <Field label="Start date"><input name="startDate" type="date" defaultValue={v.startDate} className={inputClass} /></Field>
        <Field label="End date"><input name="endDate" type="date" defaultValue={v.endDate} className={inputClass} /></Field>
        <Field label="Status">
          <select name="status" defaultValue={v.status ?? "planned"} className={inputClass}>
            <option value="planned">Planned</option><option value="ongoing">Ongoing</option><option value="completed">Completed</option><option value="archived">Archived</option>
          </select>
        </Field>
      </fieldset>

      <fieldset className="grid gap-4 rounded-2xl border border-rule bg-white shadow-sm p-5 sm:grid-cols-3">
        <legend className="px-1 font-bold">Impact and budget</legend>
        <Field label="Target beneficiaries"><input name="targetBeneficiaries" type="number" min={0} defaultValue={v.targetBeneficiaries} className={inputClass} /></Field>
        <Field label="Beneficiaries served" hint="Verified count only"><input name="actualBeneficiaries" type="number" min={0} defaultValue={v.actualBeneficiaries} className={inputClass} /></Field>
        <Field label="Budget (PKR)"><input name="budget" type="number" min={0} step={1} defaultValue={v.budget} className={inputClass} /></Field>
      </fieldset>

      <fieldset className="grid gap-4 rounded-2xl border border-rule bg-white shadow-sm p-5 sm:grid-cols-2">
        <legend className="px-1 font-bold">Media</legend>
        <Field label="Cover image URL" wide hint="Image upload arrives with the media module; paste a link or a /path from the site for now."><input name="coverImage" defaultValue={v.coverImage} className={inputClass} /></Field>
        <Field label="Video links" wide hint="One YouTube or video URL per line"><textarea name="videoLinks" rows={2} defaultValue={v.videoLinks} className={inputClass} /></Field>
      </fieldset>

      <div className="flex flex-wrap items-center gap-6 rounded-2xl border border-rule bg-white shadow-sm p-5">
        <label className="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" name="published" defaultChecked={v.published} className="h-4 w-4 accent-green" /> Published on the website</label>
        <label className="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" name="featured" defaultChecked={v.featured} className="h-4 w-4 accent-green" /> Featured</label>
        <button disabled={pending} className="ml-auto rounded-xl bg-green px-5 py-2.5 text-sm font-bold text-white shadow-md shadow-green/20 transition hover:bg-green-dark disabled:opacity-60">{pending ? "Saving…" : submitLabel}</button>
      </div>
      {state?.error && <p role="alert" className="rounded-lg bg-red/10 px-4 py-3 text-sm font-semibold text-red">{state.error}</p>}
    </form>
  );
}
