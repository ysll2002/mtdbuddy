'use client';
import { useRef, useState } from 'react';
import { Check, X } from 'lucide-react';
import { trackClient } from '@/components/PageViewTracker';
import { extractRows, guessColumns, parseCsv } from '@/lib/csv-statement';
import { nextQuarterDeadline } from '@/lib/mtd-dates';

// Reads the file in the browser. Nothing is uploaded, and the event carries no
// figures and no file name (E-261229-01).

type Line = { ok: boolean; text: string };
type Report = { lines: Line[]; ready: boolean; totals: null | { moneyIn: number; moneyOut: number; rows: number; period: string; due: string } };

const gbp = (n: number) => n.toLocaleString('en-GB', { style: 'currency', currency: 'GBP' });
const plural = (n: number, word: string) => `${n.toLocaleString('en-GB')} ${word}${n === 1 ? '' : 's'}`;

export function checkCsv(text: string, now = new Date()): Report {
  const [header, ...body] = parseCsv(text);
  if (!header || body.length === 0) {
    return { lines: [{ ok: false, text: 'We found no rows under the headings.' }], ready: false, totals: null };
  }
  const map = guessColumns(header);
  const category = header.findIndex(h => h.toLowerCase().includes('category'));
  const hasAmount = map.amount >= 0 || map.moneyIn >= 0 || map.moneyOut >= 0;
  const lines: Line[] = [
    { ok: map.date >= 0, text: map.date >= 0 ? `Dates are in “${header[map.date]}”.` : 'No date column. Add one with the heading “Date”.' },
    { ok: hasAmount, text: hasAmount ? 'Amounts found.' : 'No amount column. Add “Money in” and “Money out”, or one column called “Amount”.' },
  ];
  if (category < 0) {
    lines.push({ ok: false, text: 'No category column. HMRC needs a category for each record, such as sales or travel.' });
  } else {
    const blank = body.filter(r => !(r[category] ?? '').trim()).length;
    lines.push(blank === 0
      ? { ok: true, text: 'Every row has a category.' }
      : { ok: false, text: `${plural(blank, 'row')} without a category.` });
  }
  if (map.date < 0 || !hasAmount) return { lines, ready: false, totals: null };

  // A description is useful but HMRC does not ask for one, so a blank one must
  // not make extractRows() drop the row.
  const DESC = header.length;
  const { ok, skipped } = extractRows(body.map(r => [...Array.from({ length: DESC }, (_, i) => r[i] ?? ''), '-']), { ...map, description: DESC });
  lines.push(skipped === 0
    ? { ok: true, text: `All ${plural(ok.length, 'row')} can be read.` }
    : { ok: false, text: `${plural(skipped, 'row')} could not be read. Check for a missing date or amount. Dates should look like 31/12/2026.` });

  const q = nextQuarterDeadline(now);
  let totals: Report['totals'] = null;
  if (q) {
    const from = `${q.taxYearStart}-04-06`;
    const to = q.periodEnd.toISOString().slice(0, 10);
    const inPeriod = ok.filter(r => r.date >= from && r.date <= to);
    const long = (d: string) => new Date(`${d}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
    totals = {
      moneyIn: inPeriod.reduce((s, r) => s + Math.max(0, r.amount), 0),
      moneyOut: inPeriod.reduce((s, r) => s + Math.max(0, -r.amount), 0),
      rows: inPeriod.length,
      period: `${long(from)} to ${long(to)}`,
      due: q.deadlineLabel,
    };
  }
  return { lines, ready: lines.every(l => l.ok), totals };
}

export default function CsvChecker() {
  const [report, setReport] = useState<Report | null>(null);
  const [error, setError] = useState('');
  const started = useRef(false);

  const onFile = async (file: File | undefined) => {
    setError(''); setReport(null);
    if (!file) return;
    if (!started.current) { started.current = true; trackClient('tool_started', { tool: 'csv_check', exp: 'E-261229-01' }); }
    if (!/\.csv$/i.test(file.name)) {
      setError('That is not a CSV file. In Excel or Google Sheets, save or download your sheet as CSV, then choose that file.');
      return;
    }
    if (file.size > 5_000_000) { setError('That file is over 5 MB. Try one tax year at a time.'); return; }
    try {
      const r = checkCsv(await file.text());
      setReport(r);
      trackClient('tool_completed', { tool: 'csv_check', ready: r.ready, exp: 'E-261229-01' });
    } catch {
      setError('We could not read that file. Save it as CSV again and retry.');
    }
  };

  return (
    <div className="mt-8 p-5 sm:p-7 rounded-2xl" style={{ backgroundColor: '#FFFFFF', border: '1px solid #DDD5C8' }}>
      <label htmlFor="csv-file" className="block font-semibold mb-1" style={{ color: '#1C1208' }}>Choose your CSV file</label>
      <p className="text-sm mb-3" style={{ color: '#4A4035' }}>It stays on your device. We never see it.</p>
      <input id="csv-file" type="file" accept=".csv,text/csv" onChange={e => onFile(e.target.files?.[0])} className="block w-full text-sm" style={{ minHeight: '44px', color: '#1C1208' }} />
      <div aria-live="polite">
        {error && <p className="mt-4 text-sm" style={{ color: '#9B2C2C' }}>{error}</p>}
        {report && (
          <div className="mt-5">
            <p className="font-semibold mb-3" style={{ color: '#1C1208' }}>{report.ready ? 'Your spreadsheet has what HMRC asks for.' : 'A few things to fix first'}</p>
            <ul className="space-y-2" style={{ listStyle: 'none', padding: 0 }}>
              {report.lines.map(l => (
                <li key={l.text} className="flex gap-2 text-sm" style={{ color: '#4A4035' }}>
                  {l.ok ? <Check size={18} color="#4B6A4E" className="flex-shrink-0" aria-hidden /> : <X size={18} color="#9B2C2C" className="flex-shrink-0" aria-hidden />}
                  <span><span className="sr-only">{l.ok ? 'OK: ' : 'To fix: '}</span>{l.text}</span>
                </li>
              ))}
            </ul>
            {report.totals && (
              <div className="mt-5 pt-5 text-sm" style={{ borderTop: '1px solid #E8E2DA', color: '#4A4035', lineHeight: 1.7 }}>
                <p>Totals for {report.totals.period}, from {plural(report.totals.rows, 'row')}:</p>
                <p className="mt-1"><strong style={{ color: '#1C1208' }}>{gbp(report.totals.moneyIn)}</strong> in, <strong style={{ color: '#1C1208' }}>{gbp(report.totals.moneyOut)}</strong> out</p>
                <p className="mt-1">This update is due by {report.totals.due}. If the file includes personal spending or transfers, take those out first.</p>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
