// Shared by the public forms (HTML pattern, checked in the browser) and their server actions (zod),
// so both sides apply the same rules. Patterns are written to work as both HTML `pattern` and a `u` regex.
export const rules = {
  name: { pattern: "[\\p{L}][\\p{L} .'\\-]{1,79}", message: "Use letters only (at least 2), e.g. Muhammad Ali." },
  city: { pattern: "[\\p{L}][\\p{L} .'\\-]{1,79}", message: "Use letters only, e.g. Lahore." },
  phone: { pattern: "(\\+92|0)3[0-9]{2}-?[0-9]{7}", message: "Enter a Pakistani mobile number, e.g. 0300-1234567." },
} as const;

// 0300-1234567 or +923001234567 -> 923001234567 for wa.me links.
export const waNumber = (phone: string) => phone.replace(/\D/g, "").replace(/^0/, "92");

export const regex = (r: keyof typeof rules) => new RegExp(`^(?:${rules[r].pattern})$`, "u");

// Youngest and oldest allowed applicant, in years.
export const MIN_AGE = 12;
export const MAX_AGE = 100;

export function yearsAgo(n: number) {
  const d = new Date();
  d.setFullYear(d.getFullYear() - n);
  return d.toISOString().slice(0, 10);
}
