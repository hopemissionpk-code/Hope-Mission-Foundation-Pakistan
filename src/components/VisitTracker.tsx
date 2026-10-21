"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

let lastSent = "";

// Sends one page view per route change; the session id groups a visitor's pages until the tab closes.
export default function VisitTracker() {
  const path = usePathname();
  useEffect(() => {
    // Dev mode runs effects twice; never log the same page twice in a row.
    if (path === lastSent) return;
    lastSent = path;
    let sessionId = "";
    try {
      sessionId = sessionStorage.getItem("hm_visit") ?? "";
      if (!sessionId) sessionStorage.setItem("hm_visit", (sessionId = crypto.randomUUID()));
    } catch {
      return;
    }
    const body = JSON.stringify({ path: path + location.search, referrer: document.referrer, sessionId });
    navigator.sendBeacon?.("/api/track", new Blob([body], { type: "application/json" })) ||
      fetch("/api/track", { method: "POST", body, keepalive: true }).catch(() => {});
  }, [path]);
  return null;
}
