import type { Metadata } from "next";
import { Manrope, Noto_Nastaliq_Urdu } from "next/font/google";
import { org } from "@/lib/content";
import "./globals.css";

const manrope = Manrope({ variable: "--font-manrope", subsets: ["latin"] });
const nastaliq = Noto_Nastaliq_Urdu({ variable: "--font-nastaliq", subsets: ["arabic"], weight: ["400", "700"] });

export const metadata: Metadata = {
  title: { default: `${org.name} — ${org.taglineEn}`, template: `%s · ${org.short}` },
  description:
    "A welfare, social, non-political and non-profit organization serving humanity and strengthening Pakistan through service, rights and hope.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${manrope.variable} ${nastaliq.variable} h-full antialiased`}>
      {/* Browser extensions (e.g. ColorZilla's cz-shortcut-listen) inject attributes on <body> before hydration. */}
      <body className="flex min-h-full flex-col font-sans" suppressHydrationWarning>{children}</body>
    </html>
  );
}
