import { useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import * as DocumentPicker from 'expo-document-picker';
import { File } from 'expo-file-system';
import { parseCsv, guessColumns, extractRows, type StatementRow } from '@shared/csv-statement';
import { api, type BusinessRecord } from '@/lib/api';
import { Banner, Button, Card, H2, P, Row, Screen } from '@/components/ui';
import { fmtDate, gbp } from '@/lib/format';
import { space } from '@/lib/theme';
import { useLocale, useT } from '@/i18n';

// Bank statement upload from a quarterly update, as on the website's quarter
// page: the same CSV parser (lib/csv-statement.ts), only lines inside the
// period, then the new lines are sorted with AI (website: aiSortIds). Lines
// the AI is not sure about stay unsorted and are not counted; the quarter
// screen says how many.
export default function ImportCsv() {
  const ta = useT('app');
  const tq = useT('quarter');
  const locale = useLocale();
  const { start, end, businessId } = useLocalSearchParams<{ start?: string; end?: string; businessId?: string }>();
  const [rows, setRows] = useState<StatementRow[] | null>(null);
  const [skipped, setSkipped] = useState(0);
  const [outside, setOutside] = useState(0);
  const [fileName, setFileName] = useState('');
  const [error, setError] = useState('');
  const [result, setResult] = useState<string[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [sorting, setSorting] = useState<{ done: number; total: number } | null>(null);

  async function pick() {
    setError(''); setResult(null);
    const res = await DocumentPicker.getDocumentAsync({ type: ['text/csv', 'text/comma-separated-values', 'text/plain', 'application/vnd.ms-excel', 'public.comma-separated-values-text'], copyToCacheDirectory: true });
    if (res.canceled || !res.assets?.[0]) return;
    const asset = res.assets[0];
    try {
      const all = parseCsv(new File(asset.uri).textSync());
      if (all.length < 2) { setError(ta('importNoRows')); return; }
      const map = guessColumns(all[0]);
      if (map.date < 0 || map.description < 0 || (map.amount < 0 && map.moneyIn < 0 && map.moneyOut < 0)) { setError(ta('importNoColumns')); return; }
      const { ok, skipped: sk } = extractRows(all.slice(1), map);
      const inside = start && end ? ok.filter(r => r.date >= start && r.date <= end) : ok;
      setRows(inside); setSkipped(sk); setOutside(ok.length - inside.length); setFileName(asset.name);
    } catch { setError(ta('importReadFailed')); }
  }

  async function upload() {
    if (!rows?.length) return;
    setBusy(true); setError('');
    try {
      let added = 0, duplicates = 0, filed = 0;
      for (let i = 0; i < rows.length; i += 2000) {
        const r = await api<{ added: number; duplicates: number; filed?: number }>('/records', { method: 'POST', body: { source: 'csv', businessId: businessId || undefined, records: rows.slice(i, i + 2000) } });
        added += r.added; duplicates += r.duplicates; filed += r.filed ?? 0;
      }
      const lines = [ta('importAdded', { added })];
      if (duplicates) lines.push(ta('importDuplicates', { n: duplicates }));
      if (filed) lines.push(ta('importFiled', { n: filed }));
      if (outside) lines.push(ta('importOutside', { n: outside }));
      // Sort the period's unsorted lines with AI, 100 at a time.
      if (start && end && added) {
        const { records } = await api<{ records: BusinessRecord[] }>('/records', { query: { start, end } });
        const ids = records.filter(r => r.category === 'unreviewed').map(r => r.id);
        let sorted = 0;
        for (let i = 0; i < ids.length; i += 100) {
          setSorting({ done: i, total: ids.length });
          try { sorted += (await api<{ sorted?: number }>('/records/ai-classify', { method: 'POST', body: { ids: ids.slice(i, i + 100) } })).sorted ?? 0; }
          catch { /* sorting is a convenience; unsorted lines are counted on the quarter screen */ }
        }
        setSorting(null);
        if (ids.length) lines.push(tq('aiSorted', { sorted, total: ids.length }));
      }
      setResult(lines);
      setRows(null);
    } catch (e) { setError(e instanceof Error ? e.message : ta('importFailed')); }
    finally { setBusy(false); setSorting(null); }
  }

  const income = rows?.filter(r => r.amount > 0).reduce((a, r) => a + r.amount, 0) ?? 0;
  const out = rows?.filter(r => r.amount < 0).reduce((a, r) => a + r.amount, 0) ?? 0;

  return (
    <Screen>
      <P muted style={{ marginBottom: space(4) }}>{ta('importIntro')}</P>
      {error ? <Banner tone="error">{error}</Banner> : null}
      {sorting ? <Banner>{tq('aiSorting', { done: sorting.done, total: sorting.total })}</Banner> : null}
      {result ? <Banner tone="success">{result.join(' ')}</Banner> : null}
      {rows ? (
        <Card>
          <H2>{fileName}</H2>
          <Row label={ta('linesFound')} value={String(rows.length)} />
          {skipped ? <Row label={ta('linesSkipped')} value={String(skipped)} /> : null}
          {outside ? <P muted style={{ fontSize: 13 }}>{ta('importOutside', { n: outside })}</P> : null}
          <Row label={ta('moneyIn')} value={gbp(income, locale)} />
          <Row label={ta('moneyOut')} value={gbp(out, locale)} />
          {rows[0] ? <P muted style={{ fontSize: 13, marginTop: space(2) }}>{fmtDate(rows[0].date, locale, { month: 'short' })} · {rows[0].description} · {gbp(rows[0].amount, locale)}</P> : null}
          <Button title={ta('importN', { n: rows.length })} onPress={upload} loading={busy} disabled={!rows.length} />
        </Card>
      ) : null}
      {!result ? <Button title={rows ? ta('chooseOther') : ta('chooseCsv')} variant={rows ? 'secondary' : 'primary'} onPress={pick} /> : null}
      {result ? <Button title={ta('done')} onPress={() => router.back()} /> : null}
    </Screen>
  );
}
