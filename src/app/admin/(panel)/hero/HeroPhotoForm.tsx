"use client";

import { PhotoField } from "../PhotoField";
import { useKeptForm } from "../useKeptForm";
import type { FormState } from "./actions";

export default function HeroPhotoForm({ action, label, current, original }: { action: (s: FormState, f: FormData) => Promise<FormState>; label: string; current?: string; original?: string }) {
  const { state, pending, form } = useKeptForm(action);
  return (
    <form {...form} className="grid content-start gap-4 rounded-2xl border border-rule bg-white p-5 shadow-sm">
      {/* The key resets the picked file once a new photo has been saved. */}
      <PhotoField key={current} current={current} original={original} label={label} hint="A wide photo works best; its edges may be cropped. JPG, PNG or WebP." />
      <div className="flex flex-wrap items-center gap-3">
        <button disabled={pending} className="rounded-xl bg-green px-5 py-2.5 text-sm font-bold text-white shadow-md shadow-green/20 transition hover:bg-green-dark disabled:opacity-60">{pending ? "Saving…" : "Save photo"}</button>
        {state?.error && <p role="alert" className="text-sm font-semibold text-red">{state.error}</p>}
        {state?.ok && <p role="status" className="text-sm font-semibold text-green">{state.ok}</p>}
      </div>
    </form>
  );
}
