"use client";

import { useEffect, useState } from "react";
import { PhotoSlot } from "@/components/ui";

const INTERVAL = 3000;

// Photos cross-fade in place; pauses on hover and for reduced motion, like HeroCarousel.
export default function StoryCarousel({ photos, className = "" }: { photos: { label: string; src: string }[]; className?: string }) {
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setTimeout(() => setI((n) => (n + 1) % photos.length), INTERVAL);
    return () => clearTimeout(t);
  }, [i, paused, photos.length]);

  return (
    <div
      className={`relative overflow-hidden rounded-2xl ${className}`}
      aria-roledescription="carousel"
      aria-label="Our story in photos"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      {photos.map((p, n) => (
        <div
          key={p.src}
          aria-hidden={n !== i}
          className={`absolute inset-0 transition-opacity duration-700 motion-reduce:transition-none ${n === i ? "opacity-100" : "opacity-0"}`}
        >
          <PhotoSlot label={p.label} src={p.src} preload={n === 0} sizes="(min-width: 768px) 40vw, 100vw" className="h-full" />
        </div>
      ))}
      <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 gap-2">
        {photos.map((p, n) => (
          <button
            key={p.src}
            type="button"
            onClick={() => setI(n)}
            aria-label={`Show photo: ${p.label}`}
            aria-current={n === i}
            className={`h-2 rounded-full transition-all ${n === i ? "w-6 bg-white" : "w-2 bg-white/60"}`}
          />
        ))}
      </div>
    </div>
  );
}
