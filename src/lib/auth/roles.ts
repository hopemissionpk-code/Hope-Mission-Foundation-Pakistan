// Pure data + logic, no server imports, so it is testable and usable for hiding nav items.
// Hiding is cosmetic only: every server action re-checks with requireAdmin(permission).

export const roles = ["super_admin", "admin", "finance_officer", "project_manager", "chapter_manager", "content_manager", "reports_reviewer"] as const;
export type Role = (typeof roles)[number];

export const roleLabels: Record<Role, string> = {
  super_admin: "Super Admin",
  admin: "Central Admin / President",
  finance_officer: "Finance Admin",
  project_manager: "Project Admin",
  chapter_manager: "Chapter Admin",
  content_manager: "Social Media / Content Admin",
  reports_reviewer: "Reports Reviewer",
};

export type Permission =
  | "dashboard.view"
  | "projects.manage"
  | "chapters.manage"
  | "chapters.approve" // create chapters, approve applications: central only
  | "members.manage"
  | "volunteers.manage"
  | "donations.view"
  | "donations.verify"
  | "content.manage"
  | "messages.manage"
  | "reports.view"
  | "reports.approve"
  | "reports.finance"
  | "settings.manage"
  | "settings.finance" // donation account details
  | "admins.manage"
  | "audit.view"
  | "tasks.use" // tasks they created or are assigned (chapter admins: also their chapter's)
  | "tasks.manage"; // every task

const grants: Record<Exclude<Role, "super_admin">, Permission[]> = {
  admin: ["dashboard.view", "projects.manage", "chapters.manage", "chapters.approve", "members.manage", "volunteers.manage", "donations.view", "content.manage", "messages.manage", "reports.view", "reports.approve", "settings.manage", "audit.view", "tasks.use", "tasks.manage"],
  finance_officer: ["dashboard.view", "donations.view", "donations.verify", "reports.view", "reports.finance", "settings.finance", "tasks.use"],
  project_manager: ["dashboard.view", "projects.manage", "volunteers.manage", "reports.view", "tasks.use"],
  chapter_manager: ["dashboard.view", "chapters.manage", "members.manage", "volunteers.manage", "reports.view", "tasks.use"],
  content_manager: ["dashboard.view", "content.manage", "messages.manage", "tasks.use"],
  reports_reviewer: ["dashboard.view", "reports.view", "reports.approve", "tasks.use"],
};

export function can(role: Role, permission: Permission): boolean {
  return role === "super_admin" || grants[role].includes(permission);
}
