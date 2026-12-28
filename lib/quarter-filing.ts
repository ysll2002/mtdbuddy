import { supabaseAdmin as supabase } from '@/lib/supabase-admin';
import { ownerFilter } from '@/lib/records-owner';
import type { BusinessScope, SelfEmployment } from '@/lib/businesses';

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
  userId: string, clientId: string | null, businessId: string, periodEndDate: string,
): Promise<EarlyQuarterFiling | null> {
  const query = supabase.from('sa_filings')
    .select('id, period_start, early_submission_on, submitted_at, hmrc_response, record_ids')
    .eq('user_id', userId).eq('income_source', 'self-employment').eq('filing_type', 'quarterly')
    .eq('period_end', periodEndDate)
    // Filings saved before 20261228 have no business: they cover the only one.
    .or(`business_id.eq.${businessId},business_id.is.null`)
    .not('early_submission_on', 'is', null);
  const { data, error } = await (clientId ? query.eq('client_id', clientId) : query.is('client_id', null)).limit(1).maybeSingle();
  if (error) throw new Error('Could not check for an earlier submission for this period.');
  return data as EarlyQuarterFiling | null;
}

export function matchesOpenQuarter(
  obligations: Array<Quarter & { status: string; businessId?: string }>,
  { periodStartDate, periodEndDate }: Quarter,
  businessId: string,
): boolean {
  // The app can show a discrete quarter while HMRC reports an earlier,
  // cumulative start date. The end date must match an open HMRC obligation.
  return obligations.some(ob => ob.status === 'Open' && (!ob.businessId || ob.businessId === businessId) && ob.periodEndDate === periodEndDate
    && ob.periodStartDate <= periodStartDate);
}

/**
 * Someone with one business never chooses it on their records. Once HMRC has
 * their update, write the business on the records it was built from, so they
 * stay with it if a second business is registered later. Before the filing is
 * saved, because saving it locks them.
 */
export async function keepRecordsWithBusiness(
  userId: string, clientId: string | null, scope: BusinessScope, from: string, to: string,
) {
  if (!scope.sole) return;
  const { error } = await ownerFilter(
    supabase.from('business_records').update({ business_id: scope.businessId })
      .eq('user_id', userId).eq('income_source', 'self-employment'), clientId,
  ).is('business_id', null).gte('txn_date', from).lte('txn_date', to);
  // The update is with HMRC either way, and the records still count as this business's.
  if (error) console.warn('[quarter-filing] could not write business_id on records:', error.message);
}

/** The sa_filings columns that say which business an update was for. */
export const filingBusiness = (business: SelfEmployment, scope: BusinessScope) => ({
  income_source: 'self-employment', business_id: business.businessId, covers_unassigned: scope.sole,
});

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
