"use client";

import SubmitSuccess from "@/components/SubmitSuccess";
import { startTransition, useActionState, useState, type FormEvent } from "react";
import { submitBloodCamp, submitBloodDonor, submitBloodRequest, type PublicFormState } from "../actions";
import { rules } from "@/lib/form-rules";
import { useApi } from "@/lib/api-flags";
import { postForm } from "@/lib/api-form";
import { bloodGroups } from "@/lib/schemas/public";

// Type-to-search list; any other city can still be typed.
// Donor, camp and patient forms go to the Express API when useApi.blood is on, else the server actions.
const api = (path: string, action: Action) => (useApi.blood ? postForm(`/api/v1${path}`) : action);

const cities = ["Karachi", "Lahore", "Islamabad", "Rawalpindi", "Faisalabad", "Multan", "Peshawar", "Quetta", "Hyderabad", "Gujranwala", "Sialkot", "Bahawalpur", "Sargodha", "Sukkur", "Larkana", "Abbottabad", "Mardan", "Gujrat", "Sahiwal", "Sheikhupura", "Rahim Yar Khan", "Jhang", "Dera Ghazi Khan", "Muzaffarabad", "Mirpur", "Gilgit", "Skardu"];

const input = "w-full rounded-xl border border-rule bg-paper/60 px-4 py-3 font-normal shadow-inner shadow-black/[0.02] outline-none transition placeholder:text-muted/60 hover:border-red/40 focus:border-red focus:bg-white focus:ring-4 focus:ring-red/10 aria-[invalid=true]:border-red";

type Action = (prev: PublicFormState, form: FormData) => Promise<PublicFormState>;

function Field({ label, ur, required, error, wide, children }: { label: string; ur: string; required?: boolean; error?: string[]; wide?: boolean; children: React.ReactNode }) {
  return (
    <label className={`grid gap-1.5 text-sm font-semibold text-navy ${wide ? "sm:col-span-2" : ""}`}>
      <span className="flex items-baseline justify-between gap-2"><span>{label}{required && <span className="text-red"> *</span>}</span><span lang="ur" dir="rtl" className="rounded-full bg-red/10 px-2.5 py-0.5 text-sm font-bold text-red">{ur}</span></span>
      {children}
      {error && <span role="alert" className="text-sm font-semibold text-red">{error[0]}</span>}
    </label>
  );
}

// Shared shell: state, honeypot, success card, submit button. `fields` gets the last values and errors.
function BloodForm({ submit, button, success, fields }: { submit: Action; button: string; success: string; fields: (v: Record<string, string>, e: Record<string, string[] | undefined>) => React.ReactNode }) {
  const [state, action, pending] = useActionState(submit, undefined);
  // Submit without React's automatic form reset, so a failed submit keeps everything typed.
  const onSubmit = (ev: FormEvent<HTMLFormElement>) => {
    ev.preventDefault();
    const data = new FormData(ev.currentTarget);
    startTransition(() => action(data));
  };
  if (state?.ok) return <SubmitSuccess title="JazakAllah!">{success}</SubmitSuccess>;
  return (
    <form onSubmit={onSubmit} className="slide-up-children grid gap-x-6 gap-y-5 sm:grid-cols-2">
      {/* Honeypot: hidden from people, filled by bots */}
      <input name="website" tabIndex={-1} autoComplete="off" aria-hidden className="hidden" />
      {fields(state?.values ?? {}, state?.fieldErrors ?? {})}
      <div className="sm:col-span-2">
        <button type="submit" disabled={pending} className="w-full rounded-full bg-gradient-to-r from-red to-red-bright py-4 text-sm font-bold uppercase tracking-wider text-white shadow-lg shadow-red/25 transition hover:-translate-y-0.5 hover:shadow-xl hover:shadow-red/30 disabled:translate-y-0 disabled:opacity-60">
          {pending ? "Sending…" : button}
        </button>
        {state?.error && <p role="alert" className="mt-3 text-sm font-semibold text-red">{state.error}</p>}
      </div>
    </form>
  );
}

