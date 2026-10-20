"use client";

import { useEffect, useRef, useState } from "react";

// Marks the list with data-seen once it scrolls into view, so CSS can start delayed animations from that moment.
export default function InView({ className, children }: { className?: string; children: React.ReactNode }) {
  const ref = useRef<HTMLOListElement>(null);
  const [seen, setSeen] = useState(false);

  useEffect(() => {
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) { setSeen(true); io.disconnect(); }
    }, { threshold: 0.2 });
    io.observe(ref.current!);
    return () => io.disconnect();
  }, []);

  return <ol ref={ref} data-seen={seen || undefined} className={className}>{children}</ol>;
}
