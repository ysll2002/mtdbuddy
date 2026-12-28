import { useCallback, useEffect, useRef, useState } from 'react';
import { Text, View } from 'react-native';
import { router, Stack, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { businessLabel, needsBusiness, type SelfEmployment } from '@shared/businesses';
import { api, ApiError, type BusinessRecord, type Filing, type Me, type QuarterTotals } from '@/lib/api';
import { Banner, Button, Card, Disclaimer, H1, H2, LinkText, Loading, MoneyField, Note, P, Row, Screen } from '@/components/ui';
import { EXPENSE_KEYS, fmtDate, gbp, num, periodHasEnded, round2, sameMoney, submissionOpensOn, taxYearForEnd } from '@/lib/format';
import { submitErrorText } from '@/lib/submit-error';
import { colors, space } from '@/lib/theme';
import { useLocale, useT } from '@/i18n';

// Self-employment quarterly update. Same flow as the website
// (app/dashboard/individual/quarter/page.tsx), against the same handlers:
//  - the figures are filled in from the customer's records for the period;
//  - any figure they change is saved to their records as an adjustment
//    record dated at the period end, then the figures are pulled again, so
//    what HMRC receives is what the records add up to (HMRC In-Year #6; the
//    server checks this again with figuresMatchRecords);
//  - a review step shows the figures and the year-to-date totals first;
//  - a period can be sent from the day after it ends.

type Figures = { turnover: number; expenses: Record<string, number> };

export default function Quarter() {
  const t = useT('quarter');
  const tE = useT('history.exp');
  const tH = useT('quarter.hint');
  const ta = useT('app');
  const locale = useLocale();
  const p = useLocalSearchParams<{ start: string; end: string; first?: string; businessId?: string }>();
  const start = String(p.start ?? ''), end = String(p.end ?? '');
  const first = p.first === '1';
  const notEnded = !!end && !periodHasEnded(end);
  const opensOn = end ? submissionOpensOn(end) : '';

  // Several self-employments: HMRC takes a separate update for each (website:
  // components/BusinessPicker.tsx). With one business nothing is asked. If the
  // list cannot be loaded, the server still refuses to mix businesses.
  const [businesses, setBusinesses] = useState<SelfEmployment[] | null>(null);
  const [picked, setPicked] = useState(String(p.businessId ?? ''));
  const several = (businesses?.length ?? 0) > 1;
  const business = several ? businesses!.find(b => b.businessId === picked) : undefined;
  const mustChoose = several && !business;
  const businessId = several ? business?.businessId : businesses?.length === 0 ? picked || undefined : undefined;
  const ready = businesses !== null && !mustChoose;
  const [toAssign, setToAssign] = useState<BusinessRecord[]>([]);
  const [assigning, setAssigning] = useState(false);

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

  const pull = useCallback(async (): Promise<Figures | null> => {
    if (!start || !end) { setError(t('missingDates')); return null; }
    setPulling(true); setError(''); setConfirming(false);
    try {
      const data = await api<QuarterTotals>('/quarter-totals', { query: { start, end, ...(businessId ? { businessId } : {}) } });
      const fig: Figures = { turnover: Number(data.turnover) || 0, expenses: {} };
      const next: Record<string, string> = {};
      for (const k of EXPENSE_KEYS) { fig.expenses[k] = Number(data.expenses[k] ?? 0) || 0; next[k] = fig.expenses[k] ? String(fig.expenses[k]) : ''; }
      setNoRecords(false); setTurnover(fig.turnover ? String(fig.turnover) : ''); setExpenses(next); setBaseline(fig);
      setYearToDate(data.yearToDate ?? null); setUnreviewed(Number(data.unreviewed) || 0);
      return fig;
    } catch (e) {
      if (e instanceof ApiError && e.status === 404 && e.code === 'no_records') {
        // No records yet: the figures can still be typed in. Each one is
        // saved to the records as an adjustment before anything is sent.
        const zero: Figures = { turnover: 0, expenses: Object.fromEntries(EXPENSE_KEYS.map(k => [k, 0])) };
        setNoRecords(true); setBaseline(zero); setTurnover(''); setExpenses({}); setYearToDate(null); setUnreviewed(0);
        return zero;
      }
      setError(e instanceof ApiError && e.code !== 'network' ? t('pullFailed') : (e as Error).message);
      return null;
    } finally { setPulling(false); }
  }, [start, end, businessId, t]);

  // Income and expenses that belong to no business yet.
  const loadUnassigned = useCallback(async () => {
    if (!businesses?.length || !start || !end) { setToAssign([]); return; }
    const y = Number(end.slice(0, 4)) - (end.slice(5) < '04-06' ? 1 : 0);
    const from = start < `${y}-04-06` ? start : `${y}-04-06`;
    try {
      const { records } = await api<{ records: BusinessRecord[] }>('/records', { query: { start: from, end } });
      const known = businesses.map(b => b.businessId);
      setToAssign(records.filter(r => needsBusiness(r, known)));
    } catch { /* the server checks again before anything is sent */ }
  }, [businesses, start, end]);

  async function assign(ids: string[], to: string) {
    setAssigning(true); setError('');
    let failed = '';
    try {
      for (let i = 0; i < ids.length; i += 200) await api('/records', { method: 'PATCH', body: { ids: ids.slice(i, i + 200), businessId: to } });
    } catch (e) { failed = e instanceof ApiError && e.status === 409 ? t('assignLocked') : t('assignFailed'); }
    await loadUnassigned(); await pull();
    if (failed) setError(failed);
    setAssigning(false);
  }

  useEffect(() => {
    api<{ businesses: SelfEmployment[] }>('/hmrc/businesses').then(d => setBusinesses(d.businesses)).catch(() => setBusinesses([]));
  }, []);

  useEffect(() => {
    if (!ready) return;
    void pull(); void loadUnassigned();
    api<Me>('/me').then(setMe).catch(() => {});
    api<{ filings: Filing[] }>('/history').then(h => setFiling(h.filings.find(f =>
      f.filing_type === 'quarterly' && (f.income_source ?? 'self-employment') === 'self-employment' && (!businessId || !f.business_id || f.business_id === businessId) && f.period_start === start && f.period_end === end) ?? null)).catch(() => {});
  }, [pull, loadUnassigned, ready, businessId, start, end]);

  // Back from a bank statement upload: add the records up again.
  useFocusEffect(useCallback(() => {
    if (pullOnFocus.current) { pullOnFocus.current = false; setNotice(ta('done')); void pull(); void loadUnassigned(); }
  }, [pull, loadUnassigned, ta]));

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

  async function saveAdjustments(): Promise<boolean> {
    const adj = pendingAdjustments();
    if (!adj.length) return true;
    setSavingAdj(true); setError('');
    try {
      await api('/records', { method: 'POST', body: { source: 'manual', businessId, records: adj.map(a => ({ date: end, description: a.description, amount: a.amount, category: a.category, expenseBucket: a.expenseBucket })) } });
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
  const canSubmit = !!baseline && toAssign.length === 0 && !notEnded && !!me?.hmrcFromApp && !!me?.hmrc.connected;

  async function onMain() {
    if (notEnded) { setError(t('periodNotEnded', { end: fmtDate(end, locale), opens: fmtDate(opensOn, locale) })); return; }
    if (!confirming) {
      if (await saveAdjustments()) setConfirming(true);
      return;
    }
    setSubmitting(true); setError('');
    try {
      await api('/hmrc/submit-quarter', {
        method: 'POST',
        body: { businessId, taxYear: taxYearForEnd(end), periodStartDate: start, periodEndDate: end, turnover: round2(income), expenses: Object.fromEntries(EXPENSE_KEYS.map(k => [k, round2(num(expenses[k]))])) },
      });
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
          <P muted>{fmtDate(start, locale)} – {fmtDate(end, locale)}</P>
          {business ? <P>{businessLabel(business, businesses!)}</P> : null}
          <P style={{ marginTop: space(2), textAlign: 'center' }}>{t('doneBody')}</P>
        </View>
        <Button title={t('viewHistory')} variant="secondary" onPress={() => router.dismissTo('/(tabs)/filings')} />
        <Button title={ta('done')} onPress={() => router.dismissTo('/(tabs)')} />
      </Screen>
    );
  }

  const changedNote = (from: number | undefined, to: number) =>
    from == null || noRecords || sameMoney(from, to) ? null
      : t('changed', { from: gbp(from, locale), diff: `${to > from ? '+' : '−'}${gbp(Math.abs(round2(to - from)), locale)}` });

  return (
    <Screen>
      <Stack.Screen options={{ title: t('badge', { year: end ? taxYearForEnd(end) : '' }) }} />
      <H1>{start ? fmtDate(start, locale) : t('title')}</H1>
      {end ? <P muted style={{ marginBottom: space(4) }}>{t('to', { date: fmtDate(end, locale) })}</P> : null}

      {filing?.submitted_at ? <Banner tone="success">{ta('sentOn', { date: fmtDate(filing.submitted_at, locale) })}</Banner> : null}
      {notEnded ? (
        <Note tone="warn" title={t('notEndedOpens', { opens: fmtDate(opensOn, locale) })}>
          <Text style={{ color: '#92400E', fontSize: 14, lineHeight: 21 }}>{t('notEndedBody', { start: fmtDate(start, locale), end: fmtDate(end, locale), opens: fmtDate(opensOn, locale) })}</Text>
          {first ? <Text style={{ color: '#92400E', fontSize: 14, lineHeight: 21, marginTop: space(2) }}>{t('includesEarlier', { start: fmtDate(start, locale) })}</Text> : null}
        </Note>
      ) : null}
      {me && !me.hmrcFromApp ? <Banner>{ta('notInAppYet')}</Banner> : null}
      {error ? <Banner tone="error">{error}</Banner> : null}

      {mustChoose ? (
        <Card>
          <H2>{t('chooseBusinessTitle')}</H2>
          <P muted style={{ marginBottom: space(2) }}>{t('chooseBusinessBody', { n: businesses!.length })}</P>
          {businesses!.map(b => <Button key={b.businessId} variant="secondary" title={businessLabel(b, businesses!)} onPress={() => setPicked(b.businessId)} />)}
        </Card>
      ) : null}
      {business ? (
        <Card>
          <Text style={{ fontWeight: '700', color: colors.ink, fontSize: 15 }}>{t('business')}: {business.tradingName ?? t('unnamedBusiness')}</Text>
          <P muted style={{ fontSize: 13 }}>{t('businessId', { id: business.businessId })}</P>
          <LinkText title={t('switchBusiness')} onPress={() => { setPicked(''); setBaseline(null); setConfirming(false); }} />
        </Card>
      ) : null}
      {!mustChoose && toAssign.length ? (
        <Card style={{ backgroundColor: '#FEF3C7', borderColor: '#FDE68A' }}>
          <H2>{t('assignTitle', { n: toAssign.length })}</H2>
          <P muted style={{ marginBottom: space(2) }}>{t('assignBody')}</P>
          {toAssign.length > 1 ? businesses!.map(b => (
            <Button key={b.businessId} variant="secondary" disabled={assigning} title={t('assignAll', { business: businessLabel(b, businesses!) })} onPress={() => assign(toAssign.map(r => r.id), b.businessId)} />
          )) : null}
          {toAssign.slice(0, 30).map(r => (
            <View key={r.id} style={{ marginTop: space(3), paddingTop: space(2), borderTopWidth: 1, borderTopColor: '#FDE68A' }}>
              <Text style={{ color: colors.ink, fontSize: 14, fontWeight: '600' }}>{r.description}</Text>
              <P muted style={{ fontSize: 13 }}>{fmtDate(r.txn_date, locale, { month: 'short' })} · {gbp(r.amount, locale)}</P>
              {businesses!.map(b => <Button key={b.businessId} variant="secondary" disabled={assigning} title={businessLabel(b, businesses!)} onPress={() => assign([r.id], b.businessId)} />)}
            </View>
          ))}
        </Card>
      ) : null}

      {!mustChoose ? <Card style={{ backgroundColor: '#F5EDDC', borderColor: '#E5CFA8' }}>
        <Text style={{ fontWeight: '700', color: colors.ink, marginBottom: space(2), fontSize: 15 }}>
          {noRecords || !baseline ? t('twoWays') : notEnded ? t('soFar', { opens: fmtDate(opensOn, locale) }) : t('filledIn')}
        </Text>
        {noRecords ? <P muted>{ta('typeIn')}</P> : null}
        <Button title={t('upload')} variant="secondary" onPress={() => { pullOnFocus.current = true; router.push({ pathname: '/import', params: { start, end, ...(businessId ? { businessId } : {}) } }); }} />
        {notice ? <P style={{ color: colors.green, marginTop: space(2), fontSize: 13 }}>{notice}</P> : null}
        {baseline && unreviewed > 0 ? <P style={{ color: '#8A3A12', marginTop: space(2), fontSize: 13 }}>{t('unreviewed', { n: unreviewed })} {t('changeIfCounted')}</P> : null}
      </Card> : null}

      {!mustChoose && !baseline && pulling ? <Loading /> : null}
      {!mustChoose && baseline ? (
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

          {confirming && canSubmit ? (
            <Card style={{ borderColor: colors.ink, borderWidth: 1.5 }}>
              <H2>{t('checkTitle')}</H2>
              {business ? <Row label={t('business')} value={businessLabel(business, businesses!)} strong /> : null}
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

          <Button testID="quarter-main"
            title={savingAdj ? t('savingChanges') : submitting ? t('submitting') : notEnded ? t('opensOn', { date: fmtDate(opensOn, locale) }) : confirming ? t('confirm') : t('review')}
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
