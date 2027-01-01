import { supabaseAdmin as supabase } from '@/lib/supabase-admin';
import { BUSINESS_ID, type BusinessScope } from '@/lib/self-employments';

type Quarter = { periodStartDate: string; periodEndDate: string };
type FilingResponse = Record<string, unknown>;

type EarlyQuarterFiling = {
  id: string;
  period_start: string;
  early_submission_on: string;
  submitted_at: string;
  hmrc_response: FilingResponse;
  record_ids: string[] | null;
};

export type QuarterFilingTiming = {
  earlySubmissionOn: string | null;
  previous?: EarlyQuarterFiling;
};

export async function findEarlyQuarterFiling(
  userId: string, clientId: string | null, periodEndDate: string, businessId: string | null,
  incomeSource: 'self-employment' | 'uk-property' = 'self-employment',
): Promise<EarlyQuarterFiling | null> {
  let query = supabase.from('sa_filings')
    .select('id, period_start, early_submission_on, submitted_at, hmrc_response, record_ids')
    .eq('user_id', userId).eq('income_source', incomeSource).eq('filing_type', 'quarterly')
    .eq('period_end', periodEndDate)
    .not('early_submission_on', 'is', null);
  // A filing saved before filings named their business has none.
  if (businessId && BUSINESS_ID.test(businessId)) query = query.or(`business_id.eq.${businessId},business_id.is.null`);
  const { data, error } = await (clientId ? query.eq('client_id', clientId) : query.is('client_id', null)).maybeSingle();
  if (error) throw new Error('Could not check for an earlier submission for this period.');
  return data as EarlyQuarterFiling | null;
}

export function matchesOpenQuarter(
  obligations: Array<Quarter & { status: string; businessId?: string }>,
  { periodStartDate, periodEndDate }: Quarter,
  scope: BusinessScope,
): boolean {
  // The app can show a discrete quarter while HMRC reports an earlier,
  // cumulative start date. The end date must match an open HMRC obligation.
  return obligations.some(ob => ob.status === 'Open'
    && (scope.sole || !ob.businessId || ob.businessId === scope.businessId)
    && ob.periodEndDate === periodEndDate
    && ob.periodStartDate <= periodStartDate);
}

export async function saveQuarterFiling(
  filing: { hmrc_response: FilingResponse } & Record<string, unknown>,
  { earlySubmissionOn, previous }: QuarterFilingTiming,
) {
  if (previous) {
    // Preserve the original HMRC response, totals sent and link to the original
    // digital records when replacing the current snapshot after period end.
    return await supabase.from('sa_filings').update({
      ...filing,
      early_submission_on: null,
      submitted_at: new Date().toISOString(),
      hmrc_response: {
        ...filing.hmrc_response,
        earlySubmission: {
          submittedOn: previous.early_submission_on,
          submittedAt: previous.submitted_at,
          recordIds: previous.record_ids,
          response: previous.hmrc_response,
        },
      },
    }).eq('id', previous.id).eq('early_submission_on', previous.early_submission_on);
  }
  return await supabase.from('sa_filings').insert({
    ...filing,
    ...(earlySubmissionOn ? { early_submission_on: earlySubmissionOn } : {}),
  });
}
