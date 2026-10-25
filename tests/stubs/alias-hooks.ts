// Test-only resolve hook so Next route files (which import "@/...") load under plain Node.
// "@/lib/db" is swapped for an in-memory stub, so a route test can never reach DATABASE_URL.
import { pathToFileURL } from "node:url";

const root = new URL("../../", import.meta.url);

export async function resolve(specifier: string, context: unknown, next: (s: string, c: unknown) => unknown) {
  if (specifier === "@/lib/db") return next(new URL("tests/stubs/db.ts", root).href, context);
  if (specifier.startsWith("@/")) return next(new URL(`src/${specifier.slice(2)}.ts`, root).href, context);
  return next(specifier, context);
}

export const hooksUrl = pathToFileURL(new URL("tests/stubs/alias-hooks.ts", root).pathname).href;
