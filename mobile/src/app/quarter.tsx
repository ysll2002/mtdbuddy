import { useCallback, useEffect, useRef, useState } from 'react';
import { type ScrollViewInstance, Text, View } from 'react-native';
import { router, Stack, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { api, ApiError, type Filing, type Me, type QuarterTotals, type SelfEmployment, type UnassignedRecord } from '@/lib/api';
import { Banner, Button, Card, Checkbox, Disclaimer, H1, H2, LinkText, Loading, MoneyField, Note, P, Row, Screen } from '@/components/ui';
import { ShareAfterFiling } from '@/components/ShareAfterFiling';
import { UnassignedRecords } from '@/components/UnassignedRecords';
import { earlySubmissionOpensOn, EXPENSE_KEYS, fmtDate, gbp, isEarlySubmissionWindow, num, periodHasEnded, round2, sameMoney, submissionOpensOn, taxYearForEnd, ukToday } from '@/lib/format';
import { submitErrorText } from '@/lib/submit-error';
import { colors, space } from '@/lib/theme';
import { useLocale, useT } from '@/i18n';

// Self-employment quarterly update. Same flow as the website
// (app/dashboard/individual/quarter/page.tsx), against the same handlers:
//  - the figures are filled in from the customer's records for the period;
//  - any figure they change is saved to their records as an adjustment
//    record dated at the period end (today while the period is still
//    running), then the figures are pulled again, so
//    what HMRC receives is what the records add up to (HMRC In-Year #6; the
//    server checks this again with figuresMatchRecords);
//  - a review step shows the figures and the year-to-date totals first;
//  - a period can be sent from the day after it ends, or in the last days of
//    it if the customer confirms no more transactions are expected; one sent
//    early can be sent again after it ends (resend=1);
//  - when HMRC lists several businesses, the update is for one of them, and
//    records that name none must be given to one first.

type Figures = { turnover: number; expenses: Record<string, number> };

// A link can change the period or business while this screen is already open.
// Start again then, so nothing from the last update (its figures, or "sent")
// is carried into this one.
export default function QuarterScreen() {
  const p = useLocalSearchParams();
  return <Quarter key={[p.start, p.end, p.business, p.resend].join()} />;
}

function Quarter() {
  const t = useT('quarter');
  const tE = useT('history.exp');
  const tH = useT('quarter.hint');
  const ta = useT('app');
  const locale = useLocale();
  const p = useLocalSearchParams<{ start: string; end: string; first?: string; business?: string; resend?: string }>();
  const start = String(p.start ?? ''), end = String(p.end ?? '');
  const first = p.first === '1';
  const today = ukToday();
  const notEnded = !!end && !periodHasEnded(end, today);
  const started = !!start && start <= today;
  // While a period is running its figures can be saved, dated today.
  const canSaveEarly = notEnded && started;
  const earlyOpensOn = end ? earlySubmissionOpensOn(end) : '';
  const opensOn = end ? submissionOpensOn(end) : '';

  const [businesses, setBusinesses] = useState<SelfEmployment[] | null>(null);
  const [picked, setPicked] = useState(p.business ? String(p.business) : '');
  const several = (businesses?.length ?? 0) > 1;
  const business = several ? businesses!.find(b => b.businessId === picked) : undefined;
  const mustChoose = several && !business;
  const businessId = business?.businessId;
  const [unassigned, setUnassigned] = useState<UnassignedRecord[]>([]);
  const [noMore, setNoMore] = useState(false);
  const [savedEarly, setSavedEarly] = useState(false);
  const [submittedEarly, setSubmittedEarly] = useState(false);

  const [me, setMe] = useState<Me | null>(null);
  const [filing, setFiling] = useState<Filing | null>(null);
  const [turnover, setTurnover] = useState('');
  const [expenses, setExpenses] = useState<Record<string, string>>({});
  const [baseline, setBaseline] = useState<Figures | null>(null);
  const [yearToDate, setYearToDate] = useState<QuarterTotals['yearToDate']>(null);
  const [unreviewed, setUnreviewed] = useState(0);
  const [noRecords, setNoRecords] = useState(false);
  const [pulling, setPulling] = useState(false);
  const [savingAdj, setSavingAdj] = useState(false);
  const [adjSaved, setAdjSaved] = useState(0);
  const [confirming, setConfirming] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const pullOnFocus = useRef(false);
  const page = useRef<ScrollViewInstance>(null);

  const pull = useCallback(async (): Promise<Figures | null> => {
    if (!start || !end) { setError(t('missingDates')); return null; }
    setPulling(true); setError(''); setConfirming(false);
    try {
      const data = await api<QuarterTotals>('/quarter-totals', { query: { start, end, ...(businessId ? { business: businessId } : {}) } });
      const fig: Figures = { turnover: Number(data.turnover) || 0, expenses: {} };
      const next: Record<string, string> = {};
      for (const k of EXPENSE_KEYS) { fig.expenses[k] = Number(data.expenses[k] ?? 0) || 0; next[k] = fig.expenses[k] ? String(fig.expenses[k]) : ''; }
      setUnassigned(data.unassigned ?? []);
      setNoRecords(false); setTurnover(fig.turnover ? String(fig.turnover) : ''); setExpenses(next); setBaseline(fig);
      setYearToDate(data.yearToDate ?? null); setUnreviewed(Number(data.unreviewed) || 0);
      return fig;
    } catch (e) {
      if (e instanceof ApiError && e.status === 404 && e.code === 'no_records') {
        // No records yet: the figures can still be typed in. Each one is
        // saved to the records as an adjustment before anything is sent.
        const zero: Figures = { turnover: 0, expenses: Object.fromEntries(EXPENSE_KEYS.map(k => [k, 0])) };
        setUnassigned([]); setNoRecords(true); setBaseline(zero); setTurnover(''); setExpenses({}); setYearToDate(null); setUnreviewed(0);
        return zero;
      }
      setError(e instanceof ApiError && e.code !== 'network' ? t('pullFailed') : (e as Error).message);
      return null;
    } finally { setPulling(false); }
  }, [start, end, t, businessId]);

  // Which businesses HMRC lists. If that cannot be read the figures can still
  // be typed in; sending asks HMRC again and refuses to guess.
  useEffect(() => {
    api<{ businesses: SelfEmployment[] }>('/hmrc/businesses').then(d => setBusinesses(d.businesses ?? [])).catch(() => setBusinesses([]));
  }, []);

  // Fill the figures in as soon as it is known which business they are for.
  useEffect(() => { if (businesses && !mustChoose) void pull(); }, [businesses, mustChoose, pull]);

  useEffect(() => {
    if (!businesses || mustChoose) return;
    api<Me>('/me').then(setMe).catch(() => {});
    api<{ filings: Filing[] }>('/history').then(h => setFiling(h.filings.find(f =>
      f.filing_type === 'quarterly' && (f.income_source ?? 'self-employment') === 'self-employment' && (f.period_start === start || !!f.early_submission_on) && f.period_end === end
      && (!businessId || !f.business_id || f.business_id === businessId)) ?? null)).catch(() => {});
  }, [businesses, mustChoose, businessId, start, end]);

  // Back from a bank statement upload: add the records up again.
  useFocusEffect(useCallback(() => {
    if (pullOnFocus.current) { pullOnFocus.current = false; setNotice(ta('done')); void pull(); }
  }, [pull, ta]));

  function pendingAdjustments() {
    if (!baseline) return [];
    const out: { description: string; amount: number; category: 'business_income' | 'business_expense'; expenseBucket?: string }[] = [];
    const tv = round2(num(turnover));
    if (!sameMoney(tv, baseline.turnover)) {
      out.push({ category: 'business_income', amount: round2(tv - baseline.turnover), description: `Adjustment to turnover, quarterly update ${start} to ${end}` });
    }
    for (const k of EXPENSE_KEYS) {
      const v = round2(num(expenses[k])), was = baseline.expenses[k] ?? 0;
      // Expenses are stored as money out (negative).
      if (!sameMoney(v, was)) out.push({ category: 'business_expense', expenseBucket: k, amount: round2(-(v - was)), description: `Adjustment to ${k}, quarterly update ${start} to ${end}` });
    }
    return out;
  }

  async function saveAdjustments(date: string = end): Promise<boolean> {
    const adj = pendingAdjustments();
    if (!adj.length) return true;
    setSavingAdj(true); setError('');
    try {
      await api('/records', { method: 'POST', body: { source: 'manual', businessId, records: adj.map(a => ({ date, description: a.description, amount: a.amount, category: a.category, expenseBucket: a.expenseBucket })) } });
      const wanted = { t: round2(num(turnover)), e: Object.fromEntries(EXPENSE_KEYS.map(k => [k, round2(num(expenses[k]))])) };
      const fig = await pull();
      if (!fig || !sameMoney(fig.turnover, wanted.t) || EXPENSE_KEYS.some(k => !sameMoney(fig.expenses[k] ?? 0, wanted.e[k]))) { setError(t('mismatch')); return false; }
      setAdjSaved(n => n + adj.length);
      return true;
    } catch (e) {
      setError(e instanceof ApiError && e.code === 'period_filed' ? e.message : t('saveFailed'));
      return false;
    } finally { setSavingAdj(false); }
  }

  const income = num(turnover);
  const totalExpenses = round2(EXPENSE_KEYS.reduce((s, k) => s + num(expenses[k]), 0));
  // Sent in the early window: nothing more can be sent until the period ends,
  // and then it replaces the early one.
  const sentEarly = !!filing?.early_submission_on;
  const resend = !notEnded && (p.resend === '1' || sentEarly);
  const inEarlyWindow = started && !sentEarly && !!end && isEarlySubmissionWindow(end, today);
  const canSubmit = !!baseline && unassigned.length === 0 && (!notEnded || (inEarlyWindow && noMore)) && !!me?.hmrcFromApp && !!me?.hmrc.connected;
  const unsaved = pendingAdjustments().length > 0;

  async function onSaveEarly() {
    setSavedEarly(false);
    if (await saveAdjustments(ukToday())) setSavedEarly(true);
  }

  async function onMain() {
    // Asked again now: the screen may have been open since before midnight.
    const now = ukToday();
    const early = !periodHasEnded(end, now);
    if (early && (!started || sentEarly || !isEarlySubmissionWindow(end, now))) { setError(t('periodNotEnded', { end: fmtDate(end, locale), opens: fmtDate(opensOn, locale) })); return; }
    if (early && !noMore) { setError(t('earlyConfirmNeeded')); return; }
    if (!confirming) {
      if (await saveAdjustments(early ? now : end)) setConfirming(true);
      return;
    }
    setSubmitting(true); setError('');
    try {
      await api('/hmrc/submit-quarter', {
        method: 'POST',
        body: { taxYear: taxYearForEnd(end), periodStartDate: start, periodEndDate: end, turnover: round2(income), expenses: Object.fromEntries(EXPENSE_KEYS.map(k => [k, round2(num(expenses[k]))])),
          expectsNoFurtherTransactions: early && noMore, resendEarlyUpdate: resend, businessId },
      });
      setSubmittedEarly(early);
      setSubmitted(true);
    } catch (e) {
      setError(submitErrorText(e, t, locale)); setConfirming(false);
    } finally { setSubmitting(false); }
  }

  if (submitted) {
    return (
      <Screen>
        <Stack.Screen options={{ title: t('doneTitle'), headerBackVisible: false }} />
        <View style={{ alignItems: 'center', paddingVertical: space(10) }}>
          <Text style={{ fontSize: 48, color: colors.accent, marginBottom: space(4) }}>✓</Text>
          <H1>{t('doneTitle')}</H1>
          {business ? <P style={{ fontWeight: '700' }}>{business.name}</P> : null}
          <P muted>{fmtDate(start, locale)} – {fmtDate(end, locale)}</P>
          <P style={{ marginTop: space(2), textAlign: 'center' }}>{t('doneBody')}{submittedEarly ? ` ${t('earlyFollowUp')}` : ''}</P>
        </View>
        <ShareAfterFiling where="quarter" />
        <Button title={t('viewHistory')} variant="secondary" onPress={() => router.dismissTo('/(tabs)/filings')} />
        <Button title={ta('done')} onPress={() => router.dismissTo('/(tabs)')} />
      </Screen>
    );
  }

  const changedNote = (from: number | undefined, to: number) =>
    from == null || noRecords || sameMoney(from, to) ? null
      : t('changed', { from: gbp(from, locale), diff: `${to > from ? '+' : '−'}${gbp(Math.abs(round2(to - from)), locale)}` });

  return (
    <Screen scrollRef={page}>
      <Stack.Screen options={{ title: t('badge', { year: end ? taxYearForEnd(end) : '' }) }} />
      <H1>{start ? fmtDate(start, locale) : t('title')}</H1>
      {end ? <P muted style={{ marginBottom: space(4) }}>{t('to', { date: fmtDate(end, locale) })}</P> : null}

      {business ? (
        <View style={{ marginBottom: space(4) }}>
          <P style={{ fontWeight: '700' }}>{t('forBusiness', { name: business.name })}</P>
          <P muted style={{ fontSize: 13 }}>{t('hmrcBusinessId', { id: business.businessId })}</P>
        </View>
      ) : null}
      {mustChoose ? (
        <Card style={{ borderColor: colors.ink, borderWidth: 1.5 }}>
          <H2>{t('chooseTitle')}</H2>
          <P style={{ marginBottom: space(2) }}>{t('chooseBody')}</P>
          {businesses!.map(b => <Button key={b.businessId} testID={`business-${b.businessId}`} title={b.name} variant="secondary" onPress={() => setPicked(b.businessId)} />)}
        </Card>
      ) : null}

      {resend ? <Banner>{t('resendHelp')}</Banner> : sentEarly ? <Banner tone="success">{t('earlyFollowUp')}</Banner> : filing?.submitted_at ? <Banner tone="success">{ta('sentOn', { date: fmtDate(filing.submitted_at, locale) })}</Banner> : null}
      {!mustChoose && notEnded && !sentEarly ? (
        <Note tone="warn" title={inEarlyWindow ? t('earlyTitle') : t('notEndedOpens', { opens: fmtDate(opensOn, locale) })}>
          <Text style={{ color: '#92400E', fontSize: 14, lineHeight: 21 }}>{inEarlyWindow ? t('earlyBody', { end: fmtDate(end, locale), opens: fmtDate(opensOn, locale) }) : t('notEndedBody', { start: fmtDate(start, locale), end: fmtDate(end, locale) })}</Text>
          {!inEarlyWindow ? <Text style={{ color: '#92400E', fontSize: 14, lineHeight: 21, marginTop: space(2) }}>{t('earlyAvailableOn', { date: fmtDate(start > earlyOpensOn ? start : earlyOpensOn, locale) })}</Text> : null}
          {first ? <Text style={{ color: '#92400E', fontSize: 14, lineHeight: 21, marginTop: space(2) }}>{t('includesEarlier', { start: fmtDate(start, locale) })}</Text> : null}
        </Note>
      ) : null}
      {me && !me.hmrcFromApp ? <Banner>{ta('notInAppYet')}</Banner> : null}
      {/* Far above the button that can cause it, so the page moves to it. */}
      {error ? <View onLayout={e => page.current?.scrollTo({ y: e.nativeEvent.layout.y - space(4) })}><Banner tone="error">{error}</Banner></View> : null}

      {!mustChoose && several && unassigned.length ? <UnassignedRecords records={unassigned} businesses={businesses!} onSaved={pull} /> : null}

      {!mustChoose ? <Card style={{ backgroundColor: '#F5EDDC', borderColor: '#E5CFA8' }}>
        <Text style={{ fontWeight: '700', color: colors.ink, marginBottom: space(2), fontSize: 15 }}>
          {noRecords || !baseline ? t('twoWays') : notEnded && !inEarlyWindow ? t('soFar', { opens: fmtDate(opensOn, locale) }) : t('filledIn')}
        </Text>
        {noRecords ? <P muted>{ta('typeIn')}</P> : null}
        <Button title={t('upload')} variant="secondary" onPress={() => { pullOnFocus.current = true; router.push({ pathname: '/import', params: { start, end, ...(businessId ? { business: businessId } : {}) } }); }} />
        {notice ? <P style={{ color: colors.green, marginTop: space(2), fontSize: 13 }}>{notice}</P> : null}
        {baseline && unreviewed > 0 ? <P style={{ color: '#8A3A12', marginTop: space(2), fontSize: 13 }}>{t('unreviewed', { n: unreviewed })} {t('changeIfCounted')}</P> : null}
      </Card> : null}

      {!baseline && (pulling || !businesses) ? <Loading /> : null}
      {baseline && !mustChoose ? (
        <>
          <Card>
            <H2>{t('income')}</H2>
            <MoneyField testID="turnover" label={t('turnoverPeriod', { start: fmtDate(start, locale), end: fmtDate(end, locale) })}
              value={turnover} onChangeText={v => { setTurnover(v); setConfirming(false); }}
              changed={!noRecords && !sameMoney(num(turnover), baseline.turnover)} note={changedNote(baseline.turnover, num(turnover))} />
          </Card>
          <Card>
            <H2>{t('expenses')}</H2>
            {EXPENSE_KEYS.map(k => (
              <View key={k}>
                <MoneyField testID={`exp-${k}`} label={tE(k)} value={expenses[k] ?? ''}
                  onChangeText={v => { setExpenses(x => ({ ...x, [k]: v })); setConfirming(false); }}
                  changed={!noRecords && !sameMoney(num(expenses[k]), baseline.expenses[k] ?? 0)}
                  note={changedNote(baseline.expenses[k], num(expenses[k]))} hint={tH(k)} />
              </View>
            ))}
          </Card>
          <Card style={{ backgroundColor: colors.ink, borderColor: colors.ink }}>
            <Text style={{ color: '#C9BFB2', fontSize: 12, fontWeight: '700', marginBottom: space(2) }}>{t('summary')}</Text>
            <SummaryRow label={t('turnover')} value={`+${gbp(income, locale)}`} />
            <SummaryRow label={t('totalExpenses')} value={`−${gbp(totalExpenses, locale)}`} />
            <SummaryRow label={t('netProfit')} value={gbp(round2(income - totalExpenses), locale)} strong />
          </Card>

          {inEarlyWindow ? (
            <Checkbox testID="early-confirm" label={t('earlyConfirmation', { end: fmtDate(end, locale) })} checked={noMore} disabled={submitting || savingAdj}
              onChange={v => { setNoMore(v); setConfirming(false); }} />
          ) : null}

          {confirming && canSubmit ? (
            <Card style={{ borderColor: colors.ink, borderWidth: 1.5 }}>
              <H2>{t('checkTitle')}</H2>
              {business ? <Row label={t('business')} value={business.name} strong /> : null}
              <Row label={t('period')} value={`${fmtDate(start, locale, { month: 'short' })} – ${fmtDate(end, locale, { month: 'short' })}`} />
              <Row label={t('turnover')} value={gbp(income, locale)} strong />
              <Row label={t('totalExpenses')} value={gbp(totalExpenses, locale)} strong />
              {yearToDate ? (
                <View style={{ backgroundColor: '#F5F0E8', borderRadius: 10, padding: space(3), marginTop: space(2) }}>
                  <P muted style={{ fontSize: 13 }}>{t('ytdIntro', { from: fmtDate(yearToDate.periodStartDate, locale), to: fmtDate(yearToDate.periodEndDate, locale) })}</P>
                  <Row label={t('ytdTurnover')} value={gbp(yearToDate.turnover, locale)} strong />
                  <Row label={t('ytdExpenses')} value={gbp(Object.values(yearToDate.expenses).reduce((a, b) => a + (Number(b) || 0), 0), locale)} strong />
                </View>
              ) : null}
              <P muted style={{ fontSize: 13, marginTop: space(2) }}>
                {yearToDate ? t('sendTotals') : t('sendFigures')}{adjSaved > 0 ? ` ${t('adjSaved', { n: adjSaved })}` : ''} {t('fixLater')}
              </P>
              <LinkText title={t('goBack')} onPress={() => setConfirming(false)} />
            </Card>
          ) : null}

          {canSaveEarly && !confirming ? (
            <>
              <Button testID="save-early" title={savingAdj ? t('savingChanges') : t('saveNow')} variant="secondary" onPress={onSaveEarly} loading={savingAdj} disabled={!unsaved || pulling} />
              {savedEarly && !unsaved ? <P style={{ color: colors.green, fontWeight: '600', marginTop: space(2) }}>{t('savedForLater', { opens: fmtDate(opensOn, locale) })}</P> : null}
            </>
          ) : null}

          <Button testID="quarter-main"
            title={savingAdj ? t('savingChanges') : submitting ? t('submitting') : notEnded && !inEarlyWindow ? t('opensOn', { date: fmtDate(opensOn, locale) }) : unassigned.length ? t('assignFirst') : confirming ? t('confirm') : t('review')}
            onPress={onMain} loading={savingAdj || submitting} disabled={!canSubmit || pulling} />
        </>
      ) : null}
      <Disclaimer />
    </Screen>
  );
}

function SummaryRow({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: space(1) }}>
      <Text style={{ color: strong ? '#FDFCF8' : '#C9BFB2', fontWeight: strong ? '700' : '400', fontSize: strong ? 16 : 14 }}>{label}</Text>
      <Text style={{ color: '#FDFCF8', fontWeight: strong ? '700' : '600', fontSize: strong ? 17 : 14, fontVariant: ['tabular-nums'] }}>{value}</Text>
    </View>
  );
}
