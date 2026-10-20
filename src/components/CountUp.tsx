"use client";

import { useEffect, useRef, useState } from "react";

const DURATION = 1600;

// Counts a figure like "12,450" or "500+" up from 0 the first time it scrolls into view.
// Server HTML holds the final value, so no-JS and reduced-motion users just see the number.
export default function CountUp({ value }: { value: string }) {
  const [, prefix = "", digits = "", suffix = ""] = value.match(/^(\D*)([\d,]+)(.*)$/) ?? [];
  const target = Number(digits.replace(/,/g, ""));
  const ref = useRef<HTMLSpanElement>(null);
  const [shown, setShown] = useState<number | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || !target || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    setShown(0); // start from zero once hydrated so the final number doesn't flash before counting
    let frame = 0;
    const io = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      io.disconnect();
      const start = performance.now();
      const tick = (now: number) => {
        const t = Math.min(1, (now - start) / DURATION);
        setShown(Math.round(target * (1 - (1 - t) ** 3))); // ease-out cubic
        if (t < 1) frame = requestAnimationFrame(tick);
      };
      frame = requestAnimationFrame(tick);
    }, { threshold: 0.4 });
    io.observe(el);
    return () => {
      io.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [target]);

  if (!digits) return <>{value}</>;
  return (
    <>
      <span className="sr-only">{value}</span>
      <span ref={ref} aria-hidden>
        {prefix}
        {(shown ?? target).toLocaleString("en-US")}
        {suffix}
      </span>
    </>
  );
}
