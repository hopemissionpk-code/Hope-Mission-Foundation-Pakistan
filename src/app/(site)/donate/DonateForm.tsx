"use client";

import SubmitSuccess from "@/components/SubmitSuccess";
import { useActionState, useState } from "react";
import { keepForm } from "@/lib/keepForm";
import { useSearchParams } from "next/navigation";
import { submitDonation } from "../actions";
import { useApi } from "@/lib/api-flags";
import { postForm } from "@/lib/api-form";
import { rules } from "@/lib/form-rules";
import { field, L } from "../join/[kind]/ApplicationForm";

const submit = useApi.donation ? postForm("/api/v1/donations") : submitDonation;

const quickAmounts = [1000, 2500, 5000, 10000, 25000];
// Slightly shorter fields than the other public forms, so the whole form fits on one screen.
const box = field.replace("py-3", "py-2.5");

// Reads ?project=<slug> (project pages) or ?cause=<title> plus ?amount= to preselect the form.
// Keyed on the query so picking another cause on the page refills the form.
type Props = { causes: { slug: string; title: string }[]; methods: readonly string[] };

export default function DonateFormWithPreset({ causes, methods }: Props) {
  const sp = useSearchParams();
  const preset = causes.find((c) => c.slug === sp.get("project") || c.title === sp.get("cause"));
  const amount = sp.get("amount")?.replace(/\D/g, "") ?? "";
  return <DonateForm key={sp.toString()} causes={causes} methods={methods} project={preset?.slug ?? ""} amount={amount} />;
}

function DonateForm({ causes, methods, project: presetProject, amount: presetAmount }: Props & { project: string; amount: string }) {
  const [state, action, pending] = useActionState(submit, undefined);
  // Controlled fields keep their value after a failed submit; the rest refill from the last attempt.
  const v = state?.values ?? {};
  const e = state?.fieldErrors ?? {};
  const [project, setProject] = useState(presetProject);
  const [amount, setAmount] = useState(presetAmount);
  const [method, setMethod] = useState("");
  if (state?.ok) return <div className="mt-8"><SubmitSuccess>Your donation has been recorded.</SubmitSuccess></div>;
  return (
    <form onSubmit={keepForm(action)} className="mt-6 grid gap-x-5 gap-y-4 sm:grid-cols-2">
      {/* Honeypot: hidden from people, filled by bots */}
      <input name="website" tabIndex={-1} autoComplete="off" aria-hidden className="hidden" />

      <L label="Project you are supporting *" error={e.project}>
        <select name="project" required value={project} onChange={(ev) => setProject(ev.target.value)} className={box}>
          <option value="" disabled>Choose a project</option>
          {causes.map((c) => <option key={c.slug} value={c.slug}>{c.title}</option>)}
        </select>
      </L>

      <fieldset className="grid content-start gap-2">
        <legend className="mb-2 text-sm font-semibold">Amount donated (PKR) *</legend>
        <div className="order-2 flex flex-wrap gap-1.5">
          {quickAmounts.map((a) => (
            <button
              key={a}
              type="button"
              onClick={() => setAmount(String(a))}
              aria-pressed={amount === String(a)}
              className={`min-h-9 rounded-full border px-3.5 py-1.5 text-sm font-bold tabular-nums transition ${amount === String(a) ? "border-green bg-green text-white shadow-md shadow-green/25" : "border-rule bg-white hover:border-green"}`}
            >
              {a.toLocaleString("en-PK")}
            </button>
          ))}
        </div>
        <span className="relative block">
          <span className="absolute left-4 top-1/2 -translate-y-1/2 text-sm font-bold text-muted">PKR</span>
          <input
            name="amount"
            aria-label="Amount in rupees"
            value={amount}
            onChange={(ev) => setAmount(ev.target.value.replace(/\D/g, ""))}
            required
            inputMode="numeric"
            pattern="[0-9]+"
            placeholder="Amount you sent"
            className={`${box} w-full pl-14 font-bold tabular-nums`}
          />
        </span>
        {e.amount && <span role="alert" className="order-3 text-sm font-semibold text-red">{e.amount[0]}</span>}
      </fieldset>

      <L label="Full name *" error={e.name}>
        <input name="name" defaultValue={v.name} required pattern={rules.name.pattern} title={rules.name.message} maxLength={80} autoComplete="name" placeholder="Name for the receipt" className={box} />
      </L>
      <L label="WhatsApp number *" error={e.whatsapp}>
        <input name="whatsapp" defaultValue={v.whatsapp} type="tel" required pattern={rules.whatsapp.pattern} title={rules.whatsapp.message} maxLength={25} autoComplete="tel" placeholder="+44 7911 123456 or 0300-1234567" className={box} />
      </L>

      <fieldset className="grid gap-2 sm:col-span-2">
        <legend className="mb-2 text-sm font-semibold">Sent via *</legend>
        <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
          {methods.map((m) => (
            <label key={m} className={`flex cursor-pointer items-center justify-center rounded-xl border px-3 py-2.5 text-center text-sm font-semibold leading-tight transition has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-green ${method === m ? "border-green bg-green text-white shadow-md shadow-green/25" : "border-rule bg-paper hover:border-green"}`}>
              <input type="radio" name="method" value={m} required checked={method === m} onChange={() => setMethod(m)} className="sr-only" />
              {m}
            </label>
          ))}
        </div>
        {e.method && <span role="alert" className="text-sm font-semibold text-red">{e.method[0]}</span>}
      </fieldset>

      <L label="Transaction ID (optional)" error={e.reference}>
        <input name="reference" defaultValue={v.reference} maxLength={60} placeholder="From your payment SMS" className={box} />
      </L>

      <div className="self-end">
        <button type="submit" disabled={pending} className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-red px-8 py-3 text-base font-bold text-white shadow-lg shadow-red/20 transition hover:-translate-y-0.5 hover:bg-red-bright disabled:opacity-60">
          {pending ? "Preparing receipt…" : <>Get my receipt <span aria-hidden>→</span></>}
        </button>
      </div>
      <div className="sm:col-span-2">
        {state?.error && <p role="alert" className="mb-2 text-sm font-semibold text-red">{state.error}</p>}
        <p className="text-xs leading-relaxed text-muted">We use your WhatsApp number only to confirm this donation and send project updates. It is never shared or shown publicly.</p>
      </div>
    </form>
  );
}
