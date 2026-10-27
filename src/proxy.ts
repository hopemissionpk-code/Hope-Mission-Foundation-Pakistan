import { NextResponse, type NextRequest } from "next/server";
import { clientIpFrom } from "@/lib/client-ip";
import { db } from "@/lib/db";
import { isReceiptToken } from "@/lib/submissions";

export async function proxy(request: NextRequest) {
  // An unknown receipt must be a real 404. The page streams, so its own notFound() comes after a 200 is sent;
  // rewriting to a path with no route renders the not-found page with a 404 status instead.
  if (request.nextUrl.pathname.startsWith("/donate/receipt/")) {
    const token = request.nextUrl.pathname.slice("/donate/receipt/".length);
    const found = isReceiptToken(token) && (await (await db()).collection("donations").findOne({ token }, { projection: { _id: 1 } }));
    return found ? NextResponse.next() : NextResponse.rewrite(new URL("/donate/receipt-not-found", request.url));
  }
  // Requests rewritten to the Express API carry the visitor's IP, signed with a shared secret.
  // Whatever the visitor sent in these headers is replaced, so they cannot pick their own IP.
  if (request.nextUrl.pathname.startsWith("/api/v1/")) {
    const headers = new Headers(request.headers);
    headers.delete("x-hm-client-ip");
    headers.delete("x-hm-proxy-secret");
    if (process.env.API_PROXY_SECRET) {
      headers.set("x-hm-client-ip", clientIpFrom(request.headers));
      headers.set("x-hm-proxy-secret", process.env.API_PROXY_SECRET);
    }
    return NextResponse.next({ request: { headers } });
  }
  // Optimistic check only (cookie present). Real validation happens in requireAdmin() on the server.
  if (!request.cookies.has("hm_admin")) return NextResponse.redirect(new URL("/admin/login", request.url));
}

export const config = { matcher: ["/admin", "/admin/((?!login).*)", "/api/v1/:path*", "/donate/receipt/:token"] };
