import { NextRequest, NextResponse } from 'next/server';
import { currentSession } from '@/lib/mobile-session';
import { supabaseAdmin as supabase } from '@/lib/supabase-admin';
import { getObligations, getValidToken, getBusinessDetails, submitUkPropertyCumulative, HmrcApiError } from '@/lib/hmrc';
import { ISO_DATE } from '@/lib/records';
import { addDays, earlySubmissionOpensOn, isEarlySubmissionWindow, periodHasEnded, submissionOpensOn, ukToday } from '@/lib/period';
import { findEarlyQuarterFiling, matchesOpenQuarter, saveQuarterFiling } from '@/lib/quarter-filing';
import { propertyQuarterlyApproved } from '@/lib/hmrc-eoy/access';
import { propertyQuarterTotals, figuresMatch, ukCumulativeBody, type PropertyFigures } from '@/lib/property-quarter';
import { IS_HMRC_PRODUCTION } from '@/lib/hmrc-env';

// UK property quarterly update (Property Business API 6.0, cumulative period
// summary). HIGH risk: this files with HMRC. Same rules as the
// self-employment route (app/api/hmrc/submit-quarter): the period must have
// ended, or be in its last days with the customer confirming that nothing more
// is expected; the figures on the page must match the records; and what HMRC
// receives is built on the server from the records, 6 April to period end.
// Individuals only for now; agents file property in a later change.

function hmrcFailure(err: unknown, periodEndDate: string) {
  // HMRC's early window is not open yet: give the one date that is certain.
  if (err instanceof HmrcApiError && err.code === 'RULE_EARLY_DATA_SUBMISSION_NOT_ACCEPTED') {
    const opensOn = submissionOpensOn(periodEndDate);
    return NextResponse.json({
      error: `HMRC is not accepting this update yet, so nothing has been filed. Your figures are saved. Try again tomorrow, or send it from ${opensOn}, after the period ends.`,
      code: 'EARLY_NOT_ACCEPTED_YET', periodEndDate, opensOn,
      hmrcStatus: err.status, hmrcCode: err.code, hmrcMessage: err.hmrcMessage, correlationId: err.correlationId,
    }, { status: 422 });
  }
  if (err instanceof HmrcApiError) {
    const parts = ['HMRC did not accept this update, so nothing has been filed.'];
    if (err.hmrcMessage || err.code) parts.push(`HMRC said: "${err.hmrcMessage ?? err.code}"${err.hmrcMessage && err.code ? ` (${err.code})` : ''}.`);
    if (err.correlationId) parts.push(`Reference: ${err.correlationId}.`);
    return NextResponse.json({
      error: parts.join(' '), code: 'HMRC_REJECTED',
      hmrcStatus: err.status, hmrcCode: err.code, hmrcMessage: err.hmrcMessage, correlationId: err.correlationId,
    }, { status: err.status >= 500 ? 502 : 422 });
  }
  return NextResponse.json({ error: err instanceof Error ? err.message : String(err) }, { status: 502 });
}

