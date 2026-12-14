import { supabaseAdmin as supabase } from '@/lib/supabase-admin';

// The database enforces the same rules as this preflight check (see
// 20261214_early_quarterly_submission). An early update protects its submitted
// records and prior dates. Unexpected transactions from the filing date can
// still be recorded on their actual dates.
export type FiledPeriod = {
  start: string;
  end: string;
  source: string;
  earlySubmissionOn: string | null;
  recordIds: ReadonlySet<string>;
};

export async function filedPeriods(userId: string, clientId: string | null): Promise<FiledPeriod[]> {
  let q = supabase.from('sa_filings').select('period_start, period_end, income_source, early_submission_on, record_ids')
    .eq('user_id', userId).eq('filing_type', 'quarterly');
  q = clientId ? q.eq('client_id', clientId) : q.is('client_id', null);
  const { data, error } = await q;
  if (error) throw new Error('Could not read your filings.');
  return (data ?? [])
    .filter(f => f.period_start && f.period_end)
    .map(f => ({
      start: String(f.period_start),
      end: String(f.period_end),
      source: String(f.income_source ?? 'self-employment'),
      earlySubmissionOn: f.early_submission_on ?? null,
      recordIds: new Set<string>(f.early_submission_on ? f.record_ids ?? [] : []),
    }));
}

// Per income source: a filed property quarter locks property records only,
// a filed self-employment quarter self-employment records only.
export function inFiledPeriod(
  date: string,
  periods: FiledPeriod[],
  source: string | null | undefined = 'self-employment',
  recordId?: string,
): boolean {
  const src = source ?? 'self-employment';
  return periods.some(p => p.source === src && date >= p.start && date <= p.end
    && (p.earlySubmissionOn === null || date < p.earlySubmissionOn
      || (recordId !== undefined && p.recordIds.has(recordId))));
}
