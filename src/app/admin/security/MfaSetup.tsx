"use client";

import { useActionState, useState, useTransition } from "react";
import { beginSetup, finishSetup, turnOff, type SetupState } from "./actions";

const input = "rounded-lg border border-rule px-3 py-2.5 font-normal focus:border-green focus:outline-none focus:ring-2 focus:ring-green/20";
const button = "rounded-lg bg-green px-5 py-2.5 font-bold text-white transition hover:bg-green-dark disabled:opacity-60";

export function EnableMfa() {
  const [started, setStarted] = useState<SetupState>();
  const [starting, start] = useTransition();
  const [state, action, pending] = useActionState(finishSetup, undefined);
  const s = state ?? started;

  if (s?.recoveryCodes) {
    return (
      <div className="grid gap-4">
        <p role="status" className="rounded-lg bg-mint px-3 py-2 font-semibold text-green-dark">Two-factor authentication is on.</p>
        <p className="text-sm">Save these recovery codes somewhere safe. Each works <strong>once</strong> if you lose your phone. They will not be shown again.</p>
        <ul aria-label="Recovery codes" className="grid grid-cols-2 gap-2 rounded-lg bg-paper p-4 font-mono text-sm">
          {s.recoveryCodes.map((c) => <li key={c}>{c}</li>)}
        </ul>
        <a href="/admin" className={`${button} text-center`}>Continue to dashboard</a>
      </div>
    );
  }
  if (!s?.qr) {
    return (
      <div className="grid gap-3">
        {s?.error && <p role="alert" className="text-sm font-semibold text-red">{s.error}</p>}
        <button disabled={starting} onClick={() => start(async () => setStarted(await beginSetup()))} className={button}>{starting ? "Preparing…" : "Set up two-factor authentication"}</button>
      </div>
    );
  }
  return (
    <form action={action} className="grid gap-4">
      <p className="text-sm">1. Scan this QR code with Google Authenticator, Microsoft Authenticator or a similar app.</p>
      {/* eslint-disable-next-line @next/next/no-img-element -- a data: URL generated per setup */}
      <img src={s.qr} alt="QR code for your authenticator app" width={220} height={220} className="mx-auto rounded-lg border border-rule" />
      <p className="text-xs text-muted">Can&apos;t scan? Enter this key: <code className="break-all font-mono">{s.secret}</code></p>
      <label className="grid gap-1.5 text-sm font-semibold">
        2. Enter the 6-digit code it shows
        <input name="code" required inputMode="numeric" autoComplete="one-time-code" pattern="\d{6}" maxLength={6} className={input} />
      </label>
      {s.error && <p role="alert" className="text-sm font-semibold text-red">{s.error}</p>}
      <button disabled={pending} className={button}>{pending ? "Checking…" : "Turn on"}</button>
    </form>
  );
}

export function DisableMfa() {
  const [state, action, pending] = useActionState(turnOff, undefined);
  if (state?.ok) return <p role="status" className="font-semibold text-green-dark">{state.ok}</p>;
  return (
    <form action={action} className="grid gap-3">
      <label className="grid gap-1.5 text-sm font-semibold">Password<input name="password" type="password" required autoComplete="current-password" className={input} /></label>
      <label className="grid gap-1.5 text-sm font-semibold">Current code or recovery code<input name="code" required autoComplete="one-time-code" maxLength={20} className={input} /></label>
      {state?.error && <p role="alert" className="text-sm font-semibold text-red">{state.error}</p>}
      <button disabled={pending} className="rounded-lg border border-red px-5 py-2.5 font-bold text-red hover:bg-red/10 disabled:opacity-60">{pending ? "Checking…" : "Turn off two-factor authentication"}</button>
    </form>
  );
}
