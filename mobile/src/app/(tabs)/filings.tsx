import { useCallback, useState } from 'react';
import { RefreshControl, Text } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { api, type Filing } from '@/lib/api';
import { Banner, Card, Loading, P, Row, Screen } from '@/components/ui';
import { fmtDate, gbp } from '@/lib/format';
import { colors } from '@/lib/theme';
import { intlLocale, useLocale, useT } from '@/i18n';

export default function Filings() {
  const ta = useT('app');
  const th = useT('history');
  const tq = useT('quarter');
  const locale = useLocale();
  const [filings, setFilings] = useState<Filing[] | null>(null);
  const [error, setError] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const load = useCallback(async () => {
    try { setFilings((await api<{ filings: Filing[] }>('/history')).filings); setError(''); }
    catch (e) { setError(e instanceof Error ? e.message : ta('errGeneric')); }
  }, [ta]);
  useFocusEffect(useCallback(() => { void load(); }, [load]));

  const title = (f: Filing) =>
    f.filing_type === 'quarterly' ? (f.income_source === 'uk-property' ? ta('propertyUpdate') : th('quarterly'))
      : f.filing_type === 'final' || f.filing_type === 'final_declaration' ? th('final') : f.filing_type === 'adjustment' || f.filing_type === 'amendment' ? th('adjustment') : f.filing_type;

  return (
    <Screen refreshControl={<RefreshControl refreshing={refreshing} onRefresh={async () => { setRefreshing(true); await load(); setRefreshing(false); }} />}>
      {error ? <Banner tone="error">{error}</Banner> : null}
      {filings === null && !error ? <Loading /> : null}
      {filings?.length === 0 ? <P muted>{ta('filingsEmpty')}</P> : null}
      {filings?.map((f, i) => {
        const receipt = f.hmrc_response?.result?.submissionId ?? (f.hmrc_response?.result as { id?: string } | undefined)?.id;
        return (
          <Card key={f.id ?? i}>
            <Text style={{ fontSize: 16, fontWeight: '700', color: colors.ink, marginBottom: 4 }}>{title(f)} · {f.tax_year}</Text>
            {f.business_name ? <P style={{ fontWeight: '600' }}>{tq('forBusiness', { name: f.business_name })}</P> : null}
            {f.period_start && f.period_end ? <P muted>{fmtDate(f.period_start, locale, { month: 'short' })} – {fmtDate(f.period_end, locale, { month: 'short' })}</P> : null}
            {f.turnover != null ? <Row label={ta('income')} value={gbp(Number(f.turnover), locale)} /> : null}
            {f.total_expenses != null ? <Row label={ta('expenses')} value={gbp(Number(f.total_expenses), locale)} /> : null}
            {f.submitted_at ? <Row label={ta('sent')} value={new Date(f.submitted_at).toLocaleString(intlLocale(locale), { dateStyle: 'medium', timeStyle: 'short' })} /> : null}
            {receipt ? <Row label={ta('hmrcRef')} value={String(receipt)} /> : null}
          </Card>
        );
      })}
    </Screen>
  );
}
