"use client";

import SubmitSuccess from "@/components/SubmitSuccess";
import { useActionState } from "react";
import { keepForm } from "@/lib/keepForm";
import { submitContact } from "../actions";
import { useApi } from "@/lib/api-flags";
import { postForm } from "@/lib/api-form";
import { rules } from "@/lib/form-rules";

const submit = useApi.contact ? postForm("/api/v1/contact") : submitContact;

function Err({ msg }: { msg?: string[] }) {
  return msg ? <span role="alert" className="text-sm font-semibold text-red">{msg[0]}</span> : null;
}

export default function ContactForm({ topics }: { topics: string[] }) {
  const [state, action, pending] = useActionState(submit, undefined);
  // The form resets after each submit; defaultValue from the last attempt refills it.
  const v = state?.values ?? {};
  const e = state?.fieldErrors ?? {};
  if (state?.ok) return <div className="mt-8"><SubmitSuccess title="Thank you!">Your message has reached our team and we will get back to you soon.</SubmitSuccess></div>;
  return (
            <form onSubmit={keepForm(action)} className="mt-8 grid gap-5 sm:grid-cols-2">
  {/* Honeypot: hidden from people, filled by bots */}
  <input name="website" tabIndex={-1} autoComplete="off" aria-hidden className="hidden" />
              <label className="grid gap-2 text-sm font-semibold">
                Full name *
                <input name="name" defaultValue={v.name} required pattern={rules.name.pattern} title={rules.name.message} maxLength={80} autoComplete="name" placeholder="Your name" className="rounded-xl border border-rule bg-paper px-4 py-3 font-normal outline-none transition focus:border-green focus:bg-white focus:ring-4 focus:ring-green/15" />
                <Err msg={e.name} />
              </label>
              <label className="grid gap-2 text-sm font-semibold">
                Phone *
                <input name="phone" defaultValue={v.phone} type="tel" required pattern={rules.phone.pattern} title={rules.phone.message} maxLength={13} autoComplete="tel" placeholder="03xx-xxxxxxx" className="rounded-xl border border-rule bg-paper px-4 py-3 font-normal outline-none transition focus:border-green focus:bg-white focus:ring-4 focus:ring-green/15" />
                <Err msg={e.phone} />
              </label>
              <label className="grid gap-2 text-sm font-semibold">
                Email *
                <input name="email" defaultValue={v.email} type="email" required maxLength={120} autoComplete="email" placeholder="you@example.com" className="rounded-xl border border-rule bg-paper px-4 py-3 font-normal outline-none transition focus:border-green focus:bg-white focus:ring-4 focus:ring-green/15" />
                <Err msg={e.email} />
              </label>
              <label className="grid gap-2 text-sm font-semibold">
                Topic *
                <select key={v.topic} name="topic" required defaultValue={v.topic ?? "Donation"} className="rounded-xl border border-rule bg-paper px-4 py-3 font-normal outline-none transition focus:border-green focus:bg-white focus:ring-4 focus:ring-green/15">
                  {topics.map((t) => <option key={t}>{t}</option>)}
                </select>
                <Err msg={e.topic} />
              </label>
              <label className="grid gap-2 text-sm font-semibold sm:col-span-2">
                Message *
                <textarea name="message" defaultValue={v.message} required minLength={20} maxLength={5000} rows={5} placeholder="Tell us how we can help..." className="rounded-xl border border-rule bg-paper px-4 py-3 font-normal outline-none transition focus:border-green focus:bg-white focus:ring-4 focus:ring-green/15" />
                <Err msg={e.message} />
              </label>
              <div className="sm:col-span-2">
                <button type="submit" disabled={pending} className="disabled:opacity-60 inline-flex items-center gap-2 rounded-full bg-red px-8 py-4 text-sm font-bold text-white shadow-lg shadow-red/20 transition hover:-translate-y-0.5 hover:bg-red-bright">
                  {pending ? "Sending…" : <>Send message <span aria-hidden>→</span></>}
                </button>
                {state?.error && <p role="alert" className="mt-3 text-sm font-semibold text-red">{state.error}</p>}
              </div>
            </form>
  );
}
