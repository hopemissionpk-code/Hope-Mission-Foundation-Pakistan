import type { Db } from "mongodb";

// Stand-in for src/lib/db.ts: tests point it at an in-memory database (or a throwing fake).
let current: Db | null = null;
export const setDb = (d: Db | null) => (current = d);
export async function db(): Promise<Db> {
  if (!current) throw new Error("test db not set");
  return current;
}
