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
import ChartAnimator from "./ChartAnimator";
import Toaster from "./Toaster";
import ScrollToList from "./ScrollToList";

// Every admin page reads the session per request, so navigation waits on the server.
export const instant = false;
export const metadata: Metadata = { title: { default: "Admin", template: "%s · Admin" }, robots: { index: false } };

// Only modules that exist are listed; each phase adds its own entries.
const waiting = { $in: ["pending", "under_review"] };

// "pending" counts what still needs action (same filters as the dashboard alert cards) for the nav badge.
const nav: (Omit<NavItem, "count"> & { permission: Permission; pending?: { collection: string; filter: object; href: string }; hideFor?: Permission })[] = [
  { href: "/admin", label: "Dashboard", group: "Overview", permission: "dashboard.view", icon: "grid" },
  { href: "/admin/analytics", label: "Analytics", group: "Overview", permission: "dashboard.view", icon: "chart" },
  { href: "/admin/visitors", label: "Visitors", group: "Overview", permission: "dashboard.view", icon: "eye" },
  { href: "/admin/tasks", label: "Monthly Tasks", group: "Overview", permission: "tasks.use", icon: "checklist" },
  { href: "/admin/projects", label: "Projects", group: "Manage", permission: "projects.manage", icon: "package" },
  { href: "/admin/hero", label: "Home slides", group: "Manage", permission: "content.manage", icon: "image" },
  { href: "/admin/chapters", label: "City chapters", group: "Manage", permission: "chapters.manage", hideFor: "chapters.approve", icon: "pin" },
  { href: "/admin/chapter-requests", label: "City chapters", group: "Manage", permission: "chapters.approve", icon: "flag", pending: { collection: "chapterRequests", filter: { status: waiting }, href: "/admin/chapter-requests?status=waiting" } },
  { href: "/admin/members", label: "Membership", group: "Manage", permission: "members.manage", icon: "users", pending: { collection: "applications", filter: { kind: "member", status: waiting }, href: "/admin/members?status=waiting" } },
  { href: "/admin/volunteers", label: "Volunteers", group: "Manage", permission: "volunteers.manage", icon: "heart", pending: { collection: "applications", filter: { kind: "volunteer", status: waiting }, href: "/admin/volunteers?status=waiting" } },
  { href: "/admin/blood-donors", label: "Blood donation", group: "Manage", permission: "volunteers.manage", icon: "heart", pending: { collection: "bloodRequests", filter: { status: "new" }, href: "/admin/blood-donors?view=patient" } },
  { href: "/admin/donations", label: "Donations", group: "Manage", permission: "donations.view", icon: "store", pending: { collection: "donations", filter: { status: "pending" }, href: "/admin/donations?status=pending" } },
  { href: "/admin/messages", label: "Contact messages", group: "Manage", permission: "messages.manage", icon: "mail", pending: { collection: "messages", filter: { read: false, status: { $ne: "spam" } }, href: "/admin/messages?unread=1" } },
  { href: "/admin/users", label: "Admin users", group: "System", permission: "admins.manage", icon: "shield" },
  { href: "/admin/audit", label: "Audit log", group: "System", permission: "audit.view", icon: "clipboard" },
];

async function Shell({ children }: { children: React.ReactNode }) {
  const admin = await requireAdmin();
  const d = await db();
  const items: NavItem[] = await Promise.all(nav.filter((n) => can(admin.role, n.permission) && !(n.hideFor && can(admin.role, n.hideFor))).map(async ({ permission: _, hideFor: __, pending, ...n }) => ({
    ...n,
    // A failed count just hides the badge; it must not take the whole panel down.
    count: pending ? await d.collection(pending.collection).countDocuments(pending.filter).catch(() => 0) : 0,
    pendingHref: pending?.href,
  })));
  // Blood: open whichever request tab actually has the new ones.
  const blood = items.find((i) => i.href === "/admin/blood-donors");
  if (blood?.count && !(await d.collection("bloodRequests").countDocuments({ status: "new", type: "patient" }))) blood.pendingHref = "/admin/blood-donors?view=camp";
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
    <div className="admin-glass flex min-h-screen">
      <aside className="hidden print:!hidden sticky top-4 m-4 mr-0 h-[calc(100dvh-2rem)] w-64 shrink-0 overflow-y-auto rounded-3xl border border-white/10 bg-gradient-to-b from-green-dark to-[#033a1f] p-4 text-white shadow-2xl shadow-black/30 lg:block">
        {sidebar}
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="print:hidden sticky top-0 z-30 flex items-center justify-between gap-4 mx-4 mt-4 rounded-2xl border border-black/5 bg-white px-4 py-3 shadow-sm md:mx-8 md:px-6">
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
              <Link href="/admin/security" className="block rounded-lg px-3 py-2 text-sm font-semibold hover:bg-paper">Two-factor authentication</Link>
              {useApi.auth ? <LogoutButton /> : (
                <form action={logout}>
                  <button className="w-full rounded-lg px-3 py-2 text-left text-sm font-semibold text-red hover:bg-paper">Sign out</button>
                </form>
              )}
            </div>
          </details>
        </header>
        <main className="w-full flex-1 px-4 py-8 md:px-8">{children}</main>
      </div>
    </div>
  );
}

export default function PanelLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <ChartAnimator />
      <Toaster />
      <Suspense><ScrollToList /></Suspense>
      <Suspense fallback={<div className="min-h-screen animate-pulse bg-paper" />}>
        <Shell>{children}</Shell>
      </Suspense>
    </>
  );
}
