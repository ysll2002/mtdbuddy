'use client';
import { useTranslations, useLocale } from 'next-intl';
import { useState, useEffect, useCallback, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { CheckCircle2, ChevronRight } from 'lucide-react';
import { hmrcFetch } from '@/lib/hmrc-client';
import { intlLocale, pounds as gbp } from '@/lib/intl';
import ShareAfterFiling from '@/components/ShareAfterFiling';
import { earlySubmissionOpensOn, isEarlySubmissionWindow, isRealDate, periodHasEnded, submissionOpensOn, ukToday } from '@/lib/period';
import { PROPERTY_INCOME_BUCKETS, PROPERTY_EXPENSE_BUCKETS } from '@/lib/records';

// UK property quarterly update. Same flow as the self-employment page
// (../quarter): figures are filled in from the UK property records, any
// change is saved to the records as an adjustment, the year-to-date totals
// are shown for checking, and the server builds what HMRC receives from the
// records.

const IN  = PROPERTY_INCOME_BUCKETS.map(b => b.key);
const OUT = PROPERTY_EXPENSE_BUCKETS.map(b => b.key);
type Bag = Record<string, number>;
type Totals = { income: Bag; expenses: Bag };

let LOCALE = 'en-GB';
const fmtDate = (d: string) => new Date(d).toLocaleDateString(LOCALE, { day: 'numeric', month: 'long', year: 'numeric' });
const num = (v: string | undefined) => { const n = parseFloat(v || '0'); return Number.isFinite(n) ? n : 0; };
const round2 = (n: number) => Math.round(n * 100) / 100;
const same = (a: number, b: number) => Math.abs(a - b) < 0.005;
const sum = (b: Bag) => round2(Object.values(b).reduce((s, v) => s + (v || 0), 0));

type SubmitError = { error?: string; code?: string; periodEndDate?: string; opensOn?: string; hmrcCode?: string | null; hmrcMessage?: string | null; correlationId?: string | null };

function PropertyQuarterForm() {
  const params = useSearchParams();
  const router = useRouter();
  const t  = useTranslations('quarter');
  const tp = useTranslations('propertyQuarter');
  const tI = useTranslations('recordLabels.propIn');
  const tO = useTranslations('recordLabels.propOut');
  LOCALE = intlLocale(useLocale());
  // A date that is not on the calendar counts as missing.
  const dateParam = (k: string) => { const v = params.get(k); return isRealDate(v) ? v : ''; };
  const start = dateParam('start');
  const end   = dateParam('end');
  const first = params.get('first') === '1';
  const resendEarlyUpdate = params.get('resend') === '1';
  const today = ukToday();
  const notEnded = !!end && !periodHasEnded(end, today);
  const started  = !!start && start <= today;
  const inEarlyWindow = !resendEarlyUpdate && started && !!end && isEarlySubmissionWindow(end, today);
  // While a period is running its figures can still be saved, dated today (a
  // record cannot be dated in the future), so they are kept until it opens.
  const canSaveEarly = notEnded && started;
  const opensOn  = end ? submissionOpensOn(end) : '';
  const earlyOpensOn = end ? earlySubmissionOpensOn(end) : '';

  const [vals, setVals]         = useState<Record<string, string>>({});
  const [baseline, setBaseline] = useState<Totals | null>(null);
  const [ytd, setYtd]           = useState<{ fromDate: string; toDate: string; income: Bag; expenses: Bag } | null>(null);
  const [taxYear, setTaxYear]   = useState('');
  const [unreviewed, setUnrev]  = useState(0);
  const [loading, setLoading]   = useState(false);
  const [saving, setSaving]     = useState(false);
  const [adjSaved, setAdjSaved] = useState(0);
  const [confirming, setConfirming] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted]   = useState(false);
  const [submittedEarly, setSubmittedEarly] = useState(false);
  const [savedEarly, setSavedEarly] = useState(false);
  const [confirmedFor, setConfirmedFor] = useState('');
  const period = `${start}:${end}`;
  const expectsNoFurther = confirmedFor === period;
  const canSubmit = !!baseline && (!notEnded || (inEarlyWindow && expectsNoFurther));
  const [error, setError]       = useState('');

  const pull = useCallback(async (): Promise<Totals | null> => {
    if (!start || !end) { setError(t('missingDates')); return null; }
    setLoading(true); setError(''); setConfirming(false);
    try {
      const res = await fetch(`/api/individual/property-quarter-totals?start=${encodeURIComponent(start)}&end=${encodeURIComponent(end)}`);
      const data = await res.json();
      if (!res.ok || data.error) { setError(t('pullFailed')); return null; }
      const fig: Totals = { income: {}, expenses: {} };
      const next: Record<string, string> = {};
      for (const k of IN)  { fig.income[k]   = Number(data.period.income[k] ?? 0);   next[`in.${k}`]  = fig.income[k]   ? String(fig.income[k])   : ''; }
      for (const k of OUT) { fig.expenses[k] = Number(data.period.expenses[k] ?? 0); next[`out.${k}`] = fig.expenses[k] ? String(fig.expenses[k]) : ''; }
      setVals(next); setBaseline(fig); setYtd(data.yearToDate); setTaxYear(data.taxYear); setUnrev(Number(data.period.unreviewed) || 0);
      return fig;
    } catch { setError(t('pullFailed')); return null; }
    finally { setLoading(false); }
  }, [start, end, t]);

  useEffect(() => { if (start && end) pull(); }, [start, end, pull]);

  // Opened without a period, for example from an old link: the quarters are
  // listed on Self Assessment.
  const noPeriod = !start || !end;
  useEffect(() => { if (noPeriod) router.replace('/dashboard/individual'); }, [noPeriod, router]);

  const current = (): Totals => ({
    income:   Object.fromEntries(IN.map(k  => [k, round2(num(vals[`in.${k}`]))])),
    expenses: Object.fromEntries(OUT.map(k => [k, round2(num(vals[`out.${k}`]))])),
  });

  // Every changed figure becomes an adjustment record dated at period end, or
  // today while the period is still running.
  function adjustments() {
    if (!baseline) return [];
    const now = current();
    const out: { description: string; amount: number; category: 'business_income' | 'business_expense'; propertyBucket: string }[] = [];
    for (const k of IN) {
      const d = round2(now.income[k] - (baseline.income[k] ?? 0));
      if (!same(d, 0)) out.push({ category: 'business_income', propertyBucket: k, amount: d, description: `Adjustment to ${k}, UK property update ${start} to ${end}` });
    }
    for (const k of OUT) {
      const d = round2(now.expenses[k] - (baseline.expenses[k] ?? 0));
      // Expenses are stored as money out (negative).
      if (!same(d, 0)) out.push({ category: 'business_expense', propertyBucket: k, amount: -d, description: `Adjustment to ${k}, UK property update ${start} to ${end}` });
    }
    return out;
  }

  async function saveAdjustments(date: string = end): Promise<boolean> {
    const adj = adjustments();
    if (!adj.length) return true;
    setSaving(true); setError('');
    try {
      const wanted = current();
      const res = await fetch('/api/records', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ source: 'manual', incomeSource: 'uk-property', records: adj.map(a => ({ date, description: a.description, amount: a.amount, category: a.category, incomeSource: 'uk-property', propertyBucket: a.propertyBucket })) }),
      });
      if (!res.ok) throw new Error();
      const fig = await pull();
      if (!fig || IN.some(k => !same(fig.income[k] ?? 0, wanted.income[k])) || OUT.some(k => !same(fig.expenses[k] ?? 0, wanted.expenses[k]))) {
        setError(t('mismatch')); return false;
      }
      setAdjSaved(n => n + adj.length);
      return true;
    } catch { setError(t('saveFailed')); return false; }
    finally { setSaving(false); }
  }

  // A running period: keep the figures typed so far in the records.
  async function handleSaveEarly() {
    setSavedEarly(false);
    if (await saveAdjustments(ukToday())) setSavedEarly(true);
  }
  const unsaved = adjustments().length > 0;

  function errorText(d: SubmitError): string {
    if (d.code === 'PERIOD_NOT_ENDED' && d.periodEndDate && d.opensOn) return t('periodNotEnded', { end: fmtDate(d.periodEndDate), opens: fmtDate(d.opensOn) });
    if (d.code === 'EARLY_NOT_ACCEPTED_YET' && d.opensOn) return t('earlyNotAcceptedYet', { opens: fmtDate(d.opensOn) });
    if (d.code === 'EARLY_SUBMISSION_CONFIRMATION_REQUIRED') return t('earlyConfirmNeeded');
    if (d.code === 'HMRC_REJECTED') {
      const parts = [t('hmrcRejected')];
      const said = d.hmrcMessage ?? d.hmrcCode;
      if (said) parts.push(t('hmrcSaid', { message: said, code: d.hmrcMessage && d.hmrcCode ? ` (${d.hmrcCode})` : '' }));
      if (d.correlationId) parts.push(t('hmrcRef', { ref: d.correlationId }));
      return parts.join(' ');
    }
    return d.error ?? t('submitFailed');
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const now = ukToday();
    const sendingEarly = !periodHasEnded(end, now);
    if (sendingEarly && (resendEarlyUpdate || start > now || !isEarlySubmissionWindow(end, now))) {
      setError(t('periodNotEnded', { end: fmtDate(end), opens: fmtDate(opensOn) })); return;
    }
    if (sendingEarly && !expectsNoFurther) { setError(t('earlyConfirmNeeded')); return; }
    if (!confirming) {
      if (sum(current().income) === 0 && sum(current().expenses) === 0 && !(ytd && (sum(ytd.income) || sum(ytd.expenses)))) { setError(tp('needFigures')); return; }
      if (!(await saveAdjustments(sendingEarly ? now : end))) return;
      setConfirming(true);
      return;
    }
    setSubmitting(true); setError('');
    try {
      const figures = current();
      const res = await hmrcFetch('/api/hmrc/submit-property-quarter', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ periodStartDate: start, periodEndDate: end, income: figures.income, expenses: figures.expenses,
          expectsNoFurtherTransactions: sendingEarly && expectsNoFurther, resendEarlyUpdate }),
      });
      const data = await res.json();
      if (data.error) { setError(errorText(data)); setConfirming(false); return; }
      setSubmittedEarly(sendingEarly);
      setSubmitted(true);
    } catch { setError(t('submitFailed')); }
    finally { setSubmitting(false); }
  }

  const display = { fontFamily: 'var(--font-display), Playfair Display, Georgia, serif', color: '#1C1208' } as const;
  const btnDark = { backgroundColor: '#1C1208', color: '#FDFCF8', textDecoration: 'none' } as const;

  if (noPeriod) return null;

  if (submitted) {
    return (
      <div className="p-4 sm:p-8 max-w-lg">
        <div className="flex flex-col items-center text-center py-12">
          <div className="w-16 h-16 rounded-full flex items-center justify-center mb-6" style={{ backgroundColor: '#F0EBE1' }}>
            <CheckCircle2 size={36} color="#A04E1C" />
          </div>
          <h1 style={{ ...display, fontSize: '1.75rem', fontWeight: 700, marginBottom: '0.5rem' }}>{t('doneTitle')}</h1>
          <p className="text-sm mb-2" style={{ color: '#6B6256' }}>{fmtDate(start)} – {fmtDate(end)}</p>
          <p className="text-sm mb-8" style={{ color: '#4A4035' }}>{tp('doneBody')}{submittedEarly && ` ${t('earlyFollowUp')}`}</p>
          <div className="w-full mb-8"><ShareAfterFiling where="property" /></div>
          <Link href="/dashboard/individual" className="inline-flex items-center gap-1.5 px-6 py-3 rounded-full font-semibold text-sm" style={btnDark}>
            {t('backToSa')} <ChevronRight size={14} />
          </Link>
        </div>
      </div>
    );
  }

  const field = (group: 'in' | 'out', k: string, label: string) => {
    const was = baseline ? (group === 'in' ? baseline.income[k] : baseline.expenses[k]) ?? 0 : 0;
    const v = round2(num(vals[`${group}.${k}`]));
    const id = `${group}-${k}`;
    return (
      <div key={id} className="mb-3">
        <label htmlFor={id} className="block text-sm font-medium mb-1" style={{ color: '#1C1208' }}>{label}</label>
        <div className="flex items-center rounded-xl px-3" style={{ border: '1.5px solid #E6DED0', backgroundColor: '#FFFFFF' }}>
          <span className="text-sm" style={{ color: '#6B6256' }}>£</span>
          <input id={id} inputMode="decimal" type="number" step="0.01" min={group === 'in' ? 0 : undefined}
            value={vals[`${group}.${k}`] ?? ''} disabled={confirming || submitting}
            onChange={e => { setVals(s => ({ ...s, [`${group}.${k}`]: e.target.value })); setConfirming(false); }}
            className="w-full py-2.5 px-2 text-sm outline-none bg-transparent" placeholder="0.00" />
        </div>
        {baseline && !same(v, was) && (
          <p className="text-xs mt-1" style={{ color: '#7A4A1E' }}>{t('changed', { from: gbp(was), diff: gbp(round2(v - was)) })}</p>
        )}
      </div>
    );
  };

  return (
    <div className="p-4 sm:p-8 max-w-2xl">
      <Link href="/dashboard/individual" className="text-sm mb-6 inline-block" style={{ color: '#6B6256', textDecoration: 'none' }}>← {t('sa')}</Link>
      <div className="mb-6">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-medium mb-3" style={{ backgroundColor: '#F0EBE1', color: '#A04E1C', border: '1px solid #A04E1C30' }}>
          {tp('badge', { year: taxYear || '…' })}
        </div>
        <h1 style={{ ...display, fontSize: '2rem', fontWeight: 700 }}>{fmtDate(start)}</h1>
        <p className="text-sm mt-1" style={{ color: '#6B6256' }}>{t('to', { date: fmtDate(end) })}</p>
        {resendEarlyUpdate && <p className="text-sm mt-2" style={{ color: '#6B6256' }}>{t('resendHelp')}</p>}
      </div>

      {notEnded && (
        <div role="status" className="p-4 rounded-xl mb-6 text-sm" style={{ backgroundColor: '#FEF3C7', color: '#92400E', lineHeight: 1.55 }}>
          <p className="font-semibold mb-1">{inEarlyWindow ? t('earlyTitle') : t('notEndedOpens', { opens: fmtDate(opensOn) })}</p>
          <p>{inEarlyWindow
            ? t('earlyBody', { end: fmtDate(end), opens: fmtDate(opensOn) })
            : t('notEndedBody', { start: fmtDate(start), end: fmtDate(end) })}</p>
          {!inEarlyWindow && !resendEarlyUpdate && (
            <p className="mt-2">{t('earlyAvailableOn', { date: fmtDate(start > earlyOpensOn ? start : earlyOpensOn) })}</p>
          )}
          {first && <p className="mt-2">{t('includesEarlier', { start: fmtDate(start) })}</p>}
        </div>
      )}

      <p className="text-sm mb-6" style={{ color: '#4A4035', lineHeight: 1.55 }}>{notEnded && !inEarlyWindow ? t('soFar', { opens: fmtDate(opensOn) }) : tp('intro')}</p>
      {unreviewed > 0 && <p className="text-sm mb-4" style={{ color: '#7A4A1E' }}>{t('unreviewed', { n: unreviewed })}</p>}

      <form onSubmit={handleSubmit} aria-busy={loading}>
        <div className="rounded-2xl p-5 mb-5" style={{ backgroundColor: '#FDFCF8', border: '1px solid #E6DED0' }}>
          <h2 className="text-base font-semibold mb-4" style={{ color: '#1C1208' }}>{t('income')}</h2>
          {IN.map(k => field('in', k, tI(k)))}
        </div>
        <div className="rounded-2xl p-5 mb-5" style={{ backgroundColor: '#FDFCF8', border: '1px solid #E6DED0' }}>
          <h2 className="text-base font-semibold mb-4" style={{ color: '#1C1208' }}>{t('expenses')}</h2>
          {OUT.map(k => field('out', k, tO(k)))}
        </div>

        {inEarlyWindow && (
          <label className="flex items-start gap-3 p-4 mb-5 rounded-xl text-sm" style={{ border: '1.5px solid #E8E2DA', color: '#1C1208' }}>
            <input type="checkbox" className="mt-0.5 h-4 w-4 shrink-0 accent-[#A04E1C]" checked={expectsNoFurther} disabled={submitting || saving}
              onChange={e => { setConfirmedFor(e.target.checked ? period : ''); setConfirming(false); }} />
            {t('earlyConfirmation', { end: fmtDate(end) })}
          </label>
        )}

        {confirming && ytd && (
          <div className="rounded-2xl p-5 mb-5" style={{ backgroundColor: '#F3EEE6' }} role="region" aria-label={t('checkTitle')}>
            <h2 className="text-base font-semibold mb-2" style={{ color: '#1C1208' }}>{t('checkTitle')}</h2>
            <p className="text-sm mb-3" style={{ color: '#4A4035' }}>{tp('ytdIntro', { from: fmtDate(ytd.fromDate), to: fmtDate(ytd.toDate) })}</p>
            <dl className="text-sm grid grid-cols-2 gap-y-1" style={{ color: '#1C1208' }}>
              {IN.filter(k => ytd.income[k]).map(k => [<dt key={`d${k}`}>{tI(k)}</dt>, <dd key={`v${k}`} className="text-right">{gbp(ytd.income[k])}</dd>])}
              <dt className="font-semibold">{tp('totalIncome')}</dt><dd className="text-right font-semibold">{gbp(sum(ytd.income))}</dd>
              {OUT.filter(k => ytd.expenses[k]).map(k => [<dt key={`d${k}`}>{tO(k)}</dt>, <dd key={`v${k}`} className="text-right">{gbp(ytd.expenses[k])}</dd>])}
              <dt className="font-semibold">{t('totalExpenses')}</dt><dd className="text-right font-semibold">{gbp(sum(ytd.expenses))}</dd>
            </dl>
            <p className="text-sm mt-3" style={{ color: '#4A4035' }}>{tp('sendTotals')}</p>
            {adjSaved > 0 && <p className="text-xs mt-2" style={{ color: '#6B6256' }}>{t('adjSaved', { n: adjSaved })}</p>}
            <p className="text-xs mt-2" style={{ color: '#6B6256' }}>{t('fixLater')}</p>
            <button type="button" onClick={() => setConfirming(false)} className="text-sm mt-3 underline" style={{ color: '#A04E1C' }}>{t('goBack')}</button>
          </div>
        )}

        {error && <p role="alert" className="text-sm mb-4 p-3 rounded-xl" style={{ backgroundColor: '#FEE2E2', color: '#991B1B' }}>{error}</p>}

        <div className="flex flex-col sm:flex-row gap-3">
          {/* A running period cannot always be sent yet, but what was typed must
              not be lost: save it to the records now. */}
          {canSaveEarly && (
            <button type="button" onClick={handleSaveEarly} disabled={loading || saving || submitting || !baseline || !unsaved}
              className="w-full sm:w-auto px-6 py-3 rounded-full font-semibold text-sm disabled:opacity-50" style={btnDark}>
              {saving ? t('savingChanges') : t('saveNow')}
            </button>
          )}
          <button type="submit" disabled={loading || saving || submitting || !canSubmit}
            className="w-full sm:w-auto px-6 py-3 rounded-full font-semibold text-sm disabled:opacity-50" style={canSaveEarly ? { backgroundColor: '#A04E1C', color: '#FDFCF8' } : btnDark}>
            {saving && !canSaveEarly ? t('savingChanges') : submitting ? t('submitting') : confirming ? t('confirm') : notEnded && !inEarlyWindow ? t('opensOn', { date: fmtDate(opensOn) }) : t('review')}
          </button>
        </div>
        {canSaveEarly && (
          <p role="status" aria-live="polite" className="mt-3 text-sm font-semibold" style={{ color: '#4B6A4E' }}>
            {savedEarly && !unsaved ? t('savedForLater', { opens: fmtDate(opensOn) }) : ''}
          </p>
        )}
      </form>
    </div>
  );
}

export default function PropertyQuarterPage() {
  return <Suspense><PropertyQuarterForm /></Suspense>;
}
