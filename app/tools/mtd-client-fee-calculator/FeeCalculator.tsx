'use client';
import { useRef, useState } from 'react';
import { trackClient } from '@/components/PageViewTracker';

// Plain arithmetic on the reader's own numbers. We do not suggest a "market
// rate": we have no source for one.
const FIELDS = [
  { key: 'update', label: 'Minutes per quarterly update', start: 30 },
  { key: 'yearEnd', label: 'Minutes for the year-end return', start: 120 },
  { key: 'admin', label: 'Minutes a year on emails and chasing', start: 60 },
  { key: 'rate', label: 'What an hour of your time costs (£)', start: 40 },
  { key: 'software', label: 'Software per client per month (£)', start: 3 },
  { key: 'margin', label: 'Profit to add on top (%)', start: 30 },
] as const;
type Key = (typeof FIELDS)[number]['key'];

const gbp = (n: number) => `£${n.toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export default function FeeCalculator() {
  const [v, setV] = useState<Record<Key, string>>(() => Object.fromEntries(FIELDS.map(f => [f.key, String(f.start)])) as Record<Key, string>);
  const started = useRef(false);
  const completed = useRef(false);
  const num = (k: Key) => { const n = Number(v[k]); return Number.isFinite(n) && n > 0 ? n : 0; };

  const hours = (num('update') * 4 + num('yearEnd') + num('admin')) / 60;
  const cost = hours * num('rate') + num('software') * 12;
  const fee = cost * (1 + num('margin') / 100);

  const quote = `Making Tax Digital for Income Tax: our fee\n\nFrom your first tax year in Making Tax Digital, HMRC wants four quarterly updates and a tax return after the year ends. Our fee to prepare and send them is ${gbp(fee / 12)} a month (${gbp(fee)} a year), before VAT. It includes the software.\n\nWe will ask you for your income and expenses before each deadline: 7 August, 7 November, 7 February and 7 May.`;
  const [copied, setCopied] = useState<'' | 'yes' | 'no'>('');
  const copyQuote = async () => {
    trackClient('tool_completed', { tool: 'client_fee', action: 'copy_quote', exp: 'E-261227-07' });
    try { await navigator.clipboard.writeText(quote); setCopied('yes'); } catch { setCopied('no'); }
  };

  const change = (k: Key, value: string) => {
    if (!started.current) { started.current = true; trackClient('tool_started', { tool: 'client_fee' }); }
    setCopied('');
    setV(s => ({ ...s, [k]: value }));
  };
  const done = () => { if (started.current && !completed.current) { completed.current = true; trackClient('tool_completed', { tool: 'client_fee' }); } };

  return (
    <div className="grid md:grid-cols-2 gap-6 p-5 sm:p-7 rounded-2xl" style={{ backgroundColor: '#FFFFFF', border: '1px solid #DDD5C8' }}>
      <form className="space-y-4" onSubmit={e => e.preventDefault()}>
        {FIELDS.map(f => (
          <label key={f.key} className="block text-sm font-semibold">{f.label}
            <input type="number" min={0} inputMode="decimal" value={v[f.key]} onChange={e => change(f.key, e.target.value)} onBlur={done}
              style={{ display: 'block', width: '100%', minHeight: '44px', marginTop: '0.3rem', padding: '0.55rem 0.8rem', borderRadius: '0.6rem', border: '1px solid #A89D90', backgroundColor: '#FFFFFF', color: '#1C1208', fontSize: '1rem', fontWeight: 400 }} />
          </label>
        ))}
      </form>
      <div aria-live="polite" className="p-5 rounded-xl self-start" style={{ backgroundColor: '#F7F2E9' }}>
        <p className="text-sm font-semibold" style={{ color: '#4A4035' }}>Fee per client</p>
        <p style={{ fontFamily: 'var(--font-display), Playfair Display, Georgia, serif', fontSize: '2.25rem', fontWeight: 700, overflowWrap: 'anywhere' }}>{gbp(fee / 12)} <span style={{ fontSize: '1rem' }}>a month</span></p>
        <dl className="text-sm mt-4 space-y-2" style={{ color: '#4A4035' }}>
          {[['A year', gbp(fee)], ['Your time', `${hours.toLocaleString('en-GB', { maximumFractionDigits: 1 })} hours a year`], ['Your cost', `${gbp(cost)} a year`], ['Your profit', `${gbp(fee - cost)} a year`]].map(([k, x]) => (
            <div key={k} className="flex justify-between gap-4"><dt>{k}</dt><dd className="font-semibold text-right" style={{ color: '#1C1208', margin: 0 }}>{x}</dd></div>
          ))}
        </dl>
        <p className="text-xs mt-4" style={{ color: '#6B6256' }}>Before VAT. The starting numbers are examples. Replace them with your own.</p>
        <button type="button" onClick={copyQuote} className="mt-4 px-5 rounded-full text-sm font-semibold" style={{ minHeight: '44px', border: '1.5px solid #1C1208', color: '#1C1208', backgroundColor: 'transparent' }}>
          {copied === 'yes' ? 'Copied' : 'Copy as a quote for your client'}
        </button>
        {copied === 'no' && <p className="text-xs mt-2" style={{ color: '#4A4035', whiteSpace: 'pre-wrap' }}>Your browser blocked copying. Select this text instead:{'\n\n'}{quote}</p>}
      </div>
    </div>
  );
}
