'use client';
import { useTranslations, useLocale } from 'next-intl';
import { useState, useEffect, useCallback, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { TrendingUp, TrendingDown, CheckCircle2, ChevronRight, Info, PenLine, Upload } from 'lucide-react';
import { hmrcFetch, showOnScreen } from '@/lib/hmrc-client';
import { intlLocale, pounds as gbp } from '@/lib/intl';
import ShareAfterFiling from '@/components/ShareAfterFiling';
import { CsvImport } from '@/app/dashboard/reconcile/RecordsClient';
import UnassignedRecords, { type UnassignedRecord } from './UnassignedRecords';
import type { SelfEmployment } from '@/lib/self-employments';
import { recordsUrl, aiSortIds } from '@/lib/records-client';
import { earlySubmissionOpensOn, isEarlySubmissionWindow, isRealDate, periodHasEnded, submissionOpensOn, taxYearOfDate, ukToday } from '@/lib/period';

const EXPENSE_FIELDS = [
  { key: 'costOfGoods',          label: 'Cost of goods / materials',    hint: 'Stock, raw materials, direct costs' },
  { key: 'staffCosts',           label: 'Staff costs',                   hint: 'Wages, salaries, subcontractor fees' },
  { key: 'travelCosts',          label: 'Travel & subsistence',          hint: 'Business travel, fuel, accommodation' },
  { key: 'premisesRunningCosts', label: 'Premises & running costs',      hint: 'Rent, utilities, insurance' },
  { key: 'adminCosts',           label: 'Admin & office costs',          hint: 'Stationery, phone, postage' },
  { key: 'advertisingCosts',     label: 'Advertising & marketing',       hint: 'Website, ads, social media' },
  { key: 'professionalFees',     label: 'Professional fees',             hint: 'Accountant, legal, consultant fees' },
  { key: 'otherExpenses',        label: 'Other allowable expenses',      hint: 'Any other deductible costs' },
];

// The page's language, for dates; set by QuarterForm from next-intl.
let LOCALE = 'en-GB';
function fmtDate(d: string) {
  return new Date(d).toLocaleDateString(LOCALE, { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
}

// What the customer reads when a submission is refused, in their language.
// HMRC's own message is quoted as HMRC wrote it (English), with its code and
// the reference HMRC's support team asks for.
type SubmitError = { error?: string; code?: string; periodEndDate?: string; opensOn?: string; hmrcCode?: string | null; hmrcMessage?: string | null; correlationId?: string | null };
function submitErrorText(data: SubmitError, t: ReturnType<typeof useTranslations>): string {
  if (data.code === 'PERIOD_NOT_ENDED' && data.periodEndDate && data.opensOn) {
    return t('periodNotEnded', { end: fmtDate(data.periodEndDate), opens: fmtDate(data.opensOn) });
  }
  if (data.code === 'EARLY_SUBMISSION_CONFIRMATION_REQUIRED') return t('earlyConfirmNeeded');
  if (data.code === 'BUSINESS_REQUIRED') return t('businessRequired');
  if (data.code === 'BUSINESS_NOT_FOUND') return t('businessNotFound');
  if (data.code === 'UNASSIGNED_RECORDS') return t('assignFirst');
  if (data.code === 'EARLY_NOT_ACCEPTED_YET' && data.opensOn) return t('earlyNotAcceptedYet', { opens: fmtDate(data.opensOn) });
  if (data.code === 'HMRC_REJECTED') {
    const parts = [t('hmrcRejected')];
    const said = data.hmrcMessage ?? data.hmrcCode;
    if (said) parts.push(t('hmrcSaid', { message: said, code: data.hmrcMessage && data.hmrcCode ? ` (${data.hmrcCode})` : '' }));
    if (data.correlationId) parts.push(t('hmrcRef', { ref: data.correlationId }));
    return parts.join(' ');
  }
  return data.error ?? t('submitFailed');
}

const num = (v: string | undefined) => { const n = parseFloat(v || '0'); return Number.isFinite(n) ? n : 0; };
const round2 = (n: number) => Math.round(n * 100) / 100;
const sameMoney = (a: number, b: number) => Math.abs(a - b) < 0.005;
type Figures = { turnover: number; expenses: Record<string, number> };

function QuarterForm() {
  const params  = useSearchParams();
  const router  = useRouter();
  const t  = useTranslations('quarter');
  const tE = useTranslations('history.exp');
  const tH = useTranslations('quarter.hint');
  LOCALE = intlLocale(useLocale());
  // A date that is not on the calendar counts as missing.
  const dateParam = (k: string) => { const v = params.get(k); return isRealDate(v) ? v : ''; };
  const start   = dateParam('start');
  const end     = dateParam('end');
  const resendEarlyUpdate = params.get('resend') === '1';
  const today = ukToday();
  const notEnded = !!end && !periodHasEnded(end, today);
  const inEarlyWindow = !resendEarlyUpdate && !!start && start <= today && !!end && isEarlySubmissionWindow(end, today);
  const opensOn  = end ? submissionOpensOn(end) : '';
  // While a quarter is running its figures can still be saved, dated today
  // (a record cannot be dated in the future), so they are kept until the
  // update opens. Only once the quarter has started: today must fall inside it.
  const canSaveEarly = notEnded && !!start && start <= ukToday();
  const earlyOpensOn = end ? earlySubmissionOpensOn(end) : '';
  const taxYear = start ? taxYearOfDate(start) : '';
  // ?clientId= : an agent filing for one of their clients. Same review and
  // submit flow; the figures come from that client's records and the update
  // is sent with the agent's HMRC sign-in.
  const clientId = params.get('clientId');
  const clientQs = clientId ? `clientId=${encodeURIComponent(clientId)}` : '';
  // ?business= : HMRC's id of the self-employment business this update is for.
  // Only needed, and only shown, when HMRC lists more than one.
  const business = params.get('business');
  const [businesses, setBusinesses] = useState<SelfEmployment[] | null>(null);
  const [unassigned, setUnassigned] = useState<UnassignedRecord[]>([]);
  const several = (businesses?.length ?? 0) > 1;
  const current = several ? businesses!.find(b => b.businessId === business) : undefined;
  const mustChoose = several && !current;
  const businessId = current?.businessId;
  const backHref = clientId ? `/dashboard/agent/clients/${clientId}` : '/dashboard/individual';
  // An agent's client has no separate records page: their records are
  // managed here, by uploading the statement for the quarter.

  const [turnover,   setTurnover]   = useState('');
  const [expenses,   setExpenses]   = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitted,  setSubmitted]  = useState(false);
  const [submittedEarly, setSubmittedEarly] = useState(false);
  const [error,      setError]      = useState('');
  const [hinted,     setHinted]     = useState<string | null>(null);
  const [pulling,    setPulling]    = useState(false);
  const [pulledAt,   setPulledAt]   = useState<string | null>(null);
  const [unreviewed, setUnreviewed] = useState(0);
  // What the records currently add up to. Any figure the customer changes is
  // compared against this and saved to their records as an adjustment.
  const [baseline,   setBaseline]   = useState<Figures | null>(null);
  // From 2025-26 HMRC takes a cumulative summary: the records from 6 April
  // to the end of this quarter, added up. Shown before submitting.
  const [yearToDate, setYearToDate] = useState<{ periodStartDate: string; periodEndDate: string; turnover: number; expenses: Record<string, number> } | null>(null);
  const [noRecords,  setNoRecords]  = useState(false);
  const [showImport, setShowImport] = useState(false);
  const [notice,     setNotice]     = useState('');
  const [sorting,    setSorting]    = useState<{ done: number; total: number } | null>(null);
  const [savingAdj,  setSavingAdj]  = useState(false);
  const [adjSaved,   setAdjSaved]   = useState(0);
  const [savedEarly, setSavedEarly] = useState(false);
  // Review step before anything is sent to HMRC (WCAG 3.3.4 Error Prevention:
  // a submission has legal effect, so the figures are shown back for
  // confirmation first).
  const [confirming, setConfirming] = useState(false);
  const [earlyConfirmationFor, setEarlyConfirmationFor] = useState('');
  const period = `${clientId ?? ''}:${businessId ?? ''}:${start}:${end}`;
  const expectsNoFurtherTransactions = earlyConfirmationFor === period;
  const canSubmit = pulledAt != null && unassigned.length === 0 && (!notEnded || (inEarlyWindow && expectsNoFurtherTransactions));

  // HMRC MTD-ITSA production requirement (In-Year #6): quarterly figures
  // come from the customer's digital record (their business records). The
  // figures are filled in from the records for the period. The customer may
  // change a figure; before anything is sent, every change is saved to their
  // records as an adjustment dated at the end of the period (or today when
  // filing early). The figures sent to HMRC are pulled from those records.
  const handlePull = useCallback(async (): Promise<Figures | null> => {
    if (!start || !end) { setError(t('missingDates')); return null; }
    setPulling(true); setError(''); setConfirming(false);
    try {
      const res  = await fetch(`/api/individual/quarter-totals?start=${encodeURIComponent(start)}&end=${encodeURIComponent(end)}${clientQs ? `&${clientQs}` : ''}${businessId ? `&business=${encodeURIComponent(businessId)}` : ''}`);
      const data = await res.json();
      if (res.status === 404 && data.error === 'no_records') {
        // No records yet: the customer can still type the figures in. Each
        // figure is saved to their records as an adjustment before sending,
        // so what goes to HMRC still comes from their digital records.
        const zero: Figures = { turnover: 0, expenses: Object.fromEntries(EXPENSE_FIELDS.map(f => [f.key, 0])) };
        setNoRecords(true); setShowImport(false); setPulledAt(new Date().toISOString()); setBaseline(zero);
        setUnassigned([]); setTurnover(''); setExpenses({}); setYearToDate(null); setUnreviewed(0);
        return zero;
      }
      if (!res.ok || data.error) {
        setError(data.detail ?? data.error ?? t('pullFailed'));
        return null;
      }
      setNoRecords(false);
      setUnassigned(data.unassigned ?? []);
      const fig: Figures = { turnover: Number(data.turnover) || 0, expenses: {} };
      const next: Record<string, string> = {};
      for (const f of EXPENSE_FIELDS) {
        fig.expenses[f.key] = Number(data.expenses[f.key] ?? 0) || 0;
        next[f.key] = String(fig.expenses[f.key]);
      }
      setTurnover(String(fig.turnover));
      setExpenses(next);
      setBaseline(fig);
      setYearToDate(data.yearToDate ?? null);
      setUnreviewed(Number(data.unreviewed) || 0);
      setPulledAt(new Date().toISOString());
      return fig;
    } finally {
      setPulling(false);
    }
  }, [start, end, clientQs, businessId]);

  // Opened without a period, for example from an old link: the quarters are
  // listed on the page before this one.
  const noPeriod = !start || !end;
  useEffect(() => { if (noPeriod) router.replace(backHref); }, [noPeriod, router, backHref]);

  // Which businesses HMRC lists. If that cannot be read, the page still works
  // for entering figures; sending asks HMRC again and refuses to guess.
  useEffect(() => {
    let off = false;
    hmrcFetch(`/api/hmrc/businesses${clientQs ? `?${clientQs}` : ''}`)
      .then(r => r.json()).then(d => { if (!off) setBusinesses(Array.isArray(d.businesses) ? d.businesses : []); })
      .catch(() => { if (!off) setBusinesses([]); });
    return () => { off = true; };
  }, [clientQs]);

  // Fill the figures in as soon as it is known which business they are for.
  useEffect(() => { if (start && end && businesses && !mustChoose) handlePull(); }, [start, end, businesses, mustChoose, handlePull]);

  // After a statement is uploaded here: sort this period's new records with
  // AI, then fill the figures in from the records.
  async function afterImport(msg: string) {
    setShowImport(false);
    setNotice(msg);
    try {
      const res = await fetch(`${recordsUrl(clientId)}${clientId ? '&' : '?'}start=${start}&end=${end}`);
      const data = await res.json();
      const ids: string[] = (data.records ?? []).filter((r: { category: string }) => r.category === 'unreviewed').map((r: { id: string }) => r.id);
      if (ids.length) {
        const { sorted } = await aiSortIds(clientId, ids, (done, total) => setSorting({ done, total }));
        setNotice(n => `${n} ${t('aiSorted', { sorted, total: ids.length })}`);
      }
    } catch { /* sorting is a convenience; the figures are still pulled below */ }
    finally { setSorting(null); }
    await handlePull();
  }

  // Changes the customer made to the figures, as adjustment records.
  function pendingAdjustments() {
    if (!baseline) return [];
    const out: { description: string; amount: number; category: 'business_income' | 'business_expense'; expenseBucket?: string; label: string; from: number; to: number }[] = [];
    const tv = round2(num(turnover));
    if (!sameMoney(tv, baseline.turnover)) {
      out.push({ label: t('turnover'), from: baseline.turnover, to: tv, category: 'business_income', amount: round2(tv - baseline.turnover),
        description: `Adjustment to turnover, quarterly update ${start} to ${end}` });
    }
    for (const f of EXPENSE_FIELDS) {
      const v = round2(num(expenses[f.key]));
      const was = baseline.expenses[f.key] ?? 0;
      if (!sameMoney(v, was)) {
        // Expenses are stored as money out (negative), so a higher expense is a more negative record.
        out.push({ label: tE(f.key), from: was, to: v, category: 'business_expense', expenseBucket: f.key, amount: round2(-(v - was)),
          description: `Adjustment to ${f.label.toLowerCase()}, quarterly update ${start} to ${end}` });
      }
    }
    return out;
  }

  // Save the changes to the records, then pull the figures from the records
  // again so the submission matches them.
  // `date` defaults to the last day of the period; a running quarter's
  // figures are saved dated today instead (see canSaveEarly).
  async function saveAdjustments(date: string = end): Promise<boolean> {
    const adj = pendingAdjustments();
    if (!adj.length) return true;
    setSavingAdj(true); setError('');
    try {
      const res = await fetch(recordsUrl(clientId), {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ source: 'manual', businessId, records: adj.map(a => ({ date, description: a.description, amount: a.amount, category: a.category, expenseBucket: a.expenseBucket })) }),
      });
      if (!res.ok) throw new Error();
      const wanted = { t: round2(num(turnover)), e: Object.fromEntries(EXPENSE_FIELDS.map(f => [f.key, round2(num(expenses[f.key]))])) };
      const fig = await handlePull();
      if (!fig || !sameMoney(fig.turnover, wanted.t) || EXPENSE_FIELDS.some(f => !sameMoney(fig.expenses[f.key] ?? 0, wanted.e[f.key]))) {
        setError(t('mismatch'));
        return false;
      }
      setAdjSaved(n => n + adj.length);
      return true;
    } catch {
      setError(t('saveFailed'));
      return false;
    } finally {
      setSavingAdj(false);
    }
  }

  // A running quarter: keep the figures typed so far in the records.
  async function handleSaveEarly() {
    setSavedEarly(false);
    if (await saveAdjustments(ukToday())) setSavedEarly(true);
  }
  const unsaved = pendingAdjustments().length > 0;

  const totalExpenses = EXPENSE_FIELDS.reduce((sum, f) => sum + parseFloat(expenses[f.key] || '0'), 0);
  const income        = parseFloat(turnover || '0');
  const profit        = income - totalExpenses;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!start || !end) { setError(t('missingDates')); return; }
    const today = ukToday();
    const sendingEarly = !periodHasEnded(end, today);
    if (sendingEarly && (resendEarlyUpdate || start > today || !isEarlySubmissionWindow(end, today))) {
      setError(t('periodNotEnded', { end: fmtDate(end), opens: fmtDate(opensOn) }));
      return;
    }
    if (sendingEarly && !expectsNoFurtherTransactions) {
      setError(t('earlyConfirmNeeded'));
      return;
    }
    if (!pulledAt) return;
    if (!confirming) {
      if (!(await saveAdjustments(sendingEarly ? today : end))) return;
      setConfirming(true);
      return;
    }
    setError('');
    setSubmitting(true);

    const expObj: Record<string, number> = {};
    for (const f of EXPENSE_FIELDS) expObj[f.key] = parseFloat(expenses[f.key] || '0');

    try {
      const res = await hmrcFetch(`/api/hmrc/submit-quarter${clientQs ? `?${clientQs}` : ''}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          taxYear, periodStartDate: start, periodEndDate: end, turnover: income, expenses: expObj,
          expectsNoFurtherTransactions: sendingEarly && expectsNoFurtherTransactions,
          resendEarlyUpdate, businessId,
        }),
      });
      const data = await res.json();
      if (data.error) { setError(submitErrorText(data, t)); setConfirming(false); return; }
      setSubmittedEarly(sendingEarly);
      setSubmitted(true);
    } catch {
      setError(t('submitFailed'));
    } finally {
      setSubmitting(false);
    }
  }

  if (noPeriod) return null;

  if (submitted) {
    return (
      <div className="p-4 sm:p-8 max-w-lg">
        <div className="flex flex-col items-center text-center py-12">
          <div className="w-16 h-16 rounded-full flex items-center justify-center mb-6" style={{ backgroundColor: '#F0EBE1' }}>
            <CheckCircle2 size={36} color="#A04E1C" />
          </div>
          <h1 style={{ fontFamily: 'var(--font-display), Playfair Display, Georgia, serif', fontSize: '1.75rem', fontWeight: 700, color: '#1C1208', marginBottom: '0.5rem' }}>
            {t('doneTitle')}
          </h1>
          {current && <p className="font-semibold mb-1" style={{ color: '#1C1208', overflowWrap: 'anywhere' }}>{current.name}</p>}
          <p className="text-sm mb-2" style={{ color: '#6B6256' }}>
            {start && end ? `${fmtDate(start)} – ${fmtDate(end)}` : taxYear}
          </p>
          <p className="text-sm mb-8" style={{ color: '#4A4035' }}>
            {t('doneBody')}{submittedEarly && ` ${t('earlyFollowUp')}`}
          </p>
          {!clientId && <div className="w-full mb-8"><ShareAfterFiling where="quarter" /></div>}
          {clientId ? (
            <Link href={backHref}
              className="inline-flex items-center gap-1.5 px-6 py-3 rounded-full font-semibold text-sm"
              style={{ backgroundColor: '#1C1208', color: '#FDFCF8', textDecoration: 'none' }}>
              {t('backToClient')} <ChevronRight size={14} />
            </Link>
          ) : (
            <div className="flex flex-col sm:flex-row gap-3 w-full sm:w-auto">
              <Link href="/dashboard/individual/history"
                className="inline-flex items-center justify-center gap-1.5 px-6 py-3 rounded-full font-semibold text-sm"
                style={{ backgroundColor: '#FFFFFF', color: '#1C1208', border: '1.5px solid #1C1208', textDecoration: 'none' }}>
                {t('viewHistory')}
              </Link>
              <Link href="/dashboard/individual"
                className="inline-flex items-center justify-center gap-1.5 px-6 py-3 rounded-full font-semibold text-sm"
                style={{ backgroundColor: '#1C1208', color: '#FDFCF8', border: '1.5px solid #1C1208', textDecoration: 'none' }}>
                {t('backToSa')} <ChevronRight size={14} />
              </Link>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-8">
      <Link href={backHref} className="text-sm mb-6 inline-block" style={{ color: '#6B6256', textDecoration: 'none' }}>
        ← {clientId ? t('backToClient') : t('sa')}
      </Link>

      <div className="mb-8">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-medium mb-3" style={{ backgroundColor: '#F0EBE1', color: '#A04E1C', border: '1px solid #A04E1C30' }}>
          {t('badge', { year: taxYear })}
        </div>
        <h1 style={{ fontFamily: 'var(--font-display), Playfair Display, Georgia, serif', fontSize: '2rem', fontWeight: 700, color: '#1C1208' }}>
          {start ? fmtDate(start) : t('title')}
        </h1>
        {start && end && <p className="text-sm mt-1" style={{ color: '#6B6256' }}>{t('to', { date: fmtDate(end) })}</p>}
        {current && (
          <p className="mt-3 text-base font-semibold" style={{ color: '#1C1208', overflowWrap: 'anywhere' }}>
            {t('forBusiness', { name: current.name })}
            <span className="block text-xs font-normal mt-0.5" style={{ color: '#6B6256' }}>{t('hmrcBusinessId', { id: current.businessId })}</span>
          </p>
        )}
        {clientId && (
          <p className="text-sm mt-2 font-semibold" style={{ color: '#7A4A1E' }}>
            {t('agentNote')} <Link href={backHref} style={{ color: '#A04E1C' }}>{t('backToClient')}</Link>
          </p>
        )}
        {resendEarlyUpdate && <p className="text-sm mt-2" style={{ color: '#6B6256' }}>{t('resendHelp')}</p>}
      </div>

      {mustChoose && (
        <section aria-labelledby="choose-heading" className="mb-6 p-5 rounded-2xl" style={{ border: '1.5px solid #1C1208', backgroundColor: '#FFFFFF' }}>
          <h2 id="choose-heading" className="font-bold text-base mb-1" style={{ color: '#1C1208' }}>{t('chooseTitle')}</h2>
          <p className="text-sm mb-4" style={{ color: '#4A4035', lineHeight: 1.55 }}>{t('chooseBody')}</p>
          <ul className="space-y-2" style={{ listStyle: 'none', padding: 0 }}>
            {businesses!.map(b => {
              const q = new URLSearchParams(params.toString()); q.set('business', b.businessId);
              return (
                <li key={b.businessId}>
                  <Link href={`/dashboard/individual/quarter?${q}`} className="flex items-center justify-between gap-3 p-4 rounded-xl"
                    style={{ border: '1.5px solid #DDD5C8', color: '#1C1208', textDecoration: 'none' }}>
                    <span style={{ overflowWrap: 'anywhere' }}><strong>{b.name}</strong>
                      <span className="block text-xs mt-0.5" style={{ color: '#6B6256' }}>{t('hmrcBusinessId', { id: b.businessId })}</span></span>
                    <ChevronRight size={16} style={{ flexShrink: 0 }} aria-hidden />
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {!mustChoose && notEnded && (
        <div role="status" className="p-4 rounded-xl mb-6 text-sm" style={{ backgroundColor: '#FEF3C7', color: '#92400E', lineHeight: 1.55 }}>
          <p className="font-semibold mb-1">{inEarlyWindow ? t('earlyTitle') : t('notEndedOpens', { opens: fmtDate(opensOn) })}</p>
          <p>{inEarlyWindow
            ? t('earlyBody', { end: fmtDate(end), opens: fmtDate(opensOn) })
            : t('notEndedBody', { start: fmtDate(start), end: fmtDate(end) })}</p>
          {!inEarlyWindow && !resendEarlyUpdate && (
            <p className="mt-2">{t('earlyAvailableOn', { date: fmtDate(start > earlyOpensOn ? start : earlyOpensOn) })}</p>
          )}
          {/* HMRC rolls the quarters before someone signed up into their first
              update (e.g. 6 April to 5 January). Say so, or the customer
              thinks two quarters are missing (owner, 2026-12-08). */}
          {params.get('first') === '1' && <p className="mt-2">{t('includesEarlier', { start: fmtDate(start) })}</p>}
        </div>
      )}

      {error && (
        <div ref={showOnScreen} role="alert" className="p-4 rounded-xl mb-6 text-sm" style={{ backgroundColor: '#FEE2E2', color: '#991B1B', overflowWrap: 'anywhere' }}>{error}</div>
      )}

      {!mustChoose && <>
      {several && unassigned.length > 0 && (
        <UnassignedRecords records={unassigned} businesses={businesses!} clientId={clientId} onSaved={handlePull} />
      )}

      {/* Two ways in: type the figures, or upload a statement. Either way the
          figures end up in the customer's records (HMRC MTD-ITSA In-Year #6). */}
      <div className="mb-6 p-4 rounded-2xl" style={{ backgroundColor: '#F5EDDC', border: '1px solid #E5CFA8' }}>
        <div className="flex items-start gap-3">
          <div className="flex-1 text-sm" style={{ color: '#4A4035', lineHeight: 1.55 }}>
            <p className="font-semibold mb-3" style={{ color: '#1C1208' }}>
              {noRecords || !pulledAt ? t('twoWays') : notEnded && !inEarlyWindow ? t('soFar', { opens: fmtDate(opensOn) }) : t('filledIn')}
            </p>
            <div className="grid sm:grid-cols-2 gap-2">
              <button type="button"
                onClick={() => { setShowImport(false); const el = document.getElementById('turnover-input') as HTMLInputElement | null; el?.scrollIntoView({ behavior: 'smooth', block: 'center' }); el?.focus({ preventScroll: true }); }}
                className="flex items-center justify-center gap-2 text-sm font-semibold px-4 py-3 rounded-full"
                style={{ backgroundColor: '#1C1208', color: '#FDFCF8', border: '1.5px solid #1C1208', cursor: 'pointer' }}>
                <PenLine size={16} style={{ flexShrink: 0 }} />
                {noRecords || !pulledAt ? t('typeIn') : t('changeFigure')}
              </button>
              <button type="button" onClick={() => setShowImport(v => !v)} aria-expanded={showImport}
                className="flex items-center justify-center gap-2 text-sm font-semibold px-4 py-3 rounded-full"
                style={{ backgroundColor: '#A04E1C', color: '#FDFCF8', border: '1.5px solid #A04E1C', cursor: 'pointer' }}>
                <Upload size={16} style={{ flexShrink: 0 }} />
                {t('upload')}
              </button>
            </div>
            <div aria-live="polite">
              {sorting && <p role="status" className="mt-2 text-xs font-semibold" style={{ color: '#7A4A1E' }}>✦ {t('aiSorting', { done: sorting.done, total: sorting.total })}</p>}
              {notice && !sorting && <p role="status" className="mt-2 text-xs font-semibold" style={{ color: '#4B6A4E' }}>{notice}</p>}
            </div>
            {pulledAt && unreviewed > 0 && (
              <p role="status" className="mt-2 text-xs font-semibold" style={{ color: '#8A3A12' }}>
                {t('unreviewed', { n: unreviewed })}{' '}
                {t('changeIfCounted')}
              </p>
            )}
          </div>
        </div>
        {showImport && (
          <div className="mt-4" style={{ marginLeft: 0 }}>
            <CsvImport url={recordsUrl(clientId)} businessId={businessId} onDone={afterImport} onCancel={() => setShowImport(false)}
              range={start && end ? { start, end } : undefined} />
          </div>
        )}
      </div>

      <form onSubmit={handleSubmit}>
        <div className="flex flex-col lg:flex-row gap-6 lg:gap-8 lg:items-start">

          {/* Left: form */}
          <div className="w-full min-w-0 flex-1 space-y-6">
            <div className="p-6 rounded-2xl" style={{ border: '1.5px solid #E8E2DA', backgroundColor: '#FDFCF8' }}>
              <div className="flex items-center gap-2 mb-4">
                <TrendingUp size={18} color="#4B6A4E" />
                <h2 className="font-bold text-sm" style={{ color: '#1C1208' }}>{t('income')}</h2>
              </div>
              <label className="block">
                <span className="text-sm block mb-1.5" style={{ color: '#4A4035' }}>{start && end ? t('turnoverPeriod', { start: fmtDate(start), end: fmtDate(end) }) : t('turnoverQuarter')}</span>
                <div className="relative">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 font-semibold" style={{ color: '#6B6256' }}>£</span>
                  <input
                    id="turnover-input" type="number" min="0" step="0.01" inputMode="decimal"
                    value={turnover} placeholder="0.00" disabled={!pulledAt}
                    onChange={e => { setTurnover(e.target.value); setConfirming(false); }}
                    className="w-full pl-8 pr-4 py-3.5 rounded-xl text-base font-semibold focus-visible:outline-2 focus-visible:outline-[#A04E1C]"
                    style={{ border: `1.5px solid ${baseline && !noRecords && !sameMoney(num(turnover), baseline.turnover) ? '#A04E1C' : '#DDD5C8'}`, backgroundColor: '#FFFFFF', color: '#1C1208' }}
                  />
                </div>
                <ChangedNote from={baseline?.turnover} to={num(turnover)} fresh={noRecords} />
              </label>
            </div>

            <div className="p-6 rounded-2xl" style={{ border: '1.5px solid #E8E2DA', backgroundColor: '#FDFCF8' }}>
              <div className="flex items-center gap-2 mb-4">
                <TrendingDown size={18} color="#A04E1C" />
                <h2 className="font-bold text-sm" style={{ color: '#1C1208' }}>{t('expenses')}</h2>
              </div>
              <div className="space-y-3">
                {EXPENSE_FIELDS.map(f => (
                  <div key={f.key}>
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-sm" style={{ color: '#4A4035' }}>{tE(f.key)}</span>
                      {/* Out of the tab order: Tab goes box to box. Focusing a box shows its hint instead. */}
                      <button type="button" tabIndex={-1} onMouseEnter={() => setHinted(f.key)} onMouseLeave={() => setHinted(null)}
                        onClick={() => setHinted(h => h === f.key ? null : f.key)}
                        aria-label={t('about', { label: tE(f.key) })} aria-expanded={hinted === f.key}
                        style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0, color: '#6B6256' }}>
                        <Info size={13} aria-hidden />
                      </button>
                    </div>
                    <span id={`hint-${f.key}`} className="sr-only">{tH(f.key)}</span>
                    {hinted === f.key && (
                      <p aria-hidden className="text-xs px-2 py-1 rounded-lg mb-1" style={{ backgroundColor: '#F0EBE1', color: '#4A4035' }}>{tH(f.key)}</p>
                    )}
                    <div className="relative">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm" style={{ color: '#6B6256' }}>£</span>
                      {/* No onBlur: hiding the hint as the button below is pressed moved that
                          button up, and the first click was lost (stg-055). */}
                      <input
                        type="number" min="0" step="0.01" inputMode="decimal"
                        aria-label={tE(f.key)} aria-describedby={`hint-${f.key}`}
                        onFocus={() => setHinted(f.key)}
                        value={expenses[f.key] ?? ''}
                        placeholder="0.00" disabled={!pulledAt}
                        onChange={e => { const v = e.target.value; setExpenses(x => ({ ...x, [f.key]: v })); setConfirming(false); }}
                        className="w-full pl-7 pr-3 py-2.5 rounded-xl text-sm focus-visible:outline-2 focus-visible:outline-[#A04E1C]"
                        style={{ border: `1px solid ${baseline && !noRecords && !sameMoney(num(expenses[f.key]), baseline.expenses[f.key] ?? 0) ? '#A04E1C' : '#DDD5C8'}`, backgroundColor: '#FFFFFF', color: '#1C1208' }}
                      />
                    </div>
                    <ChangedNote from={baseline?.expenses[f.key]} to={num(expenses[f.key])} fresh={noRecords} />
                  </div>
                ))}
              </div>
            </div>

            {inEarlyWindow && (
              <label className="flex items-start gap-3 p-4 rounded-xl text-sm" style={{ border: '1.5px solid #E8E2DA', color: '#1C1208' }}>
                <input
                  type="checkbox"
                  className="mt-0.5 h-4 w-4 shrink-0 accent-[#A04E1C]"
                  checked={expectsNoFurtherTransactions}
                  disabled={submitting || savingAdj}
                  onChange={e => {
                    setEarlyConfirmationFor(e.target.checked ? period : '');
                    setConfirming(false);
                  }}
                />
                {t(clientId ? 'earlyConfirmationAgent' : 'earlyConfirmation', { end: fmtDate(end) })}
              </label>
            )}

            {confirming && canSubmit && (
              <div role="region" aria-labelledby="confirm-heading" className="p-5 rounded-2xl" style={{ border: '1.5px solid #1C1208', backgroundColor: '#FFFFFF' }}>
                <h2 id="confirm-heading" className="font-bold text-sm mb-3" style={{ color: '#1C1208' }}>{t('checkTitle')}</h2>
                <dl className="text-sm space-y-1.5 mb-3" style={{ color: '#1C1208' }}>
                  {current && <div className="flex justify-between gap-4"><dt>{t('business')}</dt><dd style={{ fontWeight: 600, textAlign: 'right', overflowWrap: 'anywhere' }}>{current.name}</dd></div>}
                  <div className="flex justify-between gap-4"><dt>{t('period')}</dt><dd style={{ fontWeight: 600 }}>{start && end ? `${fmtDate(start)} – ${fmtDate(end)}` : taxYear}</dd></div>
                  <div className="flex justify-between gap-4"><dt>{t('turnover')}</dt><dd style={{ fontWeight: 600 }}>{gbp(income)}</dd></div>
                  <div className="flex justify-between gap-4"><dt>{t('totalExpenses')}</dt><dd style={{ fontWeight: 600 }}>{gbp(totalExpenses)}</dd></div>
                </dl>
                {yearToDate && (
                  <div className="text-sm mb-3 p-3 rounded-xl" style={{ backgroundColor: '#F5F0E8', color: '#1C1208' }}>
                    <p className="text-xs mb-2" style={{ color: '#4A4035', lineHeight: 1.55 }}>
                      {t('ytdIntro', { from: fmtDate(yearToDate.periodStartDate), to: fmtDate(yearToDate.periodEndDate) })}
                    </p>
                    <dl className="space-y-1">
                      <div className="flex justify-between gap-4"><dt>{t('ytdTurnover')}</dt><dd style={{ fontWeight: 600 }}>{gbp(yearToDate.turnover)}</dd></div>
                      <div className="flex justify-between gap-4"><dt>{t('ytdExpenses')}</dt><dd style={{ fontWeight: 600 }}>{gbp(Object.values(yearToDate.expenses).reduce((a, b) => a + (Number(b) || 0), 0))}</dd></div>
                    </dl>
                  </div>
                )}
                <p className="text-xs mb-4" style={{ color: '#4A4035', lineHeight: 1.55 }}>
                  {yearToDate ? t('sendTotals') : t('sendFigures')}{adjSaved > 0 ? ` ${t('adjSaved', { n: adjSaved })}` : ''} {t('fixLater')}
                </p>
                <button type="button" onClick={() => setConfirming(false)} className="text-sm font-semibold" style={{ background: 'none', border: 'none', padding: 0, color: '#A04E1C', textDecoration: 'underline', cursor: 'pointer' }}>
                  {t('goBack')}
                </button>
              </div>
            )}

            {/* A running quarter cannot be sent yet, but the figures typed in
                must not be lost: save them to the records now. */}
            {canSaveEarly && pulledAt && (
              <div>
                <button type="button" onClick={handleSaveEarly} disabled={savingAdj || !unsaved}
                  className="w-full flex items-center justify-center gap-2 py-4 rounded-xl font-semibold"
                  style={{ backgroundColor: '#1C1208', color: '#FDFCF8', border: 'none', fontSize: '0.95rem',
                    opacity: (savingAdj || !unsaved) ? 0.5 : 1, cursor: (savingAdj || !unsaved) ? 'not-allowed' : 'pointer' }}>
                  {savingAdj
                    ? <><div className="w-4 h-4 rounded-full border-2 border-white border-t-transparent animate-spin" />{t('savingChanges')}</>
                    : t('saveNow')}
                </button>
                <p role="status" aria-live="polite" className="mt-2 text-sm" style={{ color: '#4B6A4E', fontWeight: 600 }}>
                  {savedEarly && !unsaved ? t('savedForLater', { opens: fmtDate(opensOn) }) : ''}
                </p>
              </div>
            )}

            <button type="submit" disabled={submitting || savingAdj || !canSubmit}
              className="w-full flex items-center justify-center gap-2 py-4 rounded-xl font-semibold"
              style={{ backgroundColor: '#A04E1C', color: '#FDFCF8', opacity: (submitting || !canSubmit) ? 0.5 : 1, cursor: (submitting || !canSubmit) ? 'not-allowed' : 'pointer', border: 'none', fontSize: '0.95rem' }}
              title={!inEarlyWindow && notEnded ? t('notEndedTitle') : inEarlyWindow && !expectsNoFurtherTransactions ? t('earlyConfirmNeeded') : !canSubmit ? t('needRecordsTitle') : undefined}>
              {savingAdj
                ? <><div className="w-4 h-4 rounded-full border-2 border-white border-t-transparent animate-spin" />{t('savingChanges')}</>
                : submitting
                ? <><div className="w-4 h-4 rounded-full border-2 border-white border-t-transparent animate-spin" />{t('submitting')}</>
                : canSubmit && confirming
                ? <>{t('confirm')} <ChevronRight size={16} /></>
                : canSubmit
                ? <>{t('review')} <ChevronRight size={16} /></>
                : notEnded && !inEarlyWindow
                ? <>{t('opensOn', { date: fmtDate(opensOn) })}</>
                : inEarlyWindow && !expectsNoFurtherTransactions
                ? <>{t('review')}</>
                : unassigned.length > 0
                ? <>{t('assignFirst')}</>
                : <>{t('needRecords')}</>}
            </button>
          </div>

          {/* Right: live summary */}
          <div className="w-full lg:w-72 lg:flex-shrink-0 lg:sticky lg:top-8">
            <div className="rounded-2xl overflow-hidden" style={{ border: '1.5px solid #DDD5C8' }}>
              <div className="px-5 py-4" style={{ backgroundColor: '#1C1208' }}>
                <p className="text-xs font-semibold mb-1" style={{ color: '#C9BFB2' }}>{t('summary')}</p>
                <p className="text-xs" style={{ color: '#A89D90' }}>
                  {start && end
                    ? `${new Date(start).toLocaleDateString(LOCALE, { day: 'numeric', month: 'short', timeZone: 'UTC' })} – ${new Date(end).toLocaleDateString(LOCALE, { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })}`
                    : taxYear}
                </p>
              </div>
              <div className="p-5 space-y-3" style={{ backgroundColor: '#FDFCF8' }}>
                <div className="flex justify-between text-sm"><span style={{ color: '#6B6256' }}>{t('turnover')}</span><span style={{ fontWeight: 600, color: '#4B6A4E' }}>+{gbp(income)}</span></div>
                <div className="flex justify-between text-sm"><span style={{ color: '#6B6256' }}>{t('totalExpenses')}</span><span style={{ fontWeight: 600, color: '#A04E1C' }}>−{gbp(totalExpenses)}</span></div>
                <div style={{ borderTop: '1px solid #E8E2DA', paddingTop: '0.75rem' }}>
                  <div className="flex justify-between items-center">
                    <span className="text-sm font-bold" style={{ color: '#1C1208' }}>{t('netProfit')}</span>
                    <span style={{ fontSize: '1.2rem', fontWeight: 700, color: profit >= 0 ? '#4B6A4E' : '#EF4444' }}>{gbp(profit)}</span>
                  </div>
                </div>
              </div>
              {EXPENSE_FIELDS.some(f => parseFloat(expenses[f.key] || '0') > 0) && (
                <div className="px-5 py-4" style={{ backgroundColor: '#F8F7F5', borderTop: '1px solid #E8E2DA' }}>
                  <p className="text-xs font-semibold mb-2" style={{ color: '#1C1208' }}>{t('breakdown')}</p>
                  {EXPENSE_FIELDS.filter(f => parseFloat(expenses[f.key] || '0') > 0).map(f => (
                    <div key={f.key} className="flex justify-between text-xs mb-1" style={{ color: '#4A4035' }}>
                      <span style={{ maxWidth: '60%', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{tE(f.key)}</span>
                      <span>{gbp(num(expenses[f.key]))}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </form>
      </>}
    </div>
  );
}

// Under a figure the customer changed: what the records say, and what happens.
function ChangedNote({ from, to, fresh }: { from: number | undefined; to: number; fresh?: boolean }) {
  if (from == null || sameMoney(from, to)) return null;
  if (fresh) return null;
  return <ChangedText from={from} to={to} />;
}

function ChangedText({ from, to }: { from: number; to: number }) {
  const t = useTranslations('quarter');
  return (
    <p className="text-xs mt-1" style={{ color: '#7A4A1E' }}>
      {t('changed', { from: gbp(from), diff: `${to > from ? '+' : '−'}${gbp(Math.abs(round2(to - from)))}` })}
    </p>
  );
}

export default function QuarterPage() {
  return <Suspense><QuarterForm /></Suspense>;
}
