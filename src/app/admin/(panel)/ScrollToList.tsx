"use client";

import { useSearchParams } from "next/navigation";
import { useEffect } from "react";

// Whenever a list gets filtered (link, card or filter form), slide down to the list (the element with id="list").
export default function ScrollToList() {
  const sp = useSearchParams();
  const filtered = [...sp.entries()].some(([k, v]) => k !== "page" && v);
  const key = sp.toString();
  useEffect(() => {
    if (!filtered) return;
    const t = setTimeout(() => document.getElementById("list")?.scrollIntoView({ behavior: "smooth", block: "start" }), 100);
    return () => clearTimeout(t);
  }, [filtered, key]);
  return null;
}
