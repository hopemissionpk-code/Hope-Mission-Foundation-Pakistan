"use client";

import { useActionState } from "react";
import { roleLabels, roles } from "@/lib/auth/roles";
import { createAdmin } from "./actions";

const input = "rounded-lg border border-rule px-3 py-2 font-normal focus:border-green focus:outline-none focus:ring-2 focus:ring-green/20";

export default function CreateAdminForm({ chapters }: { chapters: { id: string; name: string }[] }) {
  const [state, action, pending] = useActionState(createAdmin, undefined);
  return (
    <form action={action} className="grid gap-4 sm:grid-cols-2">
      <label className="grid gap-1.5 text-sm font-semibold">Full name<input name="name" required minLength={2} className={input} /></label>
      <label className="grid gap-1.5 text-sm font-semibold">Email<input name="email" type="email" required className={input} /></label>
      <label className="grid gap-1.5 text-sm font-semibold">
        Role
        <select name="role" required className={input}>
          {roles.map((r) => <option key={r} value={r}>{roleLabels[r]}</option>)}
        </select>
      </label>
      <label className="grid gap-1.5 text-sm font-semibold">
        Chapter (Chapter Admins only)
        <select name="chapterId" defaultValue="" className={input}>
          <option value="">— None —</option>
          {chapters.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </label>
      <label className="grid gap-1.5 text-sm font-semibold">Temporary password<input name="password" type="password" required minLength={12} autoComplete="new-password" className={input} /></label>
      <div className="flex flex-wrap items-center gap-4 sm:col-span-2">
        <button disabled={pending} className="rounded-xl bg-green px-5 py-2.5 text-sm font-bold text-white shadow-md shadow-green/20 transition hover:bg-green-dark disabled:opacity-60">{pending ? "Creating…" : "Create admin"}</button>
        {state?.error && <p role="alert" className="text-sm font-semibold text-red">{state.error}</p>}
        {state?.ok && <p role="status" className="text-sm font-semibold text-green">{state.ok}</p>}
      </div>
    </form>
  );
}
