import { intlLocale, type Locale } from '@/i18n';
export { earlySubmissionOpensOn, isEarlySubmissionWindow, periodHasEnded, submissionOpensOn, ukToday } from '@shared/period';

// Money and dates. Money is always pounds; dates are UK tax dates shown in the
// reader's language.

export function gbp(n: number, locale: Locale = 'en'): string {
  return new Intl.NumberFormat(intlLocale(locale), { style: 'currency', currency: 'GBP' }).format(n);
}

/** "2027-01-05" → "5 January 2027" (or the same in the reader's language). */
export function fmtDate(iso: string, locale: Locale = 'en', opts: { month?: 'long' | 'short'; year?: boolean } = {}): string {
  const d = new Date(`${iso.slice(0, 10)}T12:00:00Z`);
  return d.toLocaleDateString(intlLocale(locale), {
    day: 'numeric', month: opts.month ?? 'long', ...(opts.year === false ? {} : { year: 'numeric' }), timeZone: 'UTC',
  });
}

/** HMRC tax year ("2026-27") for a period that ends on `periodEnd`. */
export function taxYearForEnd(periodEnd: string): string {
  const [y, m, d] = periodEnd.split('-').map(Number);
  const start = m > 4 || (m === 4 && d >= 6) ? y : y - 1;
  return `${start}-${String((start + 1) % 100).padStart(2, '0')}`;
}

/** More than ~3 months between start and end (a quarter is 91–92 days). */
export function spansMoreThanAQuarter(start?: string, end?: string): boolean {
  if (!start || !end) return false;
  return (new Date(end).getTime() - new Date(start).getTime()) / 86400000 > 100;
}

export function daysUntil(iso: string): number {
  return Math.ceil((new Date(iso).getTime() - Date.now()) / 86400000);
}

export const num = (v: string | undefined) => { const n = parseFloat((v ?? '').replace(/,/g, '') || '0'); return Number.isFinite(n) ? n : 0; };
export const round2 = (n: number) => Math.round(n * 100) / 100;
export const sameMoney = (a: number, b: number) => Math.abs(a - b) < 0.005;

// Self-employment expense categories, in the order HMRC lists them.
export const EXPENSE_KEYS = [
  'costOfGoods', 'staffCosts', 'travelCosts', 'premisesRunningCosts',
  'adminCosts', 'advertisingCosts', 'professionalFees', 'otherExpenses',
] as const;

// UK property buckets (same keys as lib/records.ts on the website).
export const PROPERTY_IN = ['rent', 'premiumsOfLeaseGrant', 'reversePremiums', 'otherIncome', 'rentARoom'] as const;
export const PROPERTY_OUT = [
  'premisesRunningCosts', 'repairsAndMaintenance', 'financialCosts', 'professionalFees',
  'costOfServices', 'travelCosts', 'residentialFinancialCost', 'other',
] as const;
