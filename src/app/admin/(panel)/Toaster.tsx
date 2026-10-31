"use client";

import { useEffect, useState } from "react";

type Toast = { id: number; ok: boolean; text: string };

// Admin forms announce their result with toast(); this shows it as a glass pop-up at the top for a few seconds.
export function toast(ok: boolean, text: string) {
  window.dispatchEvent(new CustomEvent<Omit<Toast, "id">>("admin-toast", { detail: { ok, text } }));
}

export default function Toaster() {
  const [items, setItems] = useState<Toast[]>([]);
  useEffect(() => {
    const on = (e: Event) => {
      const t = { ...(e as CustomEvent<Omit<Toast, "id">>).detail, id: Date.now() + Math.random() };
      setItems((v) => [...v, t]);
      setTimeout(() => setItems((v) => v.filter((x) => x.id !== t.id)), 4000);
    };
    window.addEventListener("admin-toast", on);
    return () => window.removeEventListener("admin-toast", on);
  }, []);
  return (
    <div role="status" aria-live="polite" className="pointer-events-none fixed inset-x-0 top-4 z-50 flex flex-col items-center gap-2 px-4 print:hidden">
      {items.map((t) => (
        <div key={t.id} className={`animate-[toast-in_0.3s_ease-out] pointer-events-auto flex max-w-md items-center gap-3 rounded-2xl border border-white/80 bg-white/95 px-5 py-3 text-sm font-semibold shadow-xl shadow-black/10 backdrop-blur-xl ${t.ok ? "text-green-dark" : "text-red"}`}>
          <span aria-hidden className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-white ${t.ok ? "bg-green" : "bg-red"}`}>{t.ok ? "✓" : "!"}</span>
          {t.text}
        </div>
      ))}
    </div>
  );
}
