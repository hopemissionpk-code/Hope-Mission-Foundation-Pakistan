"use client";

import { askFirst } from "@/components/ConfirmPopup";
import CitySelect from "@/components/CitySelect";
import { Field, inputClass } from "../ui";
import { deleteChapter, type FormState } from "./actions";
import { positions, provinces } from "./options";
import { useKeptForm } from "../useKeptForm";

export type ChapterValues = Partial<Record<"name" | "city" | "province" | "address" | "phone" | "email" | "establishedAt" | "status", string>> & {
  duplicateException?: boolean;
  published?: boolean;
  leadership?: { position: string; name: string; phone: string }[];
};

export default function ChapterForm({ action, values = {}, submitLabel, canException }: { action: (s: FormState, f: FormData) => Promise<FormState>; values?: ChapterValues; submitLabel: string; canException: boolean }) {
  const { state, pending, form } = useKeptForm(action);
  const v = values;
  const lead = (p: string) => v.leadership?.find((l) => l.position === p);
  return (
    <form {...form} className="grid gap-6">
      <fieldset className="grid gap-4 rounded-2xl border border-rule bg-white shadow-sm p-5 sm:grid-cols-2">
        <legend className="float-left w-full font-bold sm:col-span-2">Chapter</legend>
        <Field label="Chapter name"><input name="name" required minLength={3} defaultValue={v.name} className={inputClass} /></Field>
        <Field label="City"><CitySelect name="city" required defaultValue={v.city} className={inputClass} /></Field>
        <Field label="Province">
          <select name="province" required defaultValue={v.province ?? ""} className={inputClass}>
            <option value="" disabled>Select province</option>
            {provinces.map((p) => <option key={p}>{p}</option>)}
          </select>
        </Field>
        <Field label="Established on"><input name="establishedAt" type="date" defaultValue={v.establishedAt} className={inputClass} /></Field>
        <Field label="Address" wide><input name="address" defaultValue={v.address} className={inputClass} /></Field>
        <Field label="Phone"><input name="phone" type="tel" defaultValue={v.phone} className={inputClass} /></Field>
        <Field label="Email"><input name="email" type="email" defaultValue={v.email} className={inputClass} /></Field>
        <Field label="Status">
          <select name="status" defaultValue={v.status ?? "active"} className={inputClass}>
            <option value="active">Active</option><option value="inactive">Inactive</option>
          </select>
        </Field>
      </fieldset>

      <fieldset className="rounded-2xl border border-rule bg-white shadow-sm p-5">
        <legend className="float-left w-full font-bold sm:col-span-2">Leadership</legend>
        <p className="text-sm text-muted">Leave a position blank if it is not filled yet. Linking to registered members arrives with the membership module.</p>
        <div className="mt-4 grid gap-3">
          {positions.map((p, i) => (
            <div key={p} className="grid items-center gap-2 sm:grid-cols-[12rem_1fr_12rem]">
              <span className="text-sm font-semibold">{p}</span>
              <label className="sr-only" htmlFor={`ln${i}`}>{p} name</label>
              <input id={`ln${i}`} name={`lead_name_${i}`} placeholder="Full name" defaultValue={lead(p)?.name} className={inputClass} />
              <label className="sr-only" htmlFor={`lp${i}`}>{p} phone</label>
              <input id={`lp${i}`} name={`lead_phone_${i}`} type="tel" placeholder="Phone" defaultValue={lead(p)?.phone} className={inputClass} />
            </div>
          ))}
        </div>
      </fieldset>

      <div className="flex flex-wrap items-center gap-6 rounded-2xl border border-rule bg-white shadow-sm p-5">
        <label className="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" name="published" defaultChecked={v.published ?? true} className="h-4 w-4 accent-green" /> Show on the website</label>
        {canException && (
          <label className="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" name="duplicateException" defaultChecked={v.duplicateException} className="h-4 w-4 accent-green" /> Allow another active chapter in this city</label>
        )}
        <button disabled={pending} className="ml-auto rounded-xl bg-green px-5 py-2.5 text-sm font-bold text-white shadow-md shadow-green/20 transition hover:bg-green-dark disabled:opacity-60">{pending ? "Saving…" : submitLabel}</button>
      </div>
      {state?.error && <p role="alert" className="rounded-lg bg-red/10 px-4 py-3 text-sm font-semibold text-red">{state.error}</p>}
    </form>
  );
}

export function DeleteChapter({ id }: { id: string }) {
  const { state, pending, form } = useKeptForm<FormState>(deleteChapter.bind(null, id));
  return (
    <form {...form} className="grid justify-items-start gap-2">
      <button disabled={pending} onClick={(e) => askFirst(e, "Delete this chapter permanently? It leaves the website, and its members, tasks and chapter admins stay but are no longer linked to a chapter.", true)} className="rounded-lg border border-red px-4 py-2 text-sm font-bold text-red hover:bg-red hover:text-white disabled:opacity-60">{pending ? "Deleting…" : "Delete chapter"}</button>
      {state?.error && <p role="alert" className="text-sm font-semibold text-red">{state.error}</p>}
    </form>
  );
}
