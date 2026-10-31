"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import { org } from "@/lib/content";

// Branded replacement for window.confirm(): logo, foundation name, the question, Cancel / OK.
function ConfirmDialog({ message, danger, done }: { message: string; danger: boolean; done: (ok: boolean) => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { ref.current?.showModal(); }, []);
  return (
    <dialog
      ref={ref}
      onClose={(e) => done(e.currentTarget.returnValue === "ok")}
      onClick={(e) => { if (e.target === e.currentTarget) e.currentTarget.close(); }}
      aria-labelledby="confirm-popup-title"
      className="popup m-auto w-[min(26rem,calc(100vw-2rem))] rounded-3xl bg-white p-0 text-center shadow-2xl backdrop:bg-navy/50 backdrop:backdrop-blur-sm"
    >
      <div className="bg-gradient-to-br from-green to-green-dark px-6 pb-5 pt-6 text-white">
        <Image src="/logo.png" alt="" width={64} height={64} className="mx-auto h-14 w-14 rounded-full bg-white p-1 shadow-lg" />
        <p className="mt-2 text-xs font-bold uppercase tracking-widest text-white/85">{org.name}</p>
      </div>
      <form method="dialog" className="px-6 pb-6 pt-5">
        <h2 id="confirm-popup-title" className="text-xl font-extrabold text-navy">{message}</h2>
        <div className="mt-6 flex gap-3">
          <button value="cancel" className="flex-1 rounded-full border border-rule bg-white py-3 text-sm font-bold text-navy transition hover:bg-paper">Cancel</button>
          <button value="ok" autoFocus className={`flex-1 rounded-full py-3 text-sm font-bold text-white shadow-lg transition ${danger ? "bg-red shadow-red/25 hover:bg-red-bright" : "bg-green shadow-green/25 hover:bg-green-dark"}`}>OK</button>
        </div>
      </form>
    </dialog>
  );
}

export function confirmPopup(message: string, danger = false) {
  return new Promise<boolean>((resolve) => {
    const host = document.body.appendChild(document.createElement("div"));
    const root = createRoot(host);
    root.render(<ConfirmDialog message={message} danger={danger} done={(ok) => { resolve(ok); setTimeout(() => { root.unmount(); host.remove(); }); }} />);
  });
}

// For a submit button's onClick: hold the submit, ask, then submit with that same button on OK.
// requestSubmit() doesn't fire click, so this doesn't ask twice.
export function askFirst(e: React.MouseEvent<HTMLButtonElement>, message: string, danger = false) {
  e.preventDefault();
  const btn = e.currentTarget;
  confirmPopup(message, danger).then((ok) => { if (ok) btn.form?.requestSubmit(btn); });
}
