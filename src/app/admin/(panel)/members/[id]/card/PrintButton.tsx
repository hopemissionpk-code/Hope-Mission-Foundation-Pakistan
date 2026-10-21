"use client";

export default function PrintButton() {
  return <button onClick={() => window.print()} className="rounded-lg bg-green px-4 py-2 text-sm font-bold text-white print:hidden">Print card</button>;
}
