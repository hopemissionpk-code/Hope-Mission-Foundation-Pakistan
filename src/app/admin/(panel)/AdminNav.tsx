"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import Icon from "@/components/Icon";

export type NavItem = { href: string; label: string; group: string; icon: string; count?: number; pendingHref?: string };

export default function AdminNav({ items }: { items: NavItem[] }) {
  const path = usePathname();
  const active = (href: string) => (href === "/admin" ? path === href : path.startsWith(href));
  const groups = [...new Set(items.map((i) => i.group))];
  return (
    // On mobile the nav sits in a <details> drawer that stays mounted; close it after a link is tapped.
    <nav aria-label="Admin" onClick={(e) => (e.target as Element).closest("a") && e.currentTarget.closest("details")?.removeAttribute("open")} className="grid gap-6">
      {groups.map((g) => (
        <div key={g}>
          <p className="px-3 text-[11px] font-bold uppercase tracking-widest text-white/50">{g}</p>
          <ul className="mt-2 grid gap-0.5">
            {items.filter((i) => i.group === g).map((i) => (
              <li key={i.href}>
                <Link
                  // With something waiting, go straight to it.
                  href={i.count && i.pendingHref ? i.pendingHref : i.href}
                  aria-current={active(i.href) ? "page" : undefined}
                  className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition ${active(i.href) ? "bg-white text-green-dark shadow-md shadow-black/10" : "text-white/80 hover:bg-white/10 hover:text-white"}`}
                >
                  <Icon name={i.icon} className={`h-[18px] w-[18px] shrink-0 ${active(i.href) ? "text-green" : "text-lime/80"}`} />
                  {i.label}
                  {!!i.count && <span aria-label={`${i.count} waiting`} className="ml-auto min-w-5 rounded-full bg-red px-1.5 py-0.5 text-center text-[11px] font-bold leading-none text-white">{i.count > 99 ? "99+" : i.count}</span>}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </nav>
  );
}
