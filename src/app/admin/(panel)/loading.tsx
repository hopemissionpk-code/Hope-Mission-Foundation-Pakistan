// Suspense fallback for every admin page: they all read the session per request.
export default function Loading() {
  return (
    <div className="grid animate-pulse gap-6" aria-busy="true" aria-label="Loading">
      <div className="h-8 w-56 rounded-lg bg-rule" />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: 6 }, (_, i) => <div key={i} className="h-24 rounded-xl bg-white" />)}
      </div>
      <div className="h-64 rounded-xl bg-white" />
    </div>
  );
}
