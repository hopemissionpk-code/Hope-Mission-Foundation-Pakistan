import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { logout } from "@/app/admin/actions";
import { useApi } from "@/lib/api-flags";
import LogoutButton from "./LogoutButton";
import { requireAdmin } from "@/lib/auth/session";
import { can, roleLabels, type Permission } from "@/lib/auth/roles";
import AdminNav, { type NavItem } from "./AdminNav";

// Every admin page reads the session per request, so navigation waits on the server.
export const instant = false;
export const metadata: Metadata = { title: { default: "Admin", template: "%s · Admin" }, robots: { index: false } };

// Only modules that exist are listed; each phase adds its own entries.
const nav: (NavItem & { permission: Permission })[] = [
  { href: "/admin", label: "Dashboard", group: "Overview", permission: "dashboard.view" },
  { href: "/admin/visitors", label: "Visitors", group: "Overview", permission: "dashboard.view" },
  { href: "/admin/projects", label: "Projects", group: "Manage", permission: "projects.manage" },
  { href: "/admin/chapters", label: "City chapters", group: "Manage", permission: "chapters.manage" },
  { href: "/admin/chapter-requests", label: "Chapter requests", group: "Manage", permission: "chapters.approve" },
  { href: "/admin/members", label: "Membership", group: "Manage", permission: "members.manage" },
  { href: "/admin/volunteers", label: "Volunteers", group: "Manage", permission: "volunteers.manage" },
  { href: "/admin/donations", label: "Donations", group: "Manage", permission: "donations.view" },
  { href: "/admin/messages", label: "Contact messages", group: "Manage", permission: "messages.manage" },
  { href: "/admin/users", label: "Admin users", group: "System", permission: "admins.manage" },
  { href: "/admin/audit", label: "Audit log", group: "System", permission: "audit.view" },
];

async function Shell({ children }: { children: React.ReactNode }) {
  const admin = await requireAdmin();
  const items = nav.filter((n) => can(admin.role, n.permission)).map(({ permission: _, ...n }) => n);
  const sidebar = (
    <>
      <Link href="/admin" className="flex items-center gap-3 px-3">
        <Image src="/logo.png" alt="" width={40} height={40} className="rounded-full bg-white" />
        <span className="leading-tight">
          <span className="block font-extrabold">Hope Mission</span>
          <span className="block text-xs text-white/60">Admin portal</span>
        </span>
      </Link>
      <div className="mt-8"><AdminNav items={items} /></div>
    </>
  );
  return (
    <div className="flex min-h-screen bg-paper">
      <aside className="hidden print:!hidden w-64 shrink-0 bg-green-dark p-4 text-white lg:block">
        <div className="sticky top-4">{sidebar}</div>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="print:hidden flex items-center justify-between gap-4 border-b border-rule bg-white px-4 py-3 md:px-8">
          <details className="relative lg:hidden">
            <summary className="cursor-pointer list-none rounded-lg border border-rule px-3 py-2 text-sm font-semibold">Menu</summary>
            <div className="absolute left-0 z-20 mt-2 w-64 rounded-xl bg-green-dark p-4 text-white shadow-xl">{sidebar}</div>
          </details>
          <Link href="/" className="hidden text-sm font-semibold text-muted hover:text-green lg:block">View public site ↗</Link>
          <details className="relative">
            <summary className="flex cursor-pointer list-none items-center gap-3">
              <span className="text-right leading-tight">
                <span className="block text-sm font-bold">{admin.name}</span>
                <span className="block text-xs text-muted">{roleLabels[admin.role]}</span>
              </span>
              <span aria-hidden className="flex h-9 w-9 items-center justify-center rounded-full bg-mint font-bold text-green">{admin.name.charAt(0).toUpperCase()}</span>
            </summary>
            <div className="absolute right-0 z-20 mt-2 w-56 rounded-xl border border-rule bg-white p-2 shadow-lg">
              <p className="truncate px-3 py-2 text-xs text-muted">{admin.email}</p>
              {useApi.auth ? <LogoutButton /> : (
                <form action={logout}>
                  <button className="w-full rounded-lg px-3 py-2 text-left text-sm font-semibold text-red hover:bg-paper">Sign out</button>
                </form>
              )}
            </div>
          </details>
        </header>
        <main className="flex-1 px-4 py-8 md:px-8">{children}</main>
      </div>
    </div>
  );
}

export default function PanelLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<div className="min-h-screen animate-pulse bg-paper" />}>
      <Shell>{children}</Shell>
    </Suspense>
  );
}
