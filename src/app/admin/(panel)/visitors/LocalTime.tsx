"use client";

import { useEffect, useState } from "react";

// Formats in the viewer's own time zone; the server doesn't know it, so this runs after mount.
export default function LocalTime({ iso }: { iso: string }) {
  const [text, setText] = useState("");
  useEffect(() => setText(new Date(iso).toLocaleString(undefined, { weekday: "short", day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" })), [iso]);
  return <time dateTime={iso}>{text || "…"}</time>;
}
