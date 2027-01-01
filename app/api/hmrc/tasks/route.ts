import { NextResponse } from 'next/server';
import { currentSession } from '@/lib/mobile-session';
import { supabaseAdmin as supabase } from '@/lib/supabase-admin';
import { HmrcApiError, HmrcBusyError, HmrcReconnectError, getValidToken, getObligations, getVatObligations, getSaBalanceAndTransactions } from '@/lib/hmrc';
import { IS_HMRC_PRODUCTION } from '@/lib/hmrc-env';
import { taxYearFor, paymentReminders, paymentTasksFromHmrc } from '@/lib/tax-tasks';
import { refreshSelfEmployments, savedSelfEmployments } from '@/lib/hmrc-business';
import { propertyQuarterlyApproved } from '@/lib/hmrc-eoy/access';

export type TaskType =
  | 'quarterly_mtd'
  | 'sa_filing'
  | 'payment_balancing'
  | 'payment_poa1'
  | 'payment_poa2'
  | 'payment_other'
  | 'vat_return';

export type TaskStatus = 'completed' | 'overdue' | 'due_soon' | 'upcoming';

export type Task = {
  id: string;
  type: TaskType;
  title: string;
  subtitle: string;
  dueDate: string;
  status: TaskStatus;
  completedDate?: string;
  actionHref?: string;
  periodStart?: string;
  periodEnd?: string;
  periodKey?: string;
  earlySubmitted?: boolean;
  taxYear?: string;
  // Payments: the amount HMRC says is outstanding ('hmrc'), or a date
  // reminder with no amount when MTD Buddy cannot see the account ('reminder').
  amount?: number;
  source?: 'hmrc' | 'reminder';
  // A charge HMRC still shows as owed that fell due more than a year ago,
  // before the window the task list covers. Shown in its own group.
  earlier?: boolean;
  // Quarterly updates: which income source. Missing means self-employment.
  incomeSource?: 'uk-property';
  // Set only when there are several self-employment businesses.
  businessId?: string;
  businessName?: string;
};

// Self Assessment Accounts is used against the live API only once HMRC has
// approved it for MTD Buddy (add self-assessment-accounts-api to
// HMRC_PRODUCTION_EOY_APIS); until then the dashboard shows date reminders.
function saAccountsAvailable() {
  if (!IS_HMRC_PRODUCTION) return true;
  return (process.env.HMRC_PRODUCTION_EOY_APIS ?? '').split(',').map(x => x.trim()).includes('self-assessment-accounts-api');
}


function daysUntil(dateStr: string): number {
  return Math.ceil((new Date(dateStr).getTime() - Date.now()) / 86400000);
}

function taskStatus(dueDate: string, completed: boolean): TaskStatus {
  if (completed) return 'completed';
  const days = daysUntil(dueDate);
  if (days < 0) return 'overdue';
  if (days <= 14) return 'due_soon';
  return 'upcoming';
}

function fmtPeriod(start: string, end: string): string {
  const s = new Date(start).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
  const e = new Date(end).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  return `${s} – ${e}`;
}

