import type { NextConfig } from "next";

const dev = process.env.NODE_ENV !== "production";
// Uploaded images live in Supabase Storage (public bucket); allow exactly that project's host, if set.
const supabase = (() => {
  try {
    return process.env.NEXT_PUBLIC_SUPABASE_URL ? new URL(process.env.NEXT_PUBLIC_SUPABASE_URL) : null;
  } catch {
    return null;
  }
})();
// Everything (fonts, images, scripts) is served from our own origin; nothing is embedded from elsewhere.
// shortcut: 'unsafe-inline' scripts, because nonces would force every public page to render per request
// (losing static/PPR caching); upgrade to the nonce setup in docs/01-app/02-guides/content-security-policy.md if
// the site ever renders user-supplied HTML. 'unsafe-eval' is dev-only (React debugging).
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${dev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  `img-src 'self' data: blob:${supabase ? ` ${supabase.origin}` : ""}`,
  "font-src 'self'",
  "connect-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  // No upgrade-insecure-requests: HSTS already forces HTTPS in production, and it broke plain-http `next start`.
].join("; ");

export const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  ...(dev ? [] : [{ key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" }]),
];

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  images: {
    formats: ["image/avif", "image/webp"],
    remotePatterns: supabase ? [{ protocol: "https", hostname: supabase.hostname, pathname: "/storage/v1/object/public/**" }] : [],
  },
  partialPrefetching: true,
  // Admin lists must show new rows quickly; the default keeps prefetched pages in the browser for 5 minutes.
  experimental: { staleTimes: { static: 30 }, serverActions: { bodySizeLimit: "2mb" } },
  // The Express API is served on this same origin, so the admin cookie and same-origin checks just work.
  // Off unless API_URL is set (e.g. http://localhost:4000).
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
  async rewrites() {
    return process.env.API_URL ? [{ source: "/api/v1/:path*", destination: `${process.env.API_URL}/api/v1/:path*` }] : [];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
