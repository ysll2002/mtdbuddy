import { useCallback, useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { api, ApiError, type Me, type PropertyTotals } from '@/lib/api';
import { Banner, Button, Card, Disclaimer, H1, H2, LinkText, Loading, MoneyField, Note, P, Row, Screen } from '@/components/ui';
import { fmtDate, gbp, num, periodHasEnded, PROPERTY_IN, PROPERTY_OUT, round2, sameMoney, submissionOpensOn } from '@/lib/format';
import { submitErrorText } from '@/lib/submit-error';
import { colors, space } from '@/lib/theme';
import { ShareAfterFiling } from '@/components/ShareAfterFiling';
import { useLocale, useT } from '@/i18n';

// UK property quarterly update: the website's page
// (app/dashboard/individual/property-quarter/page.tsx) against the same
// handlers. Figures come from the UK property records; a change is saved as
// an adjustment record dated at period end; the year-to-date totals are shown
// for checking; the server builds what HMRC receives from the records. In
// production the server only allows this once HMRC has approved Property
// Business for MTD Buddy.

type Bag = Record<string, number>;
type Totals = { income: Bag; expenses: Bag };
const sum = (b: Bag) => round2(Object.values(b).reduce((s, v) => s + (v || 0), 0));

// A link can change the period or business while this screen is already open.
// Start again then, so nothing from the last update (its figures, or "sent")
// is carried into this one.
export default function PropertyQuarterScreen() {
  const p = useLocalSearchParams();
  return <PropertyQuarter key={[p.start, p.end, p.business, p.resend].join()} />;
}

function PropertyQuarter() {
  const t = useT('quarter');
  const tp = useT('propertyQuarter');
  const tI = useT('recordLabels.propIn');
  const tO = useT('recordLabels.propOut');
  const ta = useT('app');
  const locale = useLocale();
  const p = useLocalSearchParams<{ start: string; end: string; first?: string }>();
  const start = String(p.start ?? ''), end = String(p.end ?? '');
  const first = p.first === '1';
  const notEnded = !!end && !periodHasEnded(end);
  const opensOn = end ? submissionOpensOn(end) : '';

  const [me, setMe] = useState<Me | null>(null);
  const [vals, setVals] = useState<Record<string, string>>({});
  const [baseline, setBaseline] = useState<Totals | null>(null);
  const [ytd, setYtd] = useState<PropertyTotals['yearToDate'] | null>(null);
  const [taxYear, setTaxYear] = useState('');
  const [unreviewed, setUnrev] = useState(0);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [adjSaved, setAdjSaved] = useState(0);
  const [confirming, setConfirming] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [unavailable, setUnavailable] = useState(false);
  const [error, setError] = useState('');

  const pull = useCallback(async (): Promise<Totals | null> => {
    if (!start || !end) { setError(t('missingDates')); return null; }
    setLoading(true); setError(''); setConfirming(false);
    try {
      const data = await api<PropertyTotals>('/property-quarter-totals', { query: { start, end } });
      const fig: Totals = { income: {}, expenses: {} };
      const next: Record<string, string> = {};
      for (const k of PROPERTY_IN)  { fig.income[k]   = Number(data.period.income[k] ?? 0);   next[`in.${k}`]  = fig.income[k]   ? String(fig.income[k])   : ''; }
      for (const k of PROPERTY_OUT) { fig.expenses[k] = Number(data.period.expenses[k] ?? 0); next[`out.${k}`] = fig.expenses[k] ? String(fig.expenses[k]) : ''; }
      setVals(next); setBaseline(fig); setYtd(data.yearToDate); setTaxYear(data.taxYear); setUnrev(Number(data.period.unreviewed) || 0);
      return fig;
    } catch (e) {
      if (e instanceof ApiError && e.status === 404 && e.code === 'not_available') { setUnavailable(true); return null; }
      setError(e instanceof ApiError && e.code === 'network' ? e.message : t('pullFailed'));
      return null;
    } finally { setLoading(false); }
  }, [start, end, t]);

  useEffect(() => { void pull(); api<Me>('/me').then(setMe).catch(() => {}); }, [pull]);

  const current = (): Totals => ({
    income:   Object.fromEntries(PROPERTY_IN.map(k  => [k, round2(num(vals[`in.${k}`]))])),
    expenses: Object.fromEntries(PROPERTY_OUT.map(k => [k, round2(num(vals[`out.${k}`]))])),
  });

  function adjustments() {
    if (!baseline) return [];
    const now = current();
    const out: { description: string; amount: number; category: 'business_income' | 'business_expense'; propertyBucket: string }[] = [];
    for (const k of PROPERTY_IN) {
      const d = round2(now.income[k] - (baseline.income[k] ?? 0));
      if (!sameMoney(d, 0)) out.push({ category: 'business_income', propertyBucket: k, amount: d, description: `Adjustment to ${k}, UK property update ${start} to ${end}` });
    }
    for (const k of PROPERTY_OUT) {
      const d = round2(now.expenses[k] - (baseline.expenses[k] ?? 0));
      if (!sameMoney(d, 0)) out.push({ category: 'business_expense', propertyBucket: k, amount: -d, description: `Adjustment to ${k}, UK property update ${start} to ${end}` });
    }
    return out;
  }

  async function saveAdjustments(): Promise<boolean> {
    const adj = adjustments();
    if (!adj.length) return true;
    setSaving(true); setError('');
    try {
      const wanted = current();
      await api('/records', { method: 'POST', body: { source: 'manual', incomeSource: 'uk-property', records: adj.map(a => ({ date: end, description: a.description, amount: a.amount, category: a.category, incomeSource: 'uk-property', propertyBucket: a.propertyBucket })) } });
      const fig = await pull();
      if (!fig || PROPERTY_IN.some(k => !sameMoney(fig.income[k] ?? 0, wanted.income[k])) || PROPERTY_OUT.some(k => !sameMoney(fig.expenses[k] ?? 0, wanted.expenses[k]))) { setError(t('mismatch')); return false; }
      setAdjSaved(n => n + adj.length);
      return true;
    } catch (e) {
      setError(e instanceof ApiError && e.code === 'period_filed' ? e.message : t('saveFailed'));
      return false;
    } finally { setSaving(false); }
  }

  async function onMain() {
    if (notEnded) { setError(t('periodNotEnded', { end: fmtDate(end, locale), opens: fmtDate(opensOn, locale) })); return; }
    if (!confirming) {
      const now = current();
      if (sum(now.income) === 0 && sum(now.expenses) === 0 && !(ytd && (sum(ytd.income) || sum(ytd.expenses)))) { setError(tp('needFigures')); return; }
      if (await saveAdjustments()) setConfirming(true);
      return;
    }
    setSubmitting(true); setError('');
    try {
      const now = current();
      await api('/hmrc/submit-property-quarter', { method: 'POST', body: { periodStartDate: start, periodEndDate: end, income: now.income, expenses: now.expenses } });
      setSubmitted(true);
    } catch (e) { setError(submitErrorText(e, t, locale)); setConfirming(false); }
    finally { setSubmitting(false); }
  }

  if (submitted) {
    return (
      <Screen>
        <Stack.Screen options={{ title: t('doneTitle'), headerBackVisible: false }} />
        <View style={{ alignItems: 'center', paddingVertical: space(10) }}>
          <Text style={{ fontSize: 48, color: colors.accent, marginBottom: space(4) }}>✓</Text>
          <H1>{t('doneTitle')}</H1>
          <P muted>{fmtDate(start, locale)} – {fmtDate(end, locale)}</P>
          <P style={{ marginTop: space(2), textAlign: 'center' }}>{tp('doneBody')}</P>
        </View>
        <ShareAfterFiling where="property" />
        <Button title={ta('done')} onPress={() => router.dismissTo('/(tabs)')} />
      </Screen>
    );
  }

  if (unavailable) return <Screen><Banner>{ta('notAvailable')}</Banner></Screen>;

  const field = (group: 'in' | 'out', k: string, label: string) => {
    const was = baseline ? (group === 'in' ? baseline.income[k] : baseline.expenses[k]) ?? 0 : 0;
    const v = round2(num(vals[`${group}.${k}`]));
    return (
      <MoneyField key={`${group}.${k}`} testID={`${group}-${k}`} label={label} value={vals[`${group}.${k}`] ?? ''}
        editable={!submitting}
        onChangeText={x => { setVals(s => ({ ...s, [`${group}.${k}`]: x })); setConfirming(false); }}
        changed={!!baseline && !sameMoney(v, was)}
        note={baseline && !sameMoney(v, was) ? t('changed', { from: gbp(was, locale), diff: gbp(round2(v - was), locale) }) : null} />
    );
  };
  const canSubmit = !!baseline && !notEnded && !!me?.hmrcFromApp && !!me?.hmrc.connected;

  return (
    <Screen>
      <Stack.Screen options={{ title: tp('badge', { year: taxYear || '…' }) }} />
      <H1>{start ? fmtDate(start, locale) : ''}</H1>
      {end ? <P muted style={{ marginBottom: space(4) }}>{t('to', { date: fmtDate(end, locale) })}</P> : null}
      {notEnded ? (
        <Note tone="warn" title={t('notEndedOpens', { opens: fmtDate(opensOn, locale) })}>
          <Text style={{ color: '#92400E', fontSize: 14, lineHeight: 21 }}>{t('notEndedBody', { start: fmtDate(start, locale), end: fmtDate(end, locale), opens: fmtDate(opensOn, locale) })}</Text>
          {first ? <Text style={{ color: '#92400E', fontSize: 14, lineHeight: 21, marginTop: space(2) }}>{t('includesEarlier', { start: fmtDate(start, locale) })}</Text> : null}
        </Note>
      ) : null}
      {me && !me.hmrcFromApp ? <Banner>{ta('notInAppYet')}</Banner> : null}
      <P style={{ marginBottom: space(3) }}>{notEnded ? t('soFar', { opens: fmtDate(opensOn, locale) }) : tp('intro')}</P>
      {unreviewed > 0 ? <P style={{ color: '#7A4A1E', marginBottom: space(3) }}>{t('unreviewed', { n: unreviewed })}</P> : null}
      {!baseline && loading ? <Loading /> : null}
      {baseline ? (
        <>
          <Card><H2>{t('income')}</H2>{PROPERTY_IN.map(k => field('in', k, tI(k)))}</Card>
          <Card><H2>{t('expenses')}</H2>{PROPERTY_OUT.map(k => field('out', k, tO(k)))}</Card>
          {confirming && ytd ? (
            <Card style={{ backgroundColor: '#F3EEE6' }}>
              <H2>{t('checkTitle')}</H2>
              <P muted style={{ fontSize: 13, marginBottom: space(2) }}>{tp('ytdIntro', { from: fmtDate(ytd.fromDate, locale), to: fmtDate(ytd.toDate, locale) })}</P>
              {PROPERTY_IN.filter(k => ytd.income[k]).map(k => <Row key={`i${k}`} label={tI(k)} value={gbp(ytd.income[k], locale)} />)}
              <Row label={tp('totalIncome')} value={gbp(sum(ytd.income), locale)} strong />
              {PROPERTY_OUT.filter(k => ytd.expenses[k]).map(k => <Row key={`o${k}`} label={tO(k)} value={gbp(ytd.expenses[k], locale)} />)}
              <Row label={t('totalExpenses')} value={gbp(sum(ytd.expenses), locale)} strong />
              <P muted style={{ fontSize: 13, marginTop: space(2) }}>{tp('sendTotals')}</P>
              {adjSaved > 0 ? <P muted style={{ fontSize: 12, marginTop: space(1) }}>{t('adjSaved', { n: adjSaved })}</P> : null}
              <P muted style={{ fontSize: 12, marginTop: space(1) }}>{t('fixLater')}</P>
              <LinkText title={t('goBack')} onPress={() => setConfirming(false)} />
            </Card>
          ) : null}
          {error ? <Banner tone="error">{error}</Banner> : null}
          <Button testID="property-main"
            title={saving ? t('savingChanges') : submitting ? t('submitting') : confirming ? t('confirm') : notEnded ? t('notEndedOpens', { opens: fmtDate(opensOn, locale) }) : t('review')}
            onPress={onMain} loading={saving || submitting} disabled={!canSubmit || loading} />
        </>
      ) : error ? <Banner tone="error">{error}</Banner> : null}
      <Disclaimer />
    </Screen>
  );
}
