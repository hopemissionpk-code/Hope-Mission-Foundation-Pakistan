import type { Metadata } from "next";
import { Hanken_Grotesk, Noto_Nastaliq_Urdu } from "next/font/google";
import { org } from "@/lib/content";
import { siteUrl } from "@/lib/seo";
import "./globals.css";

const hanken = Hanken_Grotesk({ variable: "--font-hanken", subsets: ["latin"] });
const nastaliq = Noto_Nastaliq_Urdu({ variable: "--font-nastaliq", subsets: ["arabic"], weight: ["400", "700"] });

export const metadata: Metadata = {
  metadataBase: siteUrl,
  title: { default: `${org.name} — ${org.taglineEn}`, template: `%s · ${org.short}` },
  applicationName: org.name,
  keywords: ["Hope Mission Foundation", "Hope Mission Pakistan", "NGO Pakistan", "charity Pakistan", "donate Pakistan", "volunteer Pakistan", "welfare organization", "human rights Pakistan"],
  authors: [{ name: org.name }],
  formatDetection: { telephone: false },
  description:
    "A welfare, social, non-political and non-profit organization serving humanity and strengthening Pakistan through service, rights and hope.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-PK" className={`${hanken.variable} ${nastaliq.variable} h-full scroll-smooth antialiased`} data-scroll-behavior="smooth">
      {/* Browser extensions (e.g. ColorZilla's cz-shortcut-listen) inject attributes on <body> before hydration. */}
      <body className="flex min-h-full flex-col font-sans" suppressHydrationWarning>{children}</body>
    </html>
  );
}
