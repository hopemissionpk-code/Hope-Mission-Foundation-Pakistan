// Admin list query helpers, kept free of React/Next imports so the Express API can share them.
export function listParams(sp: Record<string, string | string[] | undefined>) {
  const str = (v: unknown) => (typeof v === "string" ? v.trim().slice(0, 100) : "");
  return { page: Math.max(1, Number(sp.page) || 1), q: str(sp.q), status: str(sp.status) };
}

export const escapeRegex = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
