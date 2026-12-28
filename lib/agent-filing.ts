import { submitQuarterlyUpdate, type QuarterlyData } from '@/lib/hmrc';
import { AgentError, type AgentClient } from '@/lib/agent';
import { filingBusiness, keepRecordsWithBusiness, saveQuarterFiling, type QuarterFilingTiming } from '@/lib/quarter-filing';
import type { BusinessScope, SelfEmployment } from '@/lib/businesses';

// An agent's quarterly update for a client: the same HMRC call a taxpayer
// makes, sent with the agent's token for the client's NINO and business, and
// recorded in sa_filings under the agent with the client's id.
export async function submitAsAgent(
  agentUserId: string,
  ctx: { client: AgentClient; token: string },
  { business, scope }: { business: SelfEmployment; scope: BusinessScope },
  body: QuarterlyData & { taxYear: string },
  recordIds: string[],
  figures: { taxYear: string; cumulative: boolean; send: { periodStartDate: string; periodEndDate: string; turnover: number; expenses: Record<string, number> } },
  filingTiming: QuarterFilingTiming = { earlySubmissionOn: null },
) {
  const { client, token } = ctx;
  if (!client.nino) throw new AgentError('MISSING_NINO', 400, 'This client has no National Insurance number.');

  // From 2025-26 HMRC takes the year-to-date totals (records-check.ts).
  const sent = { ...figures.send, taxYear: figures.taxYear };
  const result = await submitQuarterlyUpdate(client.nino, business.businessId, sent, token);

  await keepRecordsWithBusiness(agentUserId, client.id, scope, figures.send.periodStartDate, body.periodEndDate);

  const round2 = (n: number) => Math.round(n * 100) / 100;
  const totalExpenses = round2(Object.values(body.expenses ?? {}).reduce((s, v) => s + (v ?? 0), 0));
  const { error: saveError } = await saveQuarterFiling({
    user_id:         agentUserId,
    client_id:       client.id,
    ...filingBusiness(business, scope),
    tax_year:        figures.taxYear,
    filing_type:     'quarterly',
    period_start:    body.periodStartDate,
    period_end:      body.periodEndDate,
    turnover:        body.turnover,
    total_expenses:  totalExpenses,
    net_profit:      round2(body.turnover - totalExpenses),
    expenses_detail: body.expenses,
    hmrc_response:   { result, business, submittedAs: 'agent', cumulative: figures.cumulative, sent },
    record_ids:      recordIds,
  }, filingTiming);
  if (saveError && saveError.code !== '23505') console.warn('[agent-filing] sa_filings insert failed:', saveError.message);
  return { success: true, result, cumulative: figures.cumulative, sent };
}
