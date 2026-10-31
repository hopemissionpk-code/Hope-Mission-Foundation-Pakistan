"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";
import { org } from "@/lib/content";

// Branded confirmation pop-up (logo + foundation name) over the page; a native modal <dialog>,
// so it centres on any screen size, traps focus and closes with Esc. onClose runs after it closes.
export default function SuccessPopup({ title, children, onClose }: { title: string; children: React.ReactNode; onClose?: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (d && !d.open) d.showModal();
  }, []);
  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => { if (e.target === e.currentTarget) e.currentTarget.close(); }}
      aria-labelledby="success-popup-title"
      className="popup m-auto w-[min(26rem,calc(100vw-2rem))] rounded-3xl bg-white p-0 text-center shadow-2xl backdrop:bg-navy/50 backdrop:backdrop-blur-sm"
    >
      <div className="bg-gradient-to-br from-green to-green-dark px-6 pb-6 pt-7 text-white">
        <Image src="/logo.png" alt="" width={72} height={72} className="mx-auto h-16 w-16 rounded-full bg-white p-1 shadow-lg" />
        <p className="mt-3 text-sm font-bold uppercase tracking-widest text-white/85">{org.name}</p>
      </div>
      <div className="px-6 pb-7 pt-6">
        <span className="mx-auto -mt-12 grid h-12 w-12 place-items-center rounded-full bg-lime text-2xl font-black text-green-dark ring-4 ring-white" aria-hidden>✓</span>
        <h2 id="success-popup-title" className="mt-3 text-2xl font-extrabold text-navy">{title}</h2>
        <div className="mt-2 leading-relaxed text-muted">{children}</div>
        <form method="dialog" className="mt-6">
          <button autoFocus className="w-full rounded-full bg-green py-3 text-sm font-bold uppercase tracking-wider text-white shadow-lg shadow-green/25 transition hover:bg-green-dark">OK</button>
        </form>
      </div>
    </dialog>
  );
}
