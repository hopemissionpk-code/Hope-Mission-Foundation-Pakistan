import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/seo";

export default function robots(): MetadataRoute.Robots {
  return {
    // Admin pages are also marked noindex; receipts are private links.
    rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/api", "/donate/receipt"] },
    sitemap: new URL("/sitemap.xml", siteUrl).href,
    host: siteUrl.origin,
  };
}