const nameInput = (field: string, v: Record<string, string>, e: Record<string, string[] | undefined>, placeholder = "Please enter your name") => (
  <input name={field} defaultValue={v[field]} required pattern={rules.name.pattern} title={rules.name.message} maxLength={80} placeholder={placeholder} aria-invalid={!!e[field]} className={input} />
);
const phoneInput = (v: Record<string, string>, e: Record<string, string[] | undefined>) => (
  <input name="phone" defaultValue={v.phone} type="tel" required pattern={rules.phone.pattern} title={rules.phone.message} maxLength={13} autoComplete="tel" placeholder="03001234567" aria-invalid={!!e.phone} className={input} />
);
// City box with its own suggestion list (no native dropdown arrow); any other city can still be typed.
function CityInput({ initial, invalid }: { initial?: string; invalid: boolean }) {
  const [value, setValue] = useState(initial ?? "");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const q = value.trim().toLowerCase();
  const matches = q ? cities.filter((c) => c.toLowerCase().includes(q) && c.toLowerCase() !== q).slice(0, 6) : [];
  const pick = (c: string) => { setValue(c); setOpen(false); };
  return (
    <div className="relative">
      <input
        name="city" value={value} required pattern={rules.city.pattern} title={rules.city.message} maxLength={80} autoComplete="off"
        placeholder="Type to search city" aria-invalid={invalid} role="combobox" aria-expanded={open && matches.length > 0} aria-controls="city-suggestions" aria-autocomplete="list"
        onChange={(ev) => { setValue(ev.target.value); setOpen(true); setActive(0); }}
        onFocus={() => setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 120)}
        onKeyDown={(ev) => {
          if (!open || !matches.length) return;
          if (ev.key === "ArrowDown") { ev.preventDefault(); setActive((i) => (i + 1) % matches.length); }
          else if (ev.key === "ArrowUp") { ev.preventDefault(); setActive((i) => (i - 1 + matches.length) % matches.length); }
          else if (ev.key === "Enter") { ev.preventDefault(); pick(matches[active]); }
          else if (ev.key === "Escape") setOpen(false);
        }}
        className={input}
      />
      {open && matches.length > 0 && (
        <ul id="city-suggestions" role="listbox" className="absolute inset-x-0 top-full z-20 mt-1 overflow-hidden rounded-lg border border-rule bg-white font-normal shadow-lg">
          {matches.map((c, i) => (
            <li key={c} role="option" aria-selected={i === active} onMouseDown={(ev) => { ev.preventDefault(); pick(c); }} onMouseEnter={() => setActive(i)}
              className={`cursor-pointer px-4 py-2.5 ${i === active ? "bg-mint text-green" : ""}`}>{c}</li>
          ))}
        </ul>
      )}
    </div>
  );
}
const cityInput = (v: Record<string, string>, e: Record<string, string[] | undefined>) => <CityInput initial={v.city} invalid={!!e.city} />;
const groupSelect = (label: string, v: Record<string, string>, e: Record<string, string[] | undefined>) => (
  <select key={v.bloodGroup} name="bloodGroup" required defaultValue={v.bloodGroup ?? ""} aria-invalid={!!e.bloodGroup} className={input}>
    <option value="" disabled>{label}</option>
    {bloodGroups.map((g) => <option key={g}>{g}</option>)}
  </select>
);
const noteInput = (v: Record<string, string>, e: Record<string, string[] | undefined>, placeholder: string) => (
  <textarea name="note" defaultValue={v.note} required minLength={3} maxLength={1000} rows={3} placeholder={placeholder} aria-invalid={!!e.note} className={input} />
);

