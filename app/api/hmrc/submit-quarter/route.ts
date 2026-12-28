import { NextRequest, NextResponse } from 'next/server';
import { currentSession } from '@/lib/mobile-session';
import { supabaseAdmin as supabase } from '@/lib/supabase-admin';
import { getObligations, getValidToken, submitQuarterlyUpdate, HmrcApiError, type QuarterlyData } from '@/lib/hmrc';
import { BusinessError, resolveSelfEmployment } from '@/lib/hmrc-business';
import { clientFilingContext, AgentError } from '@/lib/agent';
import { submitAsAgent } from '@/lib/agent-filing';
import { figuresMatchRecords, quarterlyFigures } from '@/lib/records-check';
import { ISO_DATE } from '@/lib/records';
import { addDays, earlySubmissionOpensOn, isEarlySubmissionWindow, periodHasEnded, submissionOpensOn, ukToday } from '@/lib/period';
import { filingBusiness, findEarlyQuarterFiling, keepRecordsWithBusiness, matchesOpenQuarter, saveQuarterFiling } from '@/lib/quarter-filing';

const mismatch = (reason: string) => NextResponse.json({
  error: `${reason} Reload the page to fill the figures in from your records again, then try again.`,
  code: 'figures_do_not_match_records',
}, { status: 409 });

const missingObligation = () => NextResponse.json({
  error: 'HMRC does not show an open quarterly update with these dates. Refresh your tax tasks and try again.',
  code: 'OPEN_QUARTER_NOT_FOUND',
}, { status: 422 });

// Several businesses, and some income or expenses not yet given to one. Sending
// anyway would leave them out of every update.
const unassigned = (n: number) => NextResponse.json({
  error: `${n === 1 ? '1 record in this period has' : `${n} records in this period have`} no business chosen. Choose a business for each one, then try again.`,
  code: 'RECORDS_NOT_ASSIGNED',
  count: n,
}, { status: 409 });

// HMRC refused the update or could not be reached. The customer is told that
// nothing was filed, what HMRC said (its own words and code), and a reference
// HMRC's support team can look up. The quarter page shows this in the
// customer's language from `code`, `hmrcCode` and `hmrcMessage`; `error` is
// the English text for any other caller.
function hmrcFailure(err: unknown, periodEndDate?: string) {
  if (err instanceof BusinessError) {
    return NextResponse.json({ error: err.message, code: err.code, businesses: err.businesses }, { status: err.status });
  }
  // HMRC's early window is not open yet. Its own message does not say when to
  // come back, so give the one date that is certain: the day after the period.
  if (err instanceof HmrcApiError && err.code === 'RULE_EARLY_DATA_SUBMISSION_NOT_ACCEPTED' && periodEndDate) {
    const opensOn = submissionOpensOn(periodEndDate);
    return NextResponse.json({
      error: `HMRC is not accepting this update yet, so nothing has been filed. Your figures are saved. Try again tomorrow, or send it from ${opensOn}, after the period ends.`,
      code: 'EARLY_NOT_ACCEPTED_YET',
      periodEndDate,
      opensOn,
      hmrcStatus: err.status,
      hmrcCode: err.code,
      hmrcMessage: err.hmrcMessage,
      correlationId: err.correlationId,
    }, { status: 422 });
  }
  if (err instanceof HmrcApiError) {
    const parts = ['HMRC did not accept this update, so nothing has been filed.'];
    if (err.hmrcMessage || err.code) parts.push(`HMRC said: "${err.hmrcMessage ?? err.code}"${err.hmrcMessage && err.code ? ` (${err.code})` : ''}.`);
    if (err.correlationId) parts.push(`Reference: ${err.correlationId}.`);
    return NextResponse.json({
      error: parts.join(' '),
      code: 'HMRC_REJECTED',
      hmrcStatus: err.status,
      hmrcCode: err.code,
      hmrcMessage: err.hmrcMessage,
      correlationId: err.correlationId,
    }, { status: err.status >= 500 ? 502 : 422 });
  }
  const msg = err instanceof Error ? err.message : String(err);
  return NextResponse.json({ error: msg }, { status: 502 });
}

