"use server";

import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { clientIp } from "@/lib/public-forms";
import * as submissions from "@/lib/submissions";
import type { SubmitResult } from "@/lib/submissions";

export type PublicFormState = {
  ok?: boolean;
  error?: string;
  // Per-field messages and the submitted values, so the form can show errors and refill itself.
  fieldErrors?: Record<string, string[] | undefined>;
  values?: Record<string, string>;
} | undefined;

type Submit = (d: Awaited<ReturnType<typeof db>>, values: Record<string, string>, ip: string) => Promise<SubmitResult>;

// The logic lives in src/lib/submissions.ts, shared with the Express API.
async function run(submit: Submit, form: FormData): Promise<SubmitResult> {
  // Bots get a fake success and nothing is stored.
  if (submissions.isBot(form.get("website"))) return { ok: true };
  const values = submissions.formValues(form);
  try {
    return await submit(await db(), values, await clientIp());
  } catch (err) {
    // A database or network failure keeps the visitor's input instead of crashing to the error page.
    console.error("public form submit failed", err);
    return { error: "We could not save your form right now. Please try again in a moment.", status: 400, values };
  }
}

const state = (r: SubmitResult): PublicFormState => (r.ok ? { ok: true } : { error: r.error, fieldErrors: r.fieldErrors, values: r.values });

export async function submitContact(_prev: PublicFormState, form: FormData): Promise<PublicFormState> {
  return state(await run(submissions.submitContact, form));
}

export async function submitApplication(_prev: PublicFormState, form: FormData): Promise<PublicFormState> {
  return state(await run(submissions.submitApplication, form));
}

export async function submitChapterRequest(_prev: PublicFormState, form: FormData): Promise<PublicFormState> {
  return state(await run(submissions.submitChapterRequest, form));
}

export async function submitBloodDonor(_prev: PublicFormState, form: FormData): Promise<PublicFormState> {
  return state(await run(submissions.submitBloodDonor, form));
}

export async function submitBloodCamp(_prev: PublicFormState, form: FormData): Promise<PublicFormState> {
  return state(await run(submissions.submitBloodCamp, form));
}

export async function submitBloodRequest(_prev: PublicFormState, form: FormData): Promise<PublicFormState> {
  return state(await run(submissions.submitBloodRequest, form));
}

// Records the donation and opens its receipt.
export async function submitDonation(_prev: PublicFormState, form: FormData): Promise<PublicFormState> {
  const r = await run(submissions.submitDonation, form);
  if (r.ok && r.token) redirect(`/donate/receipt/${r.token}`);
  return state(r);
}
