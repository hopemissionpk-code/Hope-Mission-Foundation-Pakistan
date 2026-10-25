"use client";

export default function TasksError({ reset }: { error: Error; reset: () => void }) {
  return (
    <div role="alert" className="grid justify-items-start gap-3 rounded-xl border border-red/30 bg-white p-6">
      <h1 className="text-lg font-bold text-red">The task planner couldn&apos;t load.</h1>
      <p className="text-sm text-muted">Check your connection and try again. If it keeps happening, tell a central admin.</p>
      <button onClick={reset} className="rounded-xl bg-navy px-5 py-2 text-sm font-bold text-white shadow-sm transition hover:bg-ink">Try again</button>
    </div>
  );
}
