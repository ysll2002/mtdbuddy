import { supabaseAdmin as supabase } from '@/lib/supabase-admin';
import { summarise, EXPENSE_BUCKET_KEYS, ISO_DATE } from '@/lib/records';
import { allRows } from '@/lib/all-rows';
import { ownerFilter } from '@/lib/records-owner';
import { recordInScope, isUnassigned, type BusinessScope } from '@/lib/self-employments';
import { filedPeriods, inFiledPeriod } from '@/lib/records-lock';
import { CUMULATIVE_FROM_TAX_YEAR } from '@/lib/hmrc-cumulative';

// HMRC MTD-ITSA In-Year #6: what is submitted must come from the customer's
// digital record. Before a quarterly update is sent, the figures are checked
// against what the records for the period add up to. Changes the customer
// makes on the submission page are saved to the records as adjustments first,
// so a genuine submission always matches.
export async function figuresMatchRecords(
  userId: string,
  clientId: string | null,
  body: { periodStartDate?: string; periodEndDate?: string; turnover?: number; expenses?: Record<string, number | undefined> },
  scope: BusinessScope,
): Promise<{ ok: true; recordIds: string[] } | { ok: false; reason: string }> {
  const start = body.periodStartDate, end = body.periodEndDate;
  if (!start || !end || !ISO_DATE.test(start) || !ISO_DATE.test(end)) return { ok: false, reason: 'Missing period dates.' };

  const { data, error } = await allRows((a, b) => ownerFilter(
    supabase.from('business_records').select('id, description, amount, category, expense_bucket, income_source, business_id').eq('user_id', userId),
    clientId,
  ).gte('txn_date', start).lte('txn_date', end).order('id').range(a, b));
  if (error) return { ok: false, reason: 'Could not read your records.' };

  const records = (data ?? []).filter(r => recordInScope(r, scope));
  const totals = summarise(records);
  const close = (a: number, b: number) => Math.abs(a - b) < 0.005;
  if (!close(Number(body.turnover ?? 0), totals.turnover)) {
    return { ok: false, reason: 'The turnover does not match your records for this period.' };
  }
  for (const k of EXPENSE_BUCKET_KEYS) {
    if (!close(Number(body.expenses?.[k] ?? 0), totals.expenses[k])) {
      return { ok: false, reason: 'The expenses do not match your records for this period.' };
    }
  }
  // The records this update is built from, kept with the filing.
  return { ok: true, recordIds: records.filter(r => (r.income_source ?? 'self-employment') === 'self-employment').map(r => r.id as string) };
}

/** "2026-07-05" → "2026-27": the tax year a date falls in (6 April to 5 April). */
export function taxYearOfDate(date: string): string {
  const [y, m, d] = date.split('-').map(Number);
  const start = m > 4 || (m === 4 && d >= 6) ? y : y - 1;
  return `${start}-${String(start + 1).slice(2)}`;
}

/** The dates a quarterly update's figures cover: the year to date from 2025-26, the quarter before that. */
function figuresRange(periodStartDate: string, periodEndDate: string) {
  const taxYear = taxYearOfDate(periodEndDate);
  const cumulative = taxYear >= CUMULATIVE_FROM_TAX_YEAR;
  return { taxYear, cumulative, from: cumulative ? `${taxYear.slice(0, 4)}-04-06` : periodStartDate };
}

/**
 * Records the figures of an update depend on that belong to no business yet.
 * With several businesses nothing is filed until the customer has placed them:
 * leaving them out would under-report, and MTD Buddy does not guess.
 */
export async function unassignedRecords(userId: string, clientId: string | null, periodStartDate: string, periodEndDate: string) {
  const { from } = figuresRange(periodStartDate, periodEndDate);
  const { data, error } = await allRows((a, b) => ownerFilter(
    supabase.from('business_records').select('id, txn_date, description, amount, category, income_source, business_id').eq('user_id', userId),
    clientId,
  ).is('business_id', null).gte('txn_date', from).lte('txn_date', periodEndDate).order('txn_date').order('id').range(a, b));
  if (error) throw new Error('Could not read your records.');
  return (data ?? []).filter(isUnassigned).map(r => ({ id: r.id as string, date: String(r.txn_date), description: r.description as string, amount: Number(r.amount) }));
}

/**
 * Before an only business files, write its id on the records being filed. If
 * the person starts a second business later, these still count for the first
 * (once filed they are locked, so it could not be added then).
 */
export async function stampSoleBusiness(userId: string, clientId: string | null, periodStartDate: string, periodEndDate: string, businessId: string) {
  const [open, periods] = await Promise.all([
    unassignedRecords(userId, clientId, periodStartDate, periodEndDate),
    filedPeriods(userId, clientId),
  ]);
  const ids = open.filter(r => !inFiledPeriod(r.date, periods, 'self-employment', r.id, null)).map(r => r.id);
  for (let i = 0; i < ids.length; i += 200) {
    const { error } = await ownerFilter(supabase.from('business_records').update({ business_id: businessId }).eq('user_id', userId), clientId).in('id', ids.slice(i, i + 200));
    if (error) throw new Error('Could not prepare your records for this update, so nothing has been sent to HMRC. Try again.');
  }
}

/**
 * What a quarterly update sends to HMRC, built from the records.
 *
 * Up to 2024-25 that is the quarter's own figures. From 2025-26 HMRC takes a
 * cumulative summary, so it is the self-employment records from 6 April to
 * the end of the quarter, added up. Earlier quarters are locked once filed
 * (records-lock.ts) and corrections are dated in the current quarter, so the
 * year-to-date totals are what was filed before plus this quarter.
 */
export async function quarterlyFigures(
  userId: string,
  clientId: string | null,
  periodStartDate: string,
  periodEndDate: string,
  scope: BusinessScope,
): Promise<{ ok: true; taxYear: string; cumulative: boolean; send: { periodStartDate: string; periodEndDate: string; turnover: number; expenses: Record<string, number> } } | { ok: false; reason: string }> {
  if (!ISO_DATE.test(periodStartDate) || !ISO_DATE.test(periodEndDate)) return { ok: false, reason: 'Missing period dates.' };
  const { taxYear, cumulative, from } = figuresRange(periodStartDate, periodEndDate);

  const { data, error } = await allRows((a, b) => ownerFilter(
    supabase.from('business_records').select('description, amount, category, expense_bucket, income_source, business_id').eq('user_id', userId),
    clientId,
  ).gte('txn_date', from).lte('txn_date', periodEndDate).order('id').range(a, b));
  if (error) return { ok: false, reason: 'Could not read your records.' };

  const totals = summarise((data ?? []).filter(r => recordInScope(r, scope)));
  return {
    ok: true, taxYear, cumulative,
    send: { periodStartDate: from, periodEndDate, turnover: totals.turnover, expenses: totals.expenses },
  };
}