// `submit` lets the admin panel reuse this form with its own action.
export function DonorForm({ submit, success }: { submit?: Action; success?: string } = {}) {
  return (
    <>
      <BloodForm submit={submit ?? api("/blood-donors", submitBloodDonor)} button={submit ? "Add donor" : "Register as donor"} success={success ?? "You are now in our blood donor network. We will call you when a patient near you needs your blood group."} fields={(v, e) => <>
        <Field label="Name" ur="نام" required error={e.name}>{nameInput("name", v, e)}</Field>
        <Field label="Address" ur="پتہ" required error={e.address}><input name="address" defaultValue={v.address} required minLength={5} maxLength={200} autoComplete="street-address" aria-invalid={!!e.address} className={input} /></Field>
        <Field label="Town" ur="قصبہ" required error={e.town}><input name="town" defaultValue={v.town} required minLength={2} maxLength={80} aria-invalid={!!e.town} className={input} /></Field>
        <Field label="City" ur="شہر" required error={e.city}>{cityInput(v, e)}</Field>
        <Field label="CNIC" ur="شناختی کارڈ نمبر" required error={e.cnic}><input name="cnic" defaultValue={v.cnic} required inputMode="numeric" pattern="\d{5}-?\d{7}-?\d" title="Enter your CNIC, e.g. 42101-1234567-1." maxLength={15} placeholder="42101-1234567-1" aria-invalid={!!e.cnic} className={input} /></Field>
        <Field label="Age" ur="عمر" required error={e.age}><input name="age" defaultValue={v.age} type="number" required min={18} max={65} placeholder="e.g. 25" aria-invalid={!!e.age} className={`${input} text-center`} /></Field>
        <Field label="Contact Number" ur="رابطہ نمبر" required error={e.phone}>{phoneInput(v, e)}</Field>
        <Field label="Blood Group" ur="خون کا گروپ" required error={e.bloodGroup}>{groupSelect("Select Blood Group", v, e)}</Field>
        <p className="text-sm text-muted sm:col-span-2">Your name, blood group, city and contact number will be listed in our public donor directory so patients can reach you. Your CNIC, address and age stay private.</p>
      </>} />
    </>
  );
}

export function CampForm() {
  return (
    <>
      <BloodForm submit={api("/blood-camps", submitBloodCamp)} button="Request a blood camp" success="We have your camp request. Our team will call you to plan the date and arrangements." fields={(v, e) => <>
        <Field label="Your Name" ur="نام" required error={e.name}>{nameInput("name", v, e)}</Field>
        <Field label="Contact Number" ur="رابطہ نمبر" required error={e.phone}>{phoneInput(v, e)}</Field>
        <Field label="Institution / Office" ur="ادارہ" required error={e.institution}><input name="institution" defaultValue={v.institution} required minLength={2} maxLength={120} placeholder="e.g. Government College Lahore" aria-invalid={!!e.institution} className={input} /></Field>
        <Field label="City" ur="شہر" required error={e.city}>{cityInput(v, e)}</Field>
        <Field label="Preferred Date" ur="تاریخ" required error={e.date}><input name="date" defaultValue={v.date} type="date" required aria-invalid={!!e.date} className={input} /></Field>
        <Field label="Expected Donors" ur="متوقع عطیہ دہندگان" required error={e.donors}><input name="donors" defaultValue={v.donors} type="number" required min={10} max={2000} placeholder="e.g. 50" aria-invalid={!!e.donors} className={`${input} text-center`} /></Field>
        <Field label="Details" ur="تفصیل" required error={e.note} wide>{noteInput(v, e, "Anything we should know (venue, timing, contact person)")}</Field>
      </>} />
    </>
  );
}

export function RequestForm() {
  return (
    <>
      <BloodForm submit={api("/blood-requests", submitBloodRequest)} button="Request blood" success="Your request has reached our team. We are contacting donors and will call you shortly. For emergencies also call 0318-0749367." fields={(v, e) => <>
        <Field label="Patient Name" ur="مریض کا نام" required error={e.patientName}>{nameInput("patientName", v, e, "Patient's name")}</Field>
        <Field label="Blood Group Needed" ur="خون کا گروپ" required error={e.bloodGroup}>{groupSelect("Select Blood Group", v, e)}</Field>
        <Field label="Bags Needed" ur="بوتلیں" required error={e.units}><input name="units" defaultValue={v.units} type="number" required min={1} max={20} placeholder="e.g. 2" aria-invalid={!!e.units} className={`${input} text-center`} /></Field>
        <Field label="Hospital" ur="ہسپتال" required error={e.hospital}><input name="hospital" defaultValue={v.hospital} required minLength={2} maxLength={120} aria-invalid={!!e.hospital} className={input} /></Field>
        <Field label="City" ur="شہر" required error={e.city}>{cityInput(v, e)}</Field>
        <Field label="Your Name" ur="آپ کا نام" required error={e.name}>{nameInput("name", v, e)}</Field>
        <Field label="Contact Number" ur="رابطہ نمبر" required error={e.phone}>{phoneInput(v, e)}</Field>
        <Field label="Details" ur="تفصیل" required error={e.note} wide>{noteInput(v, e, "Ward, needed by when, or anything else")}</Field>
      </>} />
    </>
  );
}

