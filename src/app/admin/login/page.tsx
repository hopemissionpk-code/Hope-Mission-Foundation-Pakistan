import type { Metadata } from "next";
import Image from "next/image";
import LoginForm from "./LoginForm";

export const metadata: Metadata = { title: "Admin sign in", robots: { index: false } };

export default function LoginPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-mint px-4 py-12">
      <div className="w-full max-w-sm rounded-2xl bg-white p-8 shadow-lg">
        <div className="flex items-center gap-3">
          <Image src="/logo.png" alt="" width={48} height={48} />
          <div className="leading-tight">
            <p className="font-extrabold text-green">Hope Mission</p>
            <p className="text-sm text-muted">Admin portal</p>
          </div>
        </div>
        <h1 className="mt-6 text-2xl font-extrabold">Sign in</h1>
        <LoginForm />
        <p className="mt-6 text-xs text-muted">Accounts are created by a Super Admin. There is no public sign-up.</p>
      </div>
    </main>
  );
}