export async function GET() {
  // currentSession(), not auth(): the app (/api/mobile/v1/hmrc/tasks) runs
  // this same handler for its task list.
  const session = await currentSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const profileId = session.user.profileId;

  const { data: hmrc } = await supabase
    .from('hmrc_connections')
    .select('nino, vrn, access_token')
    .eq('user_id', profileId)
    .single();

  if (!hmrc?.access_token) return NextResponse.json({ error: 'No HMRC connection' }, { status: 404 });

  const nino = hmrc.nino ?? (process.env.HMRC_ENV !== 'production' ? 'GW460330D' : null);
  const tasks: Task[] = [];
  let paymentsSource: 'hmrc' | 'reminder' = 'reminder';
  let propertyFailed = false;

  try {
    const token = await getValidToken(profileId);

    // ── MTD quarterly obligations ────────────────────────────────────────────
    if (nino) {
      const [obligations, businesses, { data: earlyFilings }] = await Promise.all([
        getObligations(nino, token),
        // The names only label the tasks, so a failure falls back to the last list.
        refreshSelfEmployments({ userId: profileId, clientId: null }, nino, token)
          .catch(() => savedSelfEmployments({ userId: profileId, clientId: null })),
        supabase.from('sa_filings').select('period_start, period_end, submitted_at, business_id')
          .eq('user_id', profileId).is('client_id', null)
          .eq('filing_type', 'quarterly').eq('income_source', 'self-employment')
          .not('early_submission_on', 'is', null),
      ]);
      // HMRC gives each business its own set of periods, often with the same
      // dates. With several, each is its own task, named after its business.
      const several = businesses.length > 1 || new Set(obligations.map(o => o.businessId).filter(Boolean)).size > 1;
      const names = new Map(businesses.map(b => [b.businessId, b.name]));
      for (const ob of obligations) {
        const isFinal = ob.periodKey === '#001';
        const completed = ob.status === 'Fulfilled';
        const taxYear = taxYearFor(new Date(ob.periodEndDate));

        if (isFinal) {
          tasks.push({
            id:            `sa-filing-${taxYear}`,
            type:          'sa_filing',
            title:         'Self Assessment Final Declaration',
            subtitle:      `Tax year ${taxYear} · Due ${new Date(ob.dueDate).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}`,
            dueDate:       ob.dueDate,
            status:        taskStatus(ob.dueDate, completed),
            completedDate: ob.receivedDate,
            actionHref:    `/dashboard/individual/year-end?taxYear=${taxYear}`,
            taxYear,
          });
        } else {
          const business = several ? ob.businessId : undefined;
          const earlyFiling = (earlyFilings ?? []).find(f => f.period_end === ob.periodEndDate
            && (!business || !f.business_id || f.business_id === business));
          const start = earlyFiling?.period_start ?? ob.periodStartDate;
          tasks.push({
            // Obligations API 3.0 sends no periodKey for ITSA, so the id must
            // come from the dates. Keyed on periodKey, every quarter of a tax
            // year got the same id and the de-duplication below kept only one
            // (2026-12-06: a user saw only the quarter ending 5 April).
            id:            `quarterly-${business ? `${business}-` : ''}${ob.periodStartDate}-${ob.periodEndDate}`,
            ...(business ? { businessId: business, businessName: names.get(business) ?? business } : {}),
            type:          'quarterly_mtd',
            title:         `Quarterly Update · ${fmtPeriod(ob.periodStartDate, ob.periodEndDate)}`,
            subtitle:      `MTD ITSA · Tax year ${taxYear}`,
            dueDate:       ob.dueDate,
            status:        taskStatus(ob.dueDate, completed || !!earlyFiling),
            completedDate: ob.receivedDate ?? earlyFiling?.submitted_at,
            actionHref:    `/dashboard/individual/quarter?start=${start}&end=${ob.periodEndDate}&taxYear=${taxYear}${business ? `&business=${encodeURIComponent(business)}` : ''}`,
            earlySubmitted: !!earlyFiling,
            periodStart:   ob.periodStartDate,
            periodEnd:     ob.periodEndDate,
            periodKey:     ob.periodKey,
            taxYear,
          });
        }
      }
    }

    // ── UK property quarterly obligations ────────────────────────────────────
    // Only once HMRC has approved Property Business for the live API. Someone
    // with no UK property business gets no obligations (or an HMRC error),
    // which leaves the list as it was.
    if (nino && propertyQuarterlyApproved()) {
      try {
        const [propObs, { data: propEarly }] = await Promise.all([
          getObligations(nino, token, 'uk-property'),
          supabase.from('sa_filings').select('period_start, period_end, submitted_at')
            .eq('user_id', profileId).is('client_id', null)
            .eq('filing_type', 'quarterly').eq('income_source', 'uk-property')
            .not('early_submission_on', 'is', null),
        ]);
        for (const ob of propObs) {
          if (ob.periodKey === '#001') continue;
          const taxYear = taxYearFor(new Date(ob.periodEndDate));
          const earlyFiling = (propEarly ?? []).find(f => f.period_end === ob.periodEndDate);
          tasks.push({
            id:            `property-quarterly-${ob.periodStartDate}-${ob.periodEndDate}`,
            type:          'quarterly_mtd',
            incomeSource:  'uk-property',
            title:         `UK property update · ${fmtPeriod(ob.periodStartDate, ob.periodEndDate)}`,
            subtitle:      `MTD ITSA · UK property · Tax year ${taxYear}`,
            dueDate:       ob.dueDate,
            status:        taskStatus(ob.dueDate, ob.status === 'Fulfilled' || !!earlyFiling),
            completedDate: ob.receivedDate ?? earlyFiling?.submitted_at,
            actionHref:    `/dashboard/individual/property-quarter?start=${earlyFiling?.period_start ?? ob.periodStartDate}&end=${ob.periodEndDate}`,
            earlySubmitted: !!earlyFiling,
            periodStart:   ob.periodStartDate,
            periodEnd:     ob.periodEndDate,
            periodKey:     ob.periodKey,
            taxYear,
          });
        }
      } catch (err) {
        // Not "no property": a list without the property updates would mislead.
        if (err instanceof HmrcBusyError) throw err;
        propertyFailed = true;
        console.warn('[tasks] UK property obligations unavailable:', err instanceof Error ? err.message.slice(0, 200) : err);
      }
    }

    // ── VAT return obligations ───────────────────────────────────────────────
    if (hmrc.vrn) {
      try {
        const vatObs = await getVatObligations(hmrc.vrn, token);
        for (const ob of vatObs) {
          const completed = ob.status === 'F';
          tasks.push({
            id:            `vat-${ob.periodKey}`,
            type:          'vat_return',
            title:         `VAT Return · ${fmtPeriod(ob.start, ob.end)}`,
            subtitle:      `Making Tax Digital · VAT · Due ${new Date(ob.due).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}`,
            dueDate:       ob.due,
            status:        taskStatus(ob.due, completed),
            completedDate: ob.received,
            actionHref:    `/dashboard/individual/vat`,
            periodStart:   ob.start,
            periodEnd:     ob.end,
            periodKey:     ob.periodKey,
          });
        }
      } catch (err) {
        if (err instanceof HmrcBusyError) throw err;
        /* VAT may not be set up */
      }
    }

    // Connected, but HMRC lists no self-employment, UK property or VAT periods.
    // Say so, rather than show a list with only the year-end task in it, which
    // reads as "no quarterly updates to send".
    if (nino && !tasks.some(t => t.type === 'quarterly_mtd' || t.type === 'sa_filing' || t.type === 'vat_return')) {
      return NextResponse.json({
        error: propertyFailed
          ? 'HMRC did not return your property update periods. Please try again in a few minutes.'
          : 'HMRC has no self-employment or UK property update periods for you yet. If you signed up for Making Tax Digital for Income Tax recently, check that each business is listed in your HMRC online account, then try again. You can also email hello@mtdbuddy.com and we will help.',
      }, { status: 502 });
    }

    // ── Self Assessment payments ─────────────────────────────────────────────
    // What HMRC says is owed, when we can ask; otherwise date reminders.
    let payments: 'hmrc' | 'reminder' = 'reminder';
    if (nino && saAccountsAvailable()) {
      try {
        tasks.push(...paymentTasksFromHmrc(await getSaBalanceAndTransactions(nino, token)));
        payments = 'hmrc';
      } catch (err) {
        console.warn('[tasks] Self Assessment Accounts unavailable:', err instanceof Error ? err.message.slice(0, 200) : err);
      }
    }
    if (payments === 'reminder') tasks.push(...paymentReminders());
    paymentsSource = payments;
  } catch (err) {
    // 401 INVALID_CREDENTIALS: HMRC no longer accepts the saved sign-in, for
    // example because the customer withdrew MTD Buddy's access.
    if (err instanceof HmrcReconnectError || (err instanceof HmrcApiError && err.status === 401 && err.code === 'INVALID_CREDENTIALS')) {
      return NextResponse.json({ error: 'HMRC_RECONNECT' }, { status: 401 });
    }
    if (err instanceof HmrcBusyError) return NextResponse.json({ error: err.code, detail: err.message }, { status: 503 });
    const msg = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ error: msg }, { status: 502 });
  }

  // ── Year end: final declaration ──────────────────────────────────────────
  // One task for the MTD tax year still to be finalised: the earliest tax
  // year (from 2026-27, when MTD for Income Tax starts) that has begun and
  // whose 31 January deadline has not passed. HMRC's final-declaration
  // obligation, when it comes back with the quarterly ones, takes its place.
  if (nino) {
    const today = new Date().toISOString().slice(0, 10);
    for (let y = 2026; y <= new Date().getUTCFullYear(); y++) {
      const taxYear = `${y}-${String((y + 1) % 100).padStart(2, '0')}`;
      const due = `${y + 2}-01-31`;
      if (today < `${y}-04-06` || today > due) continue;
      const fromHmrc = tasks.find(t => t.type === 'sa_filing' && t.taxYear === taxYear);
      if (fromHmrc) { fromHmrc.actionHref = `/dashboard/individual/year-end?taxYear=${taxYear}`; break; }
      tasks.push({
        id:         `sa-filing-${taxYear}`,
        type:       'sa_filing',
        title:      'Year end · Final declaration',
        subtitle:   `Tax year ${taxYear} · Due ${new Date(due).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}`,
        dueDate:    due,
        status:     taskStatus(due, false),
        actionHref: `/dashboard/individual/year-end?taxYear=${taxYear}`,
        taxYear,
      });
      break;
    }
  }

  // Deduplicate and sort by due date
  const seen = new Set<string>();
  const unique = tasks.filter(t => { if (seen.has(t.id)) return false; seen.add(t.id); return true; });
  unique.sort((a, b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime());

  // payments: 'hmrc' means the payment tasks are what HMRC says is owed, so
  // none of them means nothing to pay.
  // sandbox: the data is HMRC's test data, not this person's real record.
  return NextResponse.json({ tasks: unique, payments: paymentsSource, sandbox: !IS_HMRC_PRODUCTION });
}
