import type { Metadata } from "next";
import { org, socials } from "./content";

// The public address. Vercel sets VERCEL_PROJECT_PRODUCTION_URL on every deployment; NEXT_PUBLIC_SITE_URL wins once a custom domain exists.
export const siteUrl = new URL(
  process.env.NEXT_PUBLIC_SITE_URL ?? (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000"),
);

const shareImage = { url: "/about-hero.jpeg", alt: `${org.name} volunteers serving communities in Pakistan` };

// Title, description, canonical URL and social-share cards for one public page.
export function pageMeta({ title, description, path, image = shareImage }: { title?: string; description: string; path: string; image?: { url: string; alt: string } }): Metadata {
  const fullTitle = title ? `${title} · ${org.short}` : `${org.name} — ${org.taglineEn}`;
  return {
    // Left out entirely on the home page, so the site's default title applies (an explicit undefined would remove it).
    ...(title && { title }),
    description,
    alternates: { canonical: path },
    openGraph: { type: "website", siteName: org.name, locale: "en_PK", url: path, title: fullTitle, description, images: [image] },
    twitter: { card: "summary_large_image", site: `@${org.handle}`, title: fullTitle, description, images: [image] },
  };
}

// schema.org data so search engines know who runs the site and how to reach them.
export const organizationJsonLd = {
  "@context": "https://schema.org",
  "@type": "NGO",
  name: org.name,
  alternateName: org.short,
  slogan: org.taglineEn,
  url: siteUrl.href,
  logo: new URL("/logo.png", siteUrl).href,
  email: org.email,
  telephone: "+92-318-0749367",
  areaServed: { "@type": "Country", name: "Pakistan" },
  sameAs: socials.map((s) => s.href),
};
