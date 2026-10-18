import Image from "next/image";
import Link from "next/link";
import { nav, org } from "@/lib/content";

export default function SiteHeader() {
  return (
    <header className="border-b border-rule bg-paper/95 backdrop-blur supports-[backdrop-filter]:sticky supports-[backdrop-filter]:top-0 supports-[backdrop-filter]:z-30">
      <div className="flex wrap items-center justify-between gap-6 py-3">
        <Link href="/" className="flex items-center gap-3">
          <Image src="/logo.png" alt="" width={72} height={72} priority className="h-14 w-14 md:h-[72px] md:w-[72px]" />
          <span className="leading-tight">
            <span className="block text-lg font-extrabold text-green md:text-xl">Hope Mission</span>
            <span className="block text-sm font-bold tracking-wide text-navy">Foundation Pakistan</span>
          </span>
        </Link>

        <nav aria-label="Main" className="hidden items-center gap-7 text-sm font-semibold lg:flex">
          {nav.map((n) => (
            <Link key={n.href} href={n.href} className="hover:text-green">{n.label}</Link>
          ))}
          <Link href="/get-involved" className="rounded-full bg-red px-5 py-2.5 text-white hover:bg-red-bright">Get involved</Link>
        </nav>

        {/* No-JS mobile menu */}
        <details className="relative lg:hidden">
          <summary className="cursor-pointer list-none rounded-full border border-navy/20 px-4 py-2 text-sm font-semibold">Menu</summary>
          <nav aria-label="Main" className="absolute right-0 mt-2 flex w-56 flex-col rounded-xl border border-rule bg-white p-2 text-sm font-semibold shadow-lg">
            {nav.map((n) => (
              <Link key={n.href} href={n.href} className="rounded-lg px-3 py-2.5 hover:bg-paper">{n.label}</Link>
            ))}
            <Link href="/get-involved" className="mt-1 rounded-lg bg-red px-3 py-2.5 text-white">Get involved</Link>
          </nav>
        </details>
      </div>
      <span className="sr-only">{org.name}</span>
    </header>
  );
}