export async function POST(req: NextRequest) {
  const session = await currentSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const profileId = session.user.profileId;
  const body: QuarterlyData & { taxYear: string; expectsNoFurtherTransactions?: boolean; resendEarlyUpdate?: boolean; businessId?: string } = await req.json();
  const start = body?.periodStartDate;
  const end = body?.periodEndDate;
  if (typeof start !== 'string' || !ISO_DATE.test(start) || addDays(start, 0) !== start
      || typeof end !== 'string' || !ISO_DATE.test(end) || addDays(end, 0) !== end || start > end) {
    return NextResponse.json({ error: 'Missing period dates.', code: 'MISSING_DATES' }, { status: 400 });
  }
  const today = ukToday();
  const ended = periodHasEnded(end, today);
  const resending = body.resendEarlyUpdate === true;
  const firstEarlyDate = earlySubmissionOpensOn(end);
  const earlyOpensOn = start > firstEarlyDate ? start : firstEarlyDate;
  const early = !resending && today >= start && isEarlySubmissionWindow(end, today);
  if (!ended && !early) {
    const opensOn = submissionOpensOn(end);
    return NextResponse.json({
      error: resending
        ? `You can resend this update from ${opensOn}, after the period ends.`
        : `You can send this update early from ${earlyOpensOn} if you expect no further transactions, or from ${opensOn} otherwise.`,
      code: 'PERIOD_NOT_ENDED',
      periodEndDate: end,
      opensOn,
      ...(resending ? {} : { earlyOpensOn }),
    }, { status: 422 });
  }
  if (early && body.expectsNoFurtherTransactions !== true) {
    return NextResponse.json({
      error: 'Confirm that you expect no further transactions before sending this update early.',
      code: 'EARLY_SUBMISSION_CONFIRMATION_REQUIRED',
    }, { status: 422 });
  }

  // ?clientId= : an agent submitting for an authorised client, with the
  // agent's own HMRC token and the client's NINO.
  const clientId = req.nextUrl.searchParams.get('clientId');
  // Individual and agent accounts are separate: an agent files only for
  // clients, an individual only for themselves.
  const accountType = session.user.accountType;
  if (clientId && accountType !== 'agent') return NextResponse.json({ error: 'Only agent accounts can file for clients.', code: 'AGENT_ACCOUNT_REQUIRED' }, { status: 403 });
  if (!clientId && accountType === 'agent') return NextResponse.json({ error: 'Agent accounts file for clients only.', code: 'INDIVIDUAL_ACCOUNT_REQUIRED' }, { status: 403 });

  // Whose update, with which HMRC sign-in.
  let ctx: Awaited<ReturnType<typeof clientFilingContext>> | null = null;
  let nino: string | null;
  let token: string;
  try {
    if (clientId) {
      ctx = await clientFilingContext(profileId, clientId, 'itsa');
      nino = ctx.client.nino;
      token = ctx.token;
    } else {
      const { data: hmrc } = await supabase
        .from('hmrc_connections')
        .select('nino')
        .eq('user_id', profileId)
        .single();
      if (!hmrc) return NextResponse.json({ error: 'No HMRC connection' }, { status: 404 });
      nino = hmrc.nino ?? (process.env.HMRC_ENV !== 'production' ? 'GW460330D' : null);
      token = await getValidToken(profileId);
    }
  } catch (err) {
    if (err instanceof AgentError) return NextResponse.json({ error: err.message, code: err.code }, { status: err.status });
    return hmrcFailure(err);
  }
  if (!nino) return NextResponse.json({ error: 'NINO missing' }, { status: 400 });

  try {
    // Which business. HMRC is asked every time, and with several the request
    // has to name one: this never picks for the customer.
    const chosen = await resolveSelfEmployment(nino, token, typeof body.businessId === 'string' ? body.businessId : null);
    const { business, scope } = chosen;

    const previous = await findEarlyQuarterFiling(profileId, clientId, business.businessId, end);
    if (previous && !resending) {
      return NextResponse.json({
        error: ended ? 'This update was sent early. Use the resend link in your tax tasks to send it again.'
          : 'This update was already sent early. You can resend it after the period ends.',
        code: 'EARLY_UPDATE_ALREADY_SUBMITTED',
      }, { status: 409 });
    }
    if (resending && previous?.period_start !== start) {
      return NextResponse.json({
        error: 'There is no early update for this period to resend.',
        code: 'EARLY_UPDATE_NOT_FOUND',
      }, { status: 409 });
    }
    const filingTiming = { earlySubmissionOn: early ? today : null, previous: previous ?? undefined };

    if (early && !matchesOpenQuarter(await getObligations(nino, token), body, business.businessId)) return missingObligation();

    // What HMRC receives: from 2025-26 the year-to-date totals from the
    // records (6 April to the end of this quarter), otherwise this quarter.
    const figures = await quarterlyFigures(profileId, clientId, scope, start, end);
    if (!figures.ok) return mismatch(figures.reason);
    if (figures.unassigned > 0) return unassigned(figures.unassigned);
    const check = await figuresMatchRecords(profileId, clientId, scope, body);
    if (!check.ok) return mismatch(check.reason);

    if (ctx) return NextResponse.json(await submitAsAgent(profileId, ctx, chosen, body, check.recordIds, figures, filingTiming));

    const result = await submitQuarterlyUpdate(nino, business.businessId, { ...figures.send, taxYear: figures.taxYear }, token);

    await keepRecordsWithBusiness(profileId, null, scope, figures.send.periodStartDate, end);
    const totalExpenses = Object.values(body.expenses ?? {}).reduce((s, v) => s + (v ?? 0), 0);
    const { error: saveError } = await saveQuarterFiling({
      user_id:         profileId,
      ...filingBusiness(business, scope),
      tax_year:        figures.taxYear,
      filing_type:     'quarterly',
      period_start:    start,
      period_end:      end,
      turnover:        body.turnover,
      total_expenses:  totalExpenses,
      net_profit:      body.turnover - totalExpenses,
      expenses_detail: body.expenses,
      hmrc_response:   { result, business, cumulative: figures.cumulative, sent: figures.send },
      record_ids:      check.recordIds,
    }, filingTiming);
    // HMRC has the update, so a failed local record must not read as a failed
    // filing. A resubmission of a quarter already filed is refused by the
    // unique index (23505) and changes nothing: its records are locked.
    if (saveError && saveError.code !== '23505') console.warn('[submit-quarter] sa_filings insert failed:', saveError.message);

    return NextResponse.json({ success: true, result, business, cumulative: figures.cumulative, sent: figures.send });
  } catch (err) {
    if (err instanceof AgentError) return NextResponse.json({ error: err.message, code: err.code }, { status: err.status });
    return hmrcFailure(err, end);
  }
}
