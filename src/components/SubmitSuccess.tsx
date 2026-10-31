"use client";

import { useEffect, useRef } from "react";
import SuccessPopup from "./SuccessPopup";

// Shown in place of a submitted form. The form is taller than this card, so the page would
// otherwise leave the reader below it; scroll it to the middle of the screen on mount.
export default function SubmitSuccess({ title = "JazakAllah!", children }: { title?: string; children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    ref.current?.scrollIntoView({ block: "center", behavior: reduce ? "auto" : "smooth" });
    ref.current?.focus({ preventScroll: true });
  }, []);
  return (
    <>
    {/* Pop-up on top of the page; the card below stays as the lasting confirmation. */}
    <SuccessPopup title={title}>{children}</SuccessPopup>
    <div ref={ref} tabIndex={-1} role="status" className="success-card flex flex-col items-center gap-6 rounded-2xl bg-mint px-6 py-10 text-center outline-none sm:flex-row sm:text-left">
      <svg viewBox="0 0 80 120" className="success-phone h-32 w-24 shrink-0 text-green" aria-hidden>
        <rect x="4" y="4" width="72" height="112" rx="12" fill="white" stroke="currentColor" strokeWidth="4" />
        <rect x="30" y="12" width="20" height="4" rx="2" fill="currentColor" opacity="0.3" />
        <circle className="success-ring" cx="40" cy="60" r="20" fill="currentColor" />
        <path className="success-check" d="M30 60 l7 7 l14 -14" fill="none" stroke="white" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" pathLength="1" />
      </svg>
      <div className="success-text">
        <p className="text-2xl font-bold text-green">{title}</p>
        <p className="mt-2 text-lg font-medium text-green/90">{children}</p>
      </div>
    </div>
    </>
  );
}
