// Simplified expenses for working from home. Source: GOV.UK, "Simplified
// expenses if you're self-employed: Working from home", checked 2026-12-26.
export const HOME_BANDS = [
  { label: '25 to 50', rate: 10 },
  { label: '51 to 100', rate: 18 },
  { label: '101 or more', rate: 26 },
] as const;

/** Pounds, given the number of months in each band. */
export function homeClaim(months: readonly number[]): number {
  return HOME_BANDS.reduce((sum, b, i) => sum + b.rate * Math.max(0, months[i] ?? 0), 0);
}
