import { NextResponse, type NextRequest } from "next/server";
import { clientIpFrom } from "@/lib/client-ip";
import { db } from "@/lib/db";
import { isReceiptToken } from "@/lib/submissions";
import { SESSION_COOKIE, verifySessionJwt } from "@/lib/auth/sessions";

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
  // Forged, altered or expired JWTs go straight to the login page. Still optimistic: requireAdmin() on the server
  // also checks the session exists in the database (logout, deactivation).
  const jwt = request.cookies.get(SESSION_COOKIE)?.value;
  if (!jwt || !verifySessionJwt(jwt)) return NextResponse.redirect(new URL("/admin/login", request.url));
}

export const config = { matcher: ["/admin", "/admin/((?!login).*)", "/api/v1/:path*", "/donate/receipt/:token"] };
