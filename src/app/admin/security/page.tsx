import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth/session";
import { mfaRequired } from "@/lib/auth/mfa";
import { DisableMfa, EnableMfa } from "./MfaSetup";

export const metadata: Metadata = { title: "Account security", robots: { index: false } };
export const instant = false;

async function Content() {
  const me = await requireAdmin("dashboard.view", { mfaSetup: true });
  const required = mfaRequired(me.role);
  const on = Boolean(me.mfa?.enabled);
  const left = on ? (await (await db()).collection("admins").aggregate<{ n: number }>([{ $match: { _id: me._id } }, { $project: { n: { $size: { $ifNull: ["$mfa.recoveryHashes", []] } } } }]).next())?.n ?? 0 : 0;
  return (
    <>
      {required && !on && <p role="alert" className="mt-4 rounded-lg bg-amber-50 px-3 py-2 text-sm font-semibold text-amber-900">Your role must use two-factor authentication. Set it up to continue to the admin panel.</p>}
      <p className="mt-4 text-sm">Status: <strong className={on ? "text-green-dark" : "text-red"}>{on ? "On" : "Off"}</strong>{on && ` · ${left} recovery code${left === 1 ? "" : "s"} left`}</p>
      <div className="mt-6">{on ? (required ? <p className="text-sm text-muted">Required for your role, so it cannot be turned off.</p> : <DisableMfa />) : <EnableMfa />}</div>
      {(on || !required) && <Link href="/admin" className="mt-6 inline-block text-sm font-bold text-green hover:underline">← Back to dashboard</Link>}
    </>
  );
}

export default function SecurityPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-mint px-4 py-12">
      <div className="w-full max-w-md rounded-2xl bg-white p-8 shadow-lg">
        <h1 className="text-2xl font-extrabold">Two-factor authentication</h1>
        <p className="mt-1 text-sm text-muted">A code from your phone is needed at every sign-in, so a stolen password alone is not enough.</p>
        <Suspense fallback={<p className="mt-6 text-sm text-muted">Loading…</p>}><Content /></Suspense>
      </div>
    </main>
  );
}
