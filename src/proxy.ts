import { NextResponse, type NextRequest } from "next/server";

// Optimistic check only (cookie present). Real validation happens in requireAdmin() on the server.
export function proxy(request: NextRequest) {
  if (!request.cookies.has("hm_admin")) return NextResponse.redirect(new URL("/admin/login", request.url));
}

export const config = { matcher: ["/admin", "/admin/((?!login).*)"] };
