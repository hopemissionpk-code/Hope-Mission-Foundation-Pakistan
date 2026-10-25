import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { logout } from "@/app/admin/actions";
import { useApi } from "@/lib/api-flags";
import LogoutButton from "./LogoutButton";
import { requireAdmin } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { can, roleLabels, type Permission } from "@/lib/auth/roles";
import AdminNav, { type NavItem } from "./AdminNav";

// Every admin page reads the session per request, so navigation waits on the server.
export const instant = false;
export const metadata: Metadata = { title: { default: "Admin", template: "%s · Admin" }, robots: { index: false } };

// Only modules that exist are listed; each phase adds its own entries.
const waiting = { $in: ["pending", "under_review"] };

// "pending" counts what still needs action (same filters as the dashboard alert cards) for the nav badge.
const nav: (Omit<NavItem, "count"> & { permission: Permission; pending?: { collection: string; filter: object } })[] = [
  { href: "/admin", label: "Dashboard", group: "Overview", permission: "dashboard.view", icon: "grid" },
  { href: "/admin/analytics", label: "Analytics", group: "Overview", permission: "dashboard.view", icon: "chart" },
  { href: "/admin/visitors", label: "Visitors", group: "Overview", permission: "dashboard.view", icon: "eye" },
  { href: "/admin/tasks", label: "Task planner", group: "Overview", permission: "tasks.use", icon: "checklist" },
  { href: "/admin/projects", label: "Projects", group: "Manage", permission: "projects.manage", icon: "package" },
  { href: "/admin/chapters", label: "City chapters", group: "Manage", permission: "chapters.manage", icon: "pin" },
  { href: "/admin/chapter-requests", label: "Chapter requests", group: "Manage", permission: "chapters.approve", icon: "flag", pending: { collection: "chapterRequests", filter: { status: waiting } } },
  { href: "/admin/members", label: "Membership", group: "Manage", permission: "members.manage", icon: "users", pending: { collection: "applications", filter: { kind: "member", status: waiting } } },
  { href: "/admin/volunteers", label: "Volunteers", group: "Manage", permission: "volunteers.manage", icon: "heart", pending: { collection: "applications", filter: { kind: "volunteer", status: waiting } } },
  { href: "/admin/donations", label: "Donations", group: "Manage", permission: "donations.view", icon: "store", pending: { collection: "donations", filter: { status: "pending" } } },
  { href: "/admin/messages", label: "Contact messages", group: "Manage", permission: "messages.manage", icon: "mail", pending: { collection: "messages", filter: { read: false, status: { $ne: "spam" } } } },
  { href: "/admin/users", label: "Admin users", group: "System", permission: "admins.manage", icon: "shield" },
  { href: "/admin/audit", label: "Audit log", group: "System", permission: "audit.view", icon: "clipboard" },
];

async function Shell({ children }: { children: React.ReactNode }) {
  const admin = await requireAdmin();
  const d = await db();
  const items: NavItem[] = await Promise.all(nav.filter((n) => can(admin.role, n.permission)).map(async ({ permission: _, pending, ...n }) => ({
    ...n,
    // A failed count just hides the badge; it must not take the whole panel down.
    count: pending ? await d.collection(pending.collection).countDocuments(pending.filter).catch(() => 0) : 0,
  })));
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
      <aside className="hidden print:!hidden w-64 shrink-0 bg-gradient-to-b from-green-dark to-[#033a1f] p-4 text-white lg:block">
        <div className="sticky top-4">{sidebar}</div>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="print:hidden sticky top-0 z-30 flex items-center justify-between gap-4 border-b border-rule bg-white/85 px-4 py-3 backdrop-blur md:px-8">
          <details className="relative lg:hidden">
            <summary className="flex min-h-11 cursor-pointer list-none items-center rounded-lg border border-rule px-4 text-sm font-semibold">Menu</summary>
            <div className="absolute left-0 z-20 mt-2 max-h-[calc(100dvh-5rem)] w-64 max-w-[calc(100vw-2rem)] overflow-y-auto rounded-2xl bg-gradient-to-b from-green-dark to-[#033a1f] p-4 text-white shadow-xl">{sidebar}</div>
          </details>
          <Link href="/" className="hidden text-sm font-semibold text-muted hover:text-green lg:block">View public site ↗</Link>
          <details className="relative">
            <summary className="flex cursor-pointer list-none items-center gap-3">
              <span className="text-right leading-tight">
                <span className="block text-sm font-bold">{admin.name}</span>
                <span className="block text-xs text-muted">{roleLabels[admin.role]}</span>
              </span>
              <span aria-hidden className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-green to-lime font-bold text-white shadow-sm ring-2 ring-white">{admin.name.charAt(0).toUpperCase()}</span>
            </summary>
            <div className="absolute right-0 z-20 mt-2 w-56 max-w-[calc(100vw-2rem)] rounded-xl border border-rule bg-white p-2 shadow-lg">
              <p className="truncate px-3 py-2 text-xs text-muted">{admin.email}</p>
              {useApi.auth ? <LogoutButton /> : (
                <form action={logout}>
                  <button className="w-full rounded-lg px-3 py-2 text-left text-sm font-semibold text-red hover:bg-paper">Sign out</button>
                </form>
              )}
            </div>
          </details>
        </header>
        <main className="mx-auto w-full max-w-[1400px] flex-1 px-4 py-8 md:px-8">{children}</main>
        <footer className="print:hidden border-t border-rule px-4 py-4 text-center text-xs text-muted md:px-8">Design &amp; developed by <a href="https://www.techcognify.com/" target="_blank" rel="noopener noreferrer" className="font-bold text-green hover:underline">TechCognify</a></footer>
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
