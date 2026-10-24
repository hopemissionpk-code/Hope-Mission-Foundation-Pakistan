"use client";

// Sign out through the Express API (used only when useApi.auth is on). A full navigation afterwards,
// so the server pages see the cleared cookie.
export default function LogoutButton() {
  async function signOut() {
    await fetch("/api/v1/admin/logout", { method: "POST" }).catch(() => undefined);
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- full load so server pages see the cleared cookie
    window.location.assign("/admin/login");
  }
  return (
    <button type="button" onClick={signOut} className="w-full rounded-lg px-3 py-2 text-left text-sm font-semibold text-red hover:bg-paper">Sign out</button>
  );
}
