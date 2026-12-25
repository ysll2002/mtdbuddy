// Flat rate mileage for the self-employed (simplified expenses).
// Source: GOV.UK, "Simplified expenses if you're self-employed: Vehicles",
// checked 2026-12-25. The car and van rate for the first 10,000 miles went from
// 45p to 55p on 6 April 2026; the other rates did not change.

export type Vehicle = 'car' | 'motorcycle';
export type MileageYear = 2025 | 2026;

export const MILEAGE_SOURCE = 'https://www.gov.uk/simpler-income-tax-simplified-expenses/vehicles-';
export const MILEAGE_BAND = 10_000;

/** Pence per mile. */
export const MILEAGE_RATES: Record<MileageYear, Record<Vehicle, { first: number; after: number }>> = {
  2025: { car: { first: 45, after: 25 }, motorcycle: { first: 24, after: 24 } },
  2026: { car: { first: 55, after: 25 }, motorcycle: { first: 24, after: 24 } },
};

/** What can be claimed, in pounds. */
export function mileageClaim(year: MileageYear, vehicle: Vehicle, miles: number): { first: number; after: number; total: number } {
  const m = Math.max(0, miles);
  const rate = MILEAGE_RATES[year][vehicle];
  const first = (Math.min(m, MILEAGE_BAND) * rate.first) / 100;
  const after = (Math.max(0, m - MILEAGE_BAND) * rate.after) / 100;
  return { first, after, total: first + after };
}
