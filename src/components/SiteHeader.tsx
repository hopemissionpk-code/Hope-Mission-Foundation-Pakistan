"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import Icon from "@/components/Icon";
import { brandColors, socialIcons } from "@/components/SiteFooter";
import { nav, org, socials } from "@/lib/content";

// Links shown directly on desktop; the rest go under "More" (Home is the logo). Phones list every link.
const primary = ["/about", "/projects", "/blood-donation", "/get-involved"];
const mainNav = nav.filter((n) => primary.includes(n.href));
const moreNav = nav.filter((n) => n.href !== "/" && !primary.includes(n.href));

export default function SiteHeader() {
  const path = usePathname();
  const active = (href: string) => (href === "/" ? path === "/" : path.startsWith(href));
  return (
    <header className="bg-white shadow-sm print:hidden supports-[backdrop-filter]:sticky supports-[backdrop-filter]:top-0 supports-[backdrop-filter]:z-30">
      {/* Top bar: contact and socials */}
      <div className="hidden bg-green text-[15px] text-white md:block">
        <div className="wrap flex items-stretch justify-between">
          <div className="flex items-center gap-8 py-3.5">
            <a href={`mailto:${org.email}`} className="flex items-center gap-2 hover:text-lime">
              <Icon name="mail" className="h-[18px] w-[18px]" />
              {org.email}
            </a>
            <a href={`tel:${org.phone.replace("-", "")}`} className="flex items-center gap-2 hover:text-lime">
              <Icon name="phone" className="h-[18px] w-[18px]" />
              {org.phone}
            </a>
          </div>
          <div className="flex items-stretch">
            <ul className="hidden items-center gap-2 lg:flex">
              {socials.map((s) => (
                <li key={s.name}>
                  <a href={s.href} aria-label={s.name} title={s.name} style={{ color: brandColors[s.name] }} className="flex h-7 w-7 items-center justify-center rounded-full bg-white [--ig:url(#ig-grad)] transition motion-safe:hover:-translate-y-0.5">
                    <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" aria-hidden>{socialIcons[s.name]}</svg>
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      {/* Main bar */}
      <div className="wrap flex items-center justify-between gap-6 py-3">
        <Link href="/" className="flex shrink-0 items-center gap-3 lg:mr-8">
          <Image src="/logo.png" alt="" width={72} height={72} priority className="h-14 w-14 md:h-16 md:w-16" />
          <span className="leading-tight">
            <span className="block text-lg font-extrabold text-green md:text-xl">Hope Mission</span>
            <span className="block text-sm font-bold tracking-wide text-navy">Foundation Pakistan</span>
          </span>
        </Link>

        <nav aria-label="Main" className="hidden items-center gap-6 text-[15px] font-bold text-navy lg:flex xl:gap-9 xl:text-base">
          {mainNav.map((n) => (
            <Link key={n.href} href={n.href} aria-current={active(n.href) ? "page" : undefined} className={`border-b-2 py-1 transition hover:text-green ${active(n.href) ? "border-green text-green" : "border-transparent"}`}>{n.label}</Link>
          ))}
          <details onMouseLeave={(e) => e.currentTarget.removeAttribute("open")} className="relative">
            <summary className={`flex cursor-pointer list-none items-center gap-1.5 border-b-2 py-1 transition hover:text-green focus-visible:outline-2 focus-visible:outline-green ${moreNav.some((n) => active(n.href)) ? "border-green text-green" : "border-transparent"}`}>
              More <span className="text-[10px]" aria-hidden>▼</span>
            </summary>
            {/* Padding, not margin, so the pointer never leaves the menu on its way down. */}
            <div onClick={(e) => (e.target as Element).closest("a") && e.currentTarget.parentElement?.removeAttribute("open")} className="absolute right-0 z-40 w-56 pt-2">
              <div className="flex flex-col rounded-xl border border-rule bg-white p-2 text-sm font-semibold shadow-lg">
                {moreNav.map((n) => (
                  <Link key={n.href} href={n.href} aria-current={active(n.href) ? "page" : undefined} className={`rounded-lg px-3 py-3 hover:bg-paper ${active(n.href) ? "bg-mint text-green" : ""}`}>{n.label}</Link>
                ))}
              </div>
            </div>
          </details>
        </nav>

        <Link href="/donate" className="hidden items-center gap-2 rounded-md bg-red px-5 py-3 font-bold text-white shadow-sm hover:bg-red-bright lg:flex">
          Donate now <span aria-hidden>→</span>
        </Link>

        {/* No-JS mobile menu */}
        <details className="relative lg:hidden">
          <summary className="flex min-h-11 cursor-pointer list-none items-center rounded-full border border-navy/20 px-5 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-green">Menu</summary>
          {/* Close after a link is tapped; the header stays mounted across client navigations. */}
          <nav aria-label="Main" onClick={(e) => (e.target as Element).closest("a") && e.currentTarget.parentElement?.removeAttribute("open")} className="absolute right-0 z-40 mt-2 flex w-56 max-w-[calc(100vw-2.5rem)] flex-col rounded-xl border border-rule bg-white p-2 text-sm font-semibold shadow-lg">
            {nav.map((n) => (
              <Link key={n.href} href={n.href} aria-current={active(n.href) ? "page" : undefined} className={`rounded-lg px-3 py-3 hover:bg-paper ${active(n.href) ? "bg-mint text-green" : ""}`}>{n.label}</Link>
            ))}
            <Link href="/donate" className="mt-1 rounded-lg bg-red px-3 py-3 text-white">Donate now</Link>
          </nav>
        </details>
      </div>
      <span className="sr-only">{org.name}</span>
    </header>
  );
}
