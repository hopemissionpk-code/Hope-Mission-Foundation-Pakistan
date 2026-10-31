"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

const SELECTOR = ".chart-draw, .chart-ring, .chart-bar";
const ease = "cubic-bezier(0.65, 0, 0.35, 1)";

// Charts rise in when scrolled into view, once per page per browser tab. Uses the Web Animations API only:
// nothing is hidden by CSS, so a chart can never get stuck invisible, and no attribute changes break hydration.
function play(el: Element) {
  if (el.classList.contains("chart-draw")) el.animate([{ clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0 0 0)" }], { duration: 1400, easing: ease });
  else if (el.classList.contains("chart-ring")) el.animate([{ strokeDasharray: "0 100" }, { strokeDasharray: el.getAttribute("stroke-dasharray") ?? "0 100" }], { duration: 1200, easing: ease });
  else el.animate([{ width: "0" }, { width: (el as HTMLElement).style.width }], { duration: 1000, easing: "cubic-bezier(0.22, 1, 0.36, 1)" });
}

export default function ChartAnimator() {
  const path = usePathname();
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const key = `charts:${path}`;
    try { if (sessionStorage.getItem(key)) return; } catch {}
    const watched = new WeakSet<Element>();
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) if (e.isIntersecting) {
        play(e.target);
        io.unobserve(e.target);
        try { sessionStorage.setItem(key, "1"); } catch {}
      }
    }, { threshold: 0.25 });
    const arm = () => document.querySelectorAll(SELECTOR).forEach((el) => { if (!watched.has(el)) { watched.add(el); io.observe(el); } });
    arm();
    // Picks up charts that mount later (the client-measured traffic chart, streamed sections).
    const mo = new MutationObserver(arm);
    mo.observe(document.body, { childList: true, subtree: true });
    return () => { io.disconnect(); mo.disconnect(); };
  }, [path]);
  return null;
}
