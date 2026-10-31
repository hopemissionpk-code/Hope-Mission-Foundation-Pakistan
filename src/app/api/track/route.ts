import { db } from "@/lib/db";
import { compact } from "@/lib/models";
import { clientIpFrom } from "@/lib/client-ip";
import { allowSubmission } from "@/lib/submissions";

const BOT = /bot|crawl|spider|slurp|preview|headless|lighthouse/i;
// Per IP per hour. High because many visitors can share one mobile-carrier IP; extra views are silently dropped.
const MAX_VIEWS_PER_HOUR = 300;
const clip = (v: unknown, max: number) => (typeof v === "string" ? v.slice(0, max) : "");

// Records one public page view. Location comes from Vercel's geo headers; the IP itself is never stored.
export async function POST(req: Request) {
  const ua = req.headers.get("user-agent") ?? "";
  if (BOT.test(ua)) return new Response(null, { status: 204 });
  const body = await req.json().catch(() => null);
  const path = clip(body?.path, 300).replace(/^\/+/, "/"); // "//admin" is still an admin path
  const sessionId = clip(body?.sessionId, 40);
  if (!path.startsWith("/") || path.toLowerCase().startsWith("/admin") || !sessionId) return new Response(null, { status: 400 });
  if (!(await allowSubmission(await db(), "view", clientIpFrom(req.headers), MAX_VIEWS_PER_HOUR))) return new Response(null, { status: 204 });

  let source = "";
  try {
    const host = new URL(clip(body?.referrer, 500)).hostname.replace(/^www\./, "");
    if (host !== new URL(req.url).hostname) source = host;
  } catch {}
  // Vercel percent-encodes these; a malformed value is treated as unknown rather than crashing the view.
  const geo = (h: string) => {
    try {
      return clip(decodeURIComponent(req.headers.get(h) ?? ""), 100);
    } catch {
      return "";
    }
  };
  await (await db()).collection("pageViews").insertOne(compact({
    at: new Date(),
    sessionId,
    path,
    source,
    city: geo("x-vercel-ip-city"),
    region: geo("x-vercel-ip-country-region"),
    country: geo("x-vercel-ip-country"),
    device: /mobile|android|iphone/i.test(ua) ? "Mobile" : "Desktop",
  }));
  return new Response(null, { status: 204 });
}
