// A donor may give blood again 3 months after their last donation. No recorded date counts as eligible.
const MONTHS = 3;

// Donation dates are stored as UTC midnight of the Pakistani calendar day, so "now" is shifted to match (UTC+5, no DST).
export const pakistanNow = () => new Date(Date.now() + 5 * 3600e3);

// Clamped to the month's last day (30 Nov -> 28 Feb), the same way MongoDB's $dateAdd does it.
export function eligibleFrom(lastDonated: Date) {
  const d = new Date(lastDonated), day = d.getUTCDate();
  d.setUTCMonth(d.getUTCMonth() + MONTHS);
  if (d.getUTCDate() !== day) d.setUTCDate(0);
  return d;
}

export const isEligible = (lastDonated?: Date) => !lastDonated || eligibleFrom(lastDonated) <= pakistanNow();

// List filter for status "eligible" or "recent"; anything else matches everyone.
// A missing date gives null, which MongoDB sorts before every date, so it lands in "eligible".
export function eligibilityFilter(status: string) {
  if (status !== "eligible" && status !== "recent") return {};
  return { $expr: { [status === "eligible" ? "$lte" : "$gt"]: [{ $dateAdd: { startDate: "$lastDonated", unit: "month", amount: MONTHS } }, pakistanNow()] } };
}
