import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/seo";

// Public pages only; admin pages, receipts and the API are kept out (see robots.ts).
const pages: { path: string; priority: number; changeFrequency: "weekly" | "monthly" }[] = [
  { path: "/", priority: 1, changeFrequency: "weekly" },
  { path: "/donate", priority: 0.9, changeFrequency: "weekly" },
  { path: "/projects", priority: 0.9, changeFrequency: "weekly" },
  { path: "/ongoing-projects", priority: 0.9, changeFrequency: "weekly" },
  { path: "/blood-donation", priority: 0.8, changeFrequency: "monthly" },
  { path: "/blood-donation/register", priority: 0.7, changeFrequency: "monthly" },
  { path: "/blood-donation/host-camp", priority: 0.6, changeFrequency: "monthly" },
  { path: "/blood-donation/need-blood", priority: 0.7, changeFrequency: "weekly" },
  { path: "/about", priority: 0.8, changeFrequency: "monthly" },
  { path: "/get-involved", priority: 0.8, changeFrequency: "monthly" },
  { path: "/join/member", priority: 0.7, changeFrequency: "monthly" },
  { path: "/join/volunteer", priority: 0.7, changeFrequency: "monthly" },
  { path: "/chapters", priority: 0.7, changeFrequency: "monthly" },
  { path: "/structure", priority: 0.5, changeFrequency: "monthly" },
  { path: "/contact", priority: 0.6, changeFrequency: "monthly" },
];

export default function sitemap(): MetadataRoute.Sitemap {
  return pages.map((p) => ({ url: new URL(p.path, siteUrl).href, changeFrequency: p.changeFrequency, priority: p.priority }));
}
