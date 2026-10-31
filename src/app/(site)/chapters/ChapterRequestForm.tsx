"use client";

import SubmitSuccess from "@/components/SubmitSuccess";
import { useActionState, useState } from "react";
import { keepForm } from "@/lib/keepForm";
import { submitChapterRequest } from "../actions";
import { useApi } from "@/lib/api-flags";
import { postForm } from "@/lib/api-form";
import { field, L } from "../join/[kind]/ApplicationForm";
import { provinces } from "@/app/admin/(panel)/chapters/options";
import { rules } from "@/lib/form-rules";

const submit = useApi.chapterRequest ? postForm("/api/v1/chapter-requests") : submitChapterRequest;

export default function ChapterRequestForm() {
  const [state, action, pending] = useActionState(submit, undefined);
  // The form resets after each submit; defaultValue from the last attempt refills it.
  const v = state?.values ?? {};
  const e = state?.fieldErrors ?? {};
  const [province, setProvince] = useState("");
  const [needProvince, setNeedProvince] = useState(false);
  if (state?.ok) {
    return <SubmitSuccess>Your chapter request has been received. Our central team will review it and contact you.</SubmitSuccess>;
  }
  return (
    <form onSubmit={keepForm(action)} className="grid gap-5 sm:grid-cols-2">
      <input name="website" tabIndex={-1} autoComplete="off" aria-hidden className="hidden" />
      <L label="Your full name *" error={e.name}><input name="name" defaultValue={v.name} required pattern={rules.name.pattern} title={rules.name.message} maxLength={80} autoComplete="name" className={field} /></L>
      <L label="Phone *" error={e.phone}><input name="phone" defaultValue={v.phone} type="tel" required pattern={rules.phone.pattern} title={rules.phone.message} maxLength={13} autoComplete="tel" placeholder="03xx-xxxxxxx" className={field} /></L>
      <L label="Email *" error={e.email}><input name="email" defaultValue={v.email} type="email" required maxLength={120} autoComplete="email" className={field} /></L>
      <L label="Profession *" error={e.profession}><input name="profession" defaultValue={v.profession} required minLength={2} maxLength={120} className={field} /></L>
      <L label="Province *" error={e.province}>
        <select key={v.province} name="province" required defaultValue={v.province ?? ""} onChange={(ev) => { setProvince(ev.target.value); setNeedProvince(false); }} className={field}>
          <option value="" disabled>Select province</option>
          {provinces.map((p) => <option key={p}>{p}</option>)}
        </select>
      </L>
      <L label="City for the chapter *" error={e.city}>
        <input key={province} name="city" defaultValue={v.province === province ? v.city : undefined} required pattern={rules.city.pattern} title={rules.city.message} maxLength={80} readOnly={!province} onFocus={() => setNeedProvince(!province)} aria-describedby="chapter-city-hint" placeholder={province ? "Your city" : "Select province first"} autoComplete="address-level2" className={`${field} read-only:opacity-60`} />
        {needProvince && <span id="chapter-city-hint" role="alert" className="text-sm font-semibold text-red">Please select the province first.</span>}
      </L>
      <L label="How many people are in your team? *" error={e.teamSize}><input name="teamSize" defaultValue={v.teamSize} type="number" min={1} max={500} required className={field} /></L>
      <L label="Your plan for the first month *" wide error={e.plan}>
        <textarea name="plan" defaultValue={v.plan} required minLength={20} maxLength={2000} rows={4} placeholder="Who is in your team, and what welfare work will you start with?" className={field} />
      </L>
      <label className="flex items-start gap-3 text-sm sm:col-span-2">
        <input type="checkbox" name="consent" required defaultChecked={v.consent === "on"} className="mt-1 h-4 w-4 accent-green" />
        <span>I agree that Hope Mission Foundation Pakistan may store these details to process my request. They will not be shared publicly.</span>
      </label>
      {e.consent && <p role="alert" className="-mt-3 text-sm font-semibold text-red sm:col-span-2">{e.consent[0]}</p>}
      <div className="sm:col-span-2">
        <button disabled={pending} className="inline-flex items-center gap-2 rounded-full bg-red px-8 py-4 text-sm font-bold text-white shadow-lg shadow-red/20 transition hover:bg-red-bright disabled:opacity-60">
          {pending ? "Submitting…" : "Send chapter request"}
        </button>
        {state?.error && <p role="alert" className="mt-3 text-sm font-semibold text-red">{state.error}</p>}
      </div>
    </form>
  );
}