export async function POST(req: NextRequest) {
  const session = await currentSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (session.user.accountType === 'agent') return NextResponse.json({ error: 'Agent accounts file for clients only.', code: 'INDIVIDUAL_ACCOUNT_REQUIRED' }, { status: 403 });
  if (!propertyQuarterlyApproved()) return NextResponse.json({ error: 'UK property updates are not available yet.', code: 'NOT_AVAILABLE' }, { status: 404 });

  const profileId = session.user.profileId;
  const body = await req.json().catch(() => null) as (PropertyFigures & { periodStartDate?: string; periodEndDate?: string; expectsNoFurtherTransactions?: boolean; resendEarlyUpdate?: boolean }) | null;
  const start = body?.periodStartDate, end = body?.periodEndDate;
  if (typeof start !== 'string' || typeof end !== 'string' || !ISO_DATE.test(start) || !ISO_DATE.test(end)
      || addDays(start, 0) !== start || addDays(end, 0) !== end || start > end) {
    return NextResponse.json({ error: 'Missing period dates.', code: 'MISSING_DATES' }, { status: 400 });
  }
  const today = ukToday();
  const ended = periodHasEnded(end, today);
  const resending = body!.resendEarlyUpdate === true;
  const firstEarlyDate = earlySubmissionOpensOn(end);
  const earlyOpensOn = start > firstEarlyDate ? start : firstEarlyDate;
  const early = !resending && today >= start && isEarlySubmissionWindow(end, today);
  if (!ended && !early) {
    const opensOn = submissionOpensOn(end);
    return NextResponse.json({
      error: resending
        ? `You can resend this update from ${opensOn}, after the period ends.`
        : `You can send this update early from ${earlyOpensOn} if you expect no further transactions, or from ${opensOn} otherwise.`,
      code: 'PERIOD_NOT_ENDED', periodEndDate: end, opensOn, ...(resending ? {} : { earlyOpensOn }),
    }, { status: 422 });
  }
  if (early && body!.expectsNoFurtherTransactions !== true) {
    return NextResponse.json({
      error: 'Confirm that you expect no further transactions before sending this update early.',
      code: 'EARLY_SUBMISSION_CONFIRMATION_REQUIRED',
    }, { status: 422 });
  }

  const totals = await propertyQuarterTotals(profileId, start, end);
  if (!totals.ok) return NextResponse.json({ error: totals.reason }, { status: 400 });
  if (!totals.cumulative) return NextResponse.json({ error: 'UK property updates are available from the 2025-26 tax year.', code: 'TAX_YEAR_NOT_SUPPORTED' }, { status: 422 });
  if (!figuresMatch({ income: body!.income ?? {}, expenses: body!.expenses ?? {} }, totals.period)) {
    return NextResponse.json({
      error: 'The figures do not match your records for this period. Reload the page to fill the figures in from your records again, then try again.',
      code: 'figures_do_not_match_records',
    }, { status: 409 });
  }
  const built = ukCumulativeBody(totals.ytdRecords, totals.taxYear, totals.yearToDate.fromDate, end);
  if (built.problems.length) return NextResponse.json({ error: built.problems.join(' '), code: 'NO_RECORDS' }, { status: 422 });

  const { data: hmrc } = await supabase.from('hmrc_connections').select('nino').eq('user_id', profileId).single();
  if (!hmrc) return NextResponse.json({ error: 'No HMRC connection' }, { status: 404 });
  const nino = hmrc.nino ?? (!IS_HMRC_PRODUCTION ? 'GW460330D' : null);
  if (!nino) return NextResponse.json({ error: 'NINO missing' }, { status: 400 });

  try {
    const token = await getValidToken(profileId);
    // Looked up on each filing (one call): a person can have only one UK
    // property business, and it is not stored on the connection.
    let businessId: string | null = null;
    try {
      businessId = (await getBusinessDetails(nino, token)).find(b => b.typeOfBusiness === 'uk-property')?.businessId ?? null;
    } catch (err) {
      if (IS_HMRC_PRODUCTION) throw err;
    }
    // HMRC's sandbox test users do not all have a property business; this is
    // the ID the sandbox accepted on 2026-11-25.
    if (!businessId && !IS_HMRC_PRODUCTION) businessId = 'XPIS12345678901';
    if (!businessId) return NextResponse.json({ error: 'HMRC has no UK property business for you.', code: 'NO_PROPERTY_BUSINESS' }, { status: 404 });

    const previous = await findEarlyQuarterFiling(profileId, null, end, businessId, 'uk-property');
    if (previous && !resending) {
      return NextResponse.json({
        error: ended ? 'This update was sent early. Use the resend link in your tax tasks to send it again.'
          : 'This update was already sent early. You can resend it after the period ends.',
        code: 'EARLY_UPDATE_ALREADY_SUBMITTED',
      }, { status: 409 });
    }
    if (resending && previous?.period_start !== start) {
      return NextResponse.json({ error: 'There is no early update for this period to resend.', code: 'EARLY_UPDATE_NOT_FOUND' }, { status: 409 });
    }
    // A person has one UK property business, so the dates alone identify it.
    if (early && !matchesOpenQuarter(await getObligations(nino, token, 'uk-property'), { periodStartDate: start, periodEndDate: end }, { businessId, sole: true })) {
      return NextResponse.json({
        error: 'HMRC does not show an open quarterly update with these dates. Refresh your tax tasks and try again.',
        code: 'OPEN_QUARTER_NOT_FOUND',
      }, { status: 422 });
    }

    const result = await submitUkPropertyCumulative(nino, businessId, totals.taxYear, built.body, token);

    const { error: saveError } = await saveQuarterFiling({
      user_id:       profileId,
      tax_year:      totals.taxYear,
      filing_type:   'quarterly',
      income_source: 'uk-property',
      business_id:   businessId,
      period_start:  start,
      period_end:    end,
      hmrc_response: { result, sent: built.body, environment: IS_HMRC_PRODUCTION ? 'production' : 'sandbox' },
      record_ids:    totals.periodRecordIds,
    }, { earlySubmissionOn: early ? today : null, previous: previous ?? undefined });
    if (saveError && saveError.code !== '23505') console.warn('[submit-property-quarter] sa_filings insert failed:', saveError.message);

    return NextResponse.json({ success: true, sent: built.body });
  } catch (err) {
    return hmrcFailure(err, end);
  }
}
