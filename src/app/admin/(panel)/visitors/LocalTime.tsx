"use client";

import { useSyncExternalStore } from "react";

const noSubscribe = () => () => {};

// Formats in the viewer's own time zone; the server doesn't know it, so it renders "…" until hydrated.
export default function LocalTime({ iso }: { iso: string }) {
  const text = useSyncExternalStore(
    noSubscribe,
    () => new Date(iso).toLocaleString(undefined, { weekday: "short", day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" }),
    () => "",
  );
  return <time dateTime={iso}>{text || "…"}</time>;
}
