import { org } from "./content.ts";
// RFC 4180 CSV. Cells starting with = + - @ are prefixed with ' so spreadsheets don't run them as formulas.
export function toCsv(header: string[], rows: unknown[][]): string {
  const cell = (v: unknown) => {
    let s = v == null ? "" : v instanceof Date ? v.toISOString().slice(0, 10) : String(v);
    if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
    return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return [header, ...rows].map((r) => r.map(cell).join(",")).join("\r\n") + "\r\n";
}

// "Hope-Mission-Foundation-Pakistan-Members-2026-10-31.csv": foundation name, then the admin page it came from.
export const csvFilename = (page: string) => `${`${org.name} ${page}`.replace(/[^\w]+/g, "-")}-${new Date().toISOString().slice(0, 10)}.csv`;
