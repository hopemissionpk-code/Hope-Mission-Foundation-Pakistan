import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  images: { formats: ["image/avif", "image/webp"] },
  partialPrefetching: true,
  // Admin lists must show new rows quickly; the default keeps prefetched pages in the browser for 5 minutes.
  experimental: { staleTimes: { static: 30 }, serverActions: { bodySizeLimit: "2mb" } },
  // The Express API is served on this same origin, so the admin cookie and same-origin checks just work.
  // Off unless API_URL is set (e.g. http://localhost:4000).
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
