"use client";

import SubmitSuccess from "@/components/SubmitSuccess";
import { useActionState, useState } from "react";
import { keepForm } from "@/lib/keepForm";
import { useSearchParams } from "next/navigation";
import { submitApplication } from "../../actions";
import { useApi } from "@/lib/api-flags";
import { postForm } from "@/lib/api-form";
import { MAX_AGE, MIN_AGE, rules, yearsAgo } from "@/lib/form-rules";

const submit = useApi.application ? postForm("/api/v1/applications") : submitApplication;

export const field = "rounded-xl border border-rule bg-paper px-4 py-3 font-normal outline-none transition focus:border-green focus:bg-white focus:ring-4 focus:ring-green/15";
const provinces = ["Punjab", "Sindh", "Khyber Pakhtunkhwa", "Balochistan", "Gilgit-Baltistan", "Azad Jammu & Kashmir", "Islamabad Capital Territory"];

export function L({ label, children, wide, error }: { label: string; children: React.ReactNode; wide?: boolean; error?: string[] }) {
  return (
    <label className={`grid content-start gap-2 text-sm font-semibold ${wide ? "sm:col-span-2" : ""}`}>
      {label}{children}
      {error && <span role="alert" className="text-sm font-semibold text-red">{error[0]}</span>}
    </label>
  );
}

export default function ApplicationForm({ kind, departments }: { kind: "member" | "volunteer"; departments: string[] }) {
  const [state, action, pending] = useActionState(submit, undefined);
  const preset = useSearchParams().get("department");
  const [province, setProvince] = useState("");
  // The form resets after each submit; defaultValue from the last attempt refills it.
  const v = state?.values ?? {};
  const e = state?.fieldErrors ?? {};
  const [needProvince, setNeedProvince] = useState(false);
  if (state?.ok) {
    return <SubmitSuccess>Your application has been received. Our team will review it and contact you on your phone or email.</SubmitSuccess>;
  }
  return (
    <form onSubmit={keepForm(action)} className="grid gap-5 sm:grid-cols-2">
      <input type="hidden" name="kind" value={kind} />
      <input name="website" tabIndex={-1} autoComplete="off" aria-hidden className="hidden" />
      <L label="Full name *" error={e.name}><input name="name" defaultValue={v.name} required pattern={rules.name.pattern} title={rules.name.message} maxLength={80} autoComplete="name" className={field} /></L>
      <L label="Phone *" error={e.phone}><input name="phone" defaultValue={v.phone} type="tel" required pattern={rules.phone.pattern} title={rules.phone.message} maxLength={13} autoComplete="tel" placeholder="03xx-xxxxxxx" className={field} /></L>
      <L label="Email *" error={e.email}><input name="email" defaultValue={v.email} type="email" required maxLength={120} autoComplete="email" className={field} /></L>
      <L label="Date of birth *" error={e.dateOfBirth}><input name="dateOfBirth" defaultValue={v.dateOfBirth} type="date" required min={yearsAgo(MAX_AGE)} max={yearsAgo(MIN_AGE)} title={`You must be at least ${MIN_AGE} years old.`} className={field} /></L>
      <L label="Province *" error={e.province}>
        <select key={v.province} name="province" required defaultValue={v.province ?? ""} onChange={(e) => { setProvince(e.target.value); setNeedProvince(false); }} className={field}>
          <option value="" disabled>Select province</option>
          {provinces.map((p) => <option key={p}>{p}</option>)}
        </select>
      </L>
      <L label="City *" error={e.city}>
        <input key={province} name="city" defaultValue={v.province === province ? v.city : undefined} required pattern={rules.city.pattern} title={rules.city.message} maxLength={80} readOnly={!province} onFocus={() => setNeedProvince(!province)} aria-describedby="city-hint" placeholder={province ? "Your city" : "Select province first"} autoComplete="address-level2" className={`${field} read-only:opacity-60`} />
        {needProvince && <span id="city-hint" role="alert" className="text-sm font-semibold text-red">Please select the province first.</span>}
      </L>
      <L label="Profession *" error={e.profession}><input name="profession" defaultValue={v.profession} required minLength={2} maxLength={120} className={field} /></L>
      <L label="Education *" error={e.education}><input name="education" defaultValue={v.education} required minLength={2} maxLength={120} className={field} /></L>
      <L label="Department you want to join *" error={e.department}>
        <select key={preset} name="department" required defaultValue={v.department ?? (preset && departments.includes(preset) ? preset : "")} className={field}>
          <option value="" disabled>Choose a department</option>
          {departments.map((d) => <option key={d}>{d}</option>)}
        </select>
      </L>
      <L label="Preferred city chapter *" error={e.chapterPreference}><input name="chapterPreference" defaultValue={v.chapterPreference} required pattern={rules.city.pattern} title={rules.city.message} maxLength={80} placeholder="e.g. Lahore" className={field} /></L>
      <L label="Skills and interests *" wide error={e.skills}><textarea name="skills" defaultValue={v.skills} required minLength={5} maxLength={500} rows={2} className={field} /></L>
      {kind === "volunteer" && (
        <>
          <L label="Availability *" error={e.availability}><input name="availability" defaultValue={v.availability} required minLength={3} maxLength={120} placeholder="e.g. Weekends, evenings" className={field} /></L>
          <L label="Previous volunteer experience *" error={e.experience}><input name="experience" defaultValue={v.experience} required minLength={2} maxLength={1000} placeholder='Write "None" if this is your first time' className={field} /></L>
        </>
      )}
      <label className="flex items-start gap-3 text-sm sm:col-span-2">
        <input type="checkbox" name="consent" required defaultChecked={v.consent === "on"} className="mt-1 h-4 w-4 accent-green" />
        <span>I agree that Hope Mission Foundation Pakistan may store these details to process my application. They will not be shared publicly.</span>
      </label>
      {e.consent && <p role="alert" className="-mt-3 text-sm font-semibold text-red sm:col-span-2">{e.consent[0]}</p>}
      <div className="sm:col-span-2">
        <button disabled={pending} className="inline-flex items-center gap-2 rounded-full bg-red px-8 py-4 text-sm font-bold text-white shadow-lg shadow-red/20 transition hover:bg-red-bright disabled:opacity-60">
          {pending ? "Submitting…" : "Submit application"}
        </button>
        {state?.error && <p role="alert" className="mt-3 text-sm font-semibold text-red">{state.error}</p>}
      </div>
    </form>
  );
}
