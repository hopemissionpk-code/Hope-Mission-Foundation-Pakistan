import Image from "next/image";
import Link from "next/link";
import { nav, org, socials } from "@/lib/content";

export default function SiteFooter() {
  return (
    <footer className="bg-green-dark text-white/75">
      <div className="grid wrap gap-12 py-16 md:grid-cols-[1.4fr_1fr_1fr]">
        <div>
          <div className="flex items-center gap-3">
            <Image src="/logo.png" alt="" width={52} height={52} />
            <p className="font-extrabold text-white">{org.name}</p>
          </div>
          <p className="mt-5 max-w-sm text-sm leading-relaxed">
            A welfare, social, non-political and non-profit organization.
          </p>
          <p className="mt-2 font-urdu text-lg text-lime" lang="ur" dir="rtl">{org.taglineUr}</p>
        </div>

        <div>
          <h2 className="text-xs font-bold uppercase tracking-[0.18em] text-lime">Explore</h2>
          <ul className="mt-4 space-y-2 text-sm">
            {[...nav, { href: "/get-involved", label: "Get involved" }].map((n) => (
              <li key={n.href}><Link href={n.href} className="hover:text-white">{n.label}</Link></li>
            ))}
          </ul>
        </div>

        <div>
          <h2 className="text-xs font-bold uppercase tracking-[0.18em] text-lime">Reach us</h2>
          <ul className="mt-4 space-y-2 text-sm">
            <li><a href={`tel:${org.phone.replace("-", "")}`} className="hover:text-white">{org.phone}</a></li>
            <li><a href={`mailto:${org.email}`} className="hover:text-white">{org.email}</a></li>
          </ul>
          <ul className="mt-5 flex flex-wrap gap-x-4 gap-y-2 text-sm">
            {socials.map((s) => (
              <li key={s.name}><a href={s.href} className="underline decoration-white/30 underline-offset-4 hover:text-white">{s.name}</a></li>
            ))}
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10">
        <p className="wrap py-5 text-xs text-white/50">
          © {org.name}. {org.taglineEn}.
        </p>
      </div>
    </footer>
  );
}
