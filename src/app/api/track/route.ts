import { db } from "@/lib/db";
import { compact } from "@/lib/models";

const BOT = /bot|crawl|spider|slurp|preview|headless|lighthouse/i;
const clip = (v: unknown, max: number) => (typeof v === "string" ? v.slice(0, max) : "");

// Records one public page view. Location comes from Vercel's geo headers; the IP itself is never stored.
export async function POST(req: Request) {
  const ua = req.headers.get("user-agent") ?? "";
  if (BOT.test(ua)) return new Response(null, { status: 204 });
  const body = await req.json().catch(() => null);
  const path = clip(body?.path, 300);
  const sessionId = clip(body?.sessionId, 40);
  if (!path.startsWith("/") || path.startsWith("/admin") || !sessionId) return new Response(null, { status: 400 });

  let source = "";
  try {
    const host = new URL(clip(body?.referrer, 500)).hostname.replace(/^www\./, "");
    if (host !== new URL(req.url).hostname) source = host;
  } catch {}
  const geo = (h: string) => decodeURIComponent(req.headers.get(h) ?? "");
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
