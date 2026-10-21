"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export type NavItem = { href: string; label: string; group: string };

export default function AdminNav({ items }: { items: NavItem[] }) {
  const path = usePathname();
  const active = (href: string) => (href === "/admin" ? path === href : path.startsWith(href));
  const groups = [...new Set(items.map((i) => i.group))];
  return (
    <nav aria-label="Admin" className="grid gap-6">
      {groups.map((g) => (
        <div key={g}>
          <p className="px-3 text-[11px] font-bold uppercase tracking-widest text-white/50">{g}</p>
          <ul className="mt-2 grid gap-0.5">
            {items.filter((i) => i.group === g).map((i) => (
              <li key={i.href}>
                <Link
                  href={i.href}
                  aria-current={active(i.href) ? "page" : undefined}
                  className={`block rounded-lg px-3 py-2 text-sm font-semibold transition ${active(i.href) ? "bg-white text-green-dark" : "text-white/85 hover:bg-white/10"}`}
                >
                  {i.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </nav>
  );
}
