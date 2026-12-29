import { supabaseAdmin as supabase } from '@/lib/supabase-admin';
import { allRows } from '@/lib/all-rows';
import { summariseProperty, PROPERTY_INCOME_BUCKETS, PROPERTY_EXPENSE_BUCKETS, ISO_DATE, type PropertyBucket } from '@/lib/records';
import { buildFromRecords, type PropertyRecord } from '@/lib/hmrc-eoy/property-records';
import { taxYearOfDate } from '@/lib/records-check';
import { CUMULATIVE_FROM_TAX_YEAR } from '@/lib/hmrc-cumulative';

// UK property quarterly updates for an individual, built from their records
// (income_source = 'uk-property'). HMRC MTD In-Year #6 applies as for
// self-employment: what is sent comes from the digital records, never from
// the browser. From 2025-26 HMRC takes the year-to-date totals, 6 April to
// the end of the period.

export const PROPERTY_IN_KEYS  = PROPERTY_INCOME_BUCKETS.map(b => b.key);
export const PROPERTY_OUT_KEYS = PROPERTY_EXPENSE_BUCKETS.map(b => b.key);

export type PropertyFigures = { income: Partial<Record<PropertyBucket, number>>; expenses: Partial<Record<PropertyBucket, number>> };

async function readRecords(userId: string, from: string, to: string): Promise<PropertyRecord[] | null> {
  const { data, error } = await allRows((a, b) => supabase.from('business_records')
    .select('id, amount, category, property_bucket, property_id, income_source')
    .eq('user_id', userId).is('client_id', null).eq('income_source', 'uk-property')
    .gte('txn_date', from).lte('txn_date', to)
    .order('id').range(a, b));
  if (error) return null;
  return (data ?? []) as PropertyRecord[];
}

/** The period's own totals, and the year-to-date totals HMRC will receive. */
export async function propertyQuarterTotals(userId: string, start: string, end: string) {
  if (!ISO_DATE.test(start) || !ISO_DATE.test(end)) return { ok: false as const, reason: 'Missing period dates.' };
  const taxYear = taxYearOfDate(end);
  const from = `${taxYear.slice(0, 4)}-04-06`;
  const [period, ytd] = await Promise.all([readRecords(userId, start, end), readRecords(userId, from, end)]);
  if (!period || !ytd) return { ok: false as const, reason: 'Could not read your records.' };
  const p = summariseProperty(period, 'uk-property');
  const y = summariseProperty(ytd, 'uk-property');
  return {
    ok: true as const, taxYear,
    cumulative: taxYear >= CUMULATIVE_FROM_TAX_YEAR,
    period: { income: p.income, expenses: p.expenses, unreviewed: p.unreviewed, count: p.count },
    yearToDate: { fromDate: from, toDate: end, income: y.income, expenses: y.expenses, count: y.count },
    ytdRecords: ytd,
    periodRecordIds: period.filter(r => r.category === 'business_income' || r.category === 'business_expense').map(r => r.id),
  };
}

/** The figures on the page must be what the records for the period add up to. */
export function figuresMatch(sent: PropertyFigures, records: PropertyFigures): boolean {
  const close = (a: unknown, b: unknown) => Math.abs(Number(a ?? 0) - Number(b ?? 0)) < 0.005;
  return PROPERTY_IN_KEYS.every(k => close(sent.income?.[k], records.income[k]))
    && PROPERTY_OUT_KEYS.every(k => close(sent.expenses?.[k], records.expenses[k]));
}

/** The HMRC request body: year-to-date records, laid out for the UK cumulative endpoint. */
export function ukCumulativeBody(ytdRecords: PropertyRecord[], taxYear: string, fromDate: string, toDate: string) {
  return buildFromRecords('uk-cumulative', ytdRecords, { taxYear, fromDate, toDate, dates: true });
}
