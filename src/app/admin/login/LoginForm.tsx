"use client";

import { useActionState } from "react";
import { keepForm } from "@/lib/keepForm";
import { login } from "@/app/admin/actions";
import { useApi } from "@/lib/api-flags";

type State = { error?: string; mfaRequired?: boolean } | undefined;

// Sign in through the Express API (used only when useApi.auth is on): same messages; on success a full
// navigation, so the admin pages read the new cookie.
async function postLogin(_prev: State, form: FormData): Promise<State> {
  try {
    const res = await fetch("/api/v1/admin/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email: form.get("email"), password: form.get("password"), otp: form.get("otp") ?? undefined }) });
    if (res.ok) {
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- full load so server pages read the new cookie
      window.location.assign("/admin");
      return undefined;
    }
    const body = await res.json().catch(() => null);
    return { error: body?.error ?? "Something went wrong. Please try again.", mfaRequired: Boolean(body?.mfaRequired) };
  } catch {
    return { error: "Could not reach the server. Check your connection and try again." };
  }
}

const submit = useApi.auth ? postLogin : login;

export default function LoginForm() {
  const [state, action, pending] = useActionState(submit, undefined);
  return (
    <form onSubmit={keepForm(action)} className="mt-8 grid gap-5">
      <label className="grid gap-1.5 text-sm font-semibold">
        Email
        <input name="email" type="email" required autoComplete="username" className="rounded-lg border border-rule px-3 py-2.5 font-normal focus:border-green focus:outline-none focus:ring-2 focus:ring-green/20" />
      </label>
      <label className="grid gap-1.5 text-sm font-semibold">
        Password
        <input name="password" type="password" required autoComplete="current-password" className="rounded-lg border border-rule px-3 py-2.5 font-normal focus:border-green focus:outline-none focus:ring-2 focus:ring-green/20" />
      </label>
      {state?.mfaRequired && (
        <label className="grid gap-1.5 text-sm font-semibold">
          Authentication code
          <input name="otp" required autoFocus inputMode="numeric" autoComplete="one-time-code" maxLength={20} placeholder="123456 or recovery code" className="rounded-lg border border-rule px-3 py-2.5 font-normal tracking-widest focus:border-green focus:outline-none focus:ring-2 focus:ring-green/20" />
        </label>
      )}
      {state?.error && <p role="alert" className="rounded-lg bg-red/10 px-3 py-2 text-sm font-semibold text-red">{state.error}</p>}
      <button disabled={pending} className="rounded-lg bg-green py-3 font-bold text-white transition hover:bg-green-dark disabled:opacity-60">
        {pending ? "Signing in…" : "Sign in"}
      </button>
    </form>
  );
}
