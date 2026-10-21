"use client";

import { useActionState } from "react";
import { useSearchParams } from "next/navigation";
import { submitApplication } from "../../actions";

const field = "rounded-xl border border-rule bg-paper px-4 py-3 font-normal outline-none transition focus:border-green focus:bg-white focus:ring-4 focus:ring-green/15";
const provinces = ["Punjab", "Sindh", "Khyber Pakhtunkhwa", "Balochistan", "Gilgit-Baltistan", "Azad Jammu & Kashmir", "Islamabad Capital Territory"];

function L({ label, children, wide }: { label: string; children: React.ReactNode; wide?: boolean }) {
  return <label className={`grid content-start gap-2 text-sm font-semibold ${wide ? "sm:col-span-2" : ""}`}>{label}{children}</label>;
}

export default function ApplicationForm({ kind, departments }: { kind: "member" | "volunteer"; departments: string[] }) {
  const [state, action, pending] = useActionState(submitApplication, undefined);
  const preset = useSearchParams().get("department");
  if (state?.ok) {
    return <p role="status" className="rounded-2xl bg-mint p-8 text-lg font-semibold text-green">JazakAllah! Your application has been received. Our team will review it and contact you on your phone or email.</p>;
  }
  return (
    <form action={action} className="grid gap-5 sm:grid-cols-2">
      <input type="hidden" name="kind" value={kind} />
      <input name="website" tabIndex={-1} autoComplete="off" aria-hidden className="hidden" />
      <L label="Full name *"><input name="name" required minLength={2} autoComplete="name" className={field} /></L>
      <L label="Phone *"><input name="phone" type="tel" required autoComplete="tel" placeholder="03xx-xxxxxxx" className={field} /></L>
      <L label="Email *"><input name="email" type="email" required autoComplete="email" className={field} /></L>
      <L label="Date of birth"><input name="dateOfBirth" type="date" className={field} /></L>
      <L label="City *"><input name="city" required autoComplete="address-level2" className={field} /></L>
      <L label="Province *">
        <select name="province" required defaultValue="" className={field}>
          <option value="" disabled>Select province</option>
          {provinces.map((p) => <option key={p}>{p}</option>)}
        </select>
      </L>
      <L label="Profession"><input name="profession" className={field} /></L>
      <L label="Education"><input name="education" className={field} /></L>
      <L label="Department you want to join *">
        <select name="department" required defaultValue={preset && departments.includes(preset) ? preset : ""} className={field}>
          <option value="" disabled>Choose a department</option>
          {departments.map((d) => <option key={d}>{d}</option>)}
        </select>
      </L>
      <L label="Preferred city chapter"><input name="chapterPreference" placeholder="e.g. Lahore" className={field} /></L>
      <L label="Skills and interests" wide><textarea name="skills" rows={2} className={field} /></L>
      {kind === "volunteer" && (
        <>
          <L label="Availability"><input name="availability" placeholder="e.g. Weekends, evenings" className={field} /></L>
          <L label="Previous volunteer experience"><input name="experience" className={field} /></L>
        </>
      )}
      <label className="flex items-start gap-3 text-sm sm:col-span-2">
        <input type="checkbox" name="consent" required className="mt-1 h-4 w-4 accent-green" />
        <span>I agree that Hope Mission Foundation Pakistan may store these details to process my application. They will not be shared publicly.</span>
      </label>
      <div className="sm:col-span-2">
        <button disabled={pending} className="inline-flex items-center gap-2 rounded-full bg-red px-8 py-4 text-sm font-bold text-white shadow-lg shadow-red/20 transition hover:bg-red-bright disabled:opacity-60">
          {pending ? "Submitting…" : "Submit application"}
        </button>
        {state?.error && <p role="alert" className="mt-3 text-sm font-semibold text-red">{state.error}</p>}
      </div>
    </form>
  );
}
