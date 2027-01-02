'use client';
import { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import TrackedCta from '@/components/TrackedCta';
import { trackClient } from '@/components/PageViewTracker';
import { parseAmount, parseCsv } from '@/lib/csv-statement';
import { MTD_THRESHOLDS } from '@/lib/mtd-dates';
import { FIRM_FREE_CLIENTS, FIRM_PRICE_PER_CLIENT } from '@/lib/pricing';

// Which clients come into MTD, and when (E-270102-07). The list is worked out
// in the browser and never sent: only the number of clients is tracked.
const limit = (from: number) => MTD_THRESHOLDS.find(t => t.from === from)!.threshold;
const money = (n: number) => `£${n.toLocaleString('en-GB')}`;

const GROUPS = [
  { key: 'now', title: 'Starts by April 2027. Check if they should have started in April 2026', over: limit(2026) },
  { key: 'next', title: 'Starts 6 April 2027', over: limit(2027) },
  { key: 'later', title: 'Starts 6 April 2028, if 2026 to 2027 income is also over £20,000', over: limit(2028) },
  { key: 'none', title: 'Not in yet', over: -1 },
] as const;

type Client = { name: string; income: number };

// The income is the last cell. A comma inside an unquoted amount ("Ann, £32,500")
// would split it, so a tab, or the first comma, separates the name.
function readList(text: string): { ok: Client[]; skipped: number } {
  const ok: Client[] = [];
  let skipped = 0;
  for (const line of text.split(/\r?\n/).filter(l => l.trim())) {
    const cut = line.includes('"') ? -1 : line.includes('\t') ? line.lastIndexOf('\t') : line.indexOf(',');
    const [name, raw] = cut >= 0 ? [line.slice(0, cut), line.slice(cut + 1)] : (r => [r[0] ?? '', r[r.length - 1] ?? ''])(parseCsv(line)[0] ?? []);
    const income = parseAmount(raw);
    if (!name.trim() || income === null || income < 0) skipped++;
    else ok.push({ name: name.trim(), income });
  }
  return { ok, skipped };
}

export default function ClientSorter() {
  const [text, setText] = useState('');
  const [result, setResult] = useState<ReturnType<typeof readList> | null>(null);

  const sort = () => {
    const r = readList(text);
    setResult(r);
    if (r.ok.length) trackClient('tool_completed', { tool: 'client_sorter', clients: r.ok.length, exp: 'E-270102-07' });
  };
  const inGroup = (i: number) => (result?.ok ?? []).filter(c => c.income > GROUPS[i].over && (i === 0 || c.income <= GROUPS[i - 1].over));
  const by2027 = inGroup(0).length + inGroup(1).length;
  const cost = Math.max(0, by2027 - FIRM_FREE_CLIENTS) * FIRM_PRICE_PER_CLIENT;

  return (
    <section className="mt-10 p-5 sm:p-7 rounded-2xl" style={{ backgroundColor: '#FFFFFF', border: '1px solid #DDD5C8' }} aria-labelledby="sorter-h">
      <h2 id="sorter-h" className="mb-2" style={{ fontFamily: 'var(--font-display), Playfair Display, Georgia, serif', fontSize: '1.5rem', fontWeight: 700 }}>Which clients do you need to get ready?</h2>
      <p className="text-sm mb-4" style={{ color: '#4A4035', lineHeight: 1.6 }}>
        Paste one client per line: a name or reference, then their 2025 to 2026 income from self-employment and property, before expenses. The list stays in your browser. We do not receive it.
      </p>
      <label className="block text-sm font-semibold">Your clients
        <textarea value={text} onChange={e => { setText(e.target.value); setResult(null); }} rows={6} placeholder={'Client A, 62000\nClient B, 34500\nClient C, 21000'}
          style={{ display: 'block', width: '100%', marginTop: '0.3rem', padding: '0.7rem 0.8rem', borderRadius: '0.6rem', border: '1px solid #A89D90', backgroundColor: '#FFFFFF', color: '#1C1208', fontSize: '1rem', fontWeight: 400 }} />
      </label>
      <button type="button" onClick={sort} disabled={!text.trim()} className="mt-3 px-5 rounded-full text-sm font-semibold" style={{ minHeight: '44px', border: '1.5px solid #1C1208', color: '#1C1208', backgroundColor: 'transparent', opacity: text.trim() ? 1 : 0.5 }}>
        Sort my clients
      </button>
      <div aria-live="polite">
        {result && (
          <div className="mt-5 space-y-4 text-sm" style={{ color: '#4A4035', lineHeight: 1.6 }}>
            {result.skipped > 0 && <p>{result.skipped === 1 ? '1 line was left out because it has' : `${result.skipped} lines were left out because they have`} no name or no amount we could read.</p>}
            {GROUPS.map((g, i) => {
              const list = inGroup(i);
              return list.length > 0 && (
                <div key={g.key}>
                  <h3 className="font-semibold" style={{ color: '#1C1208' }}>{g.title}: {list.length}</h3>
                  <ul className="list-disc pl-5">{list.map((c, n) => <li key={n} style={{ overflowWrap: 'anywhere' }}>{c.name}, {money(c.income)}</li>)}</ul>
                </div>
              );
            })}
            {result.ok.length > 0 && (
              <div className="p-4 rounded-xl" style={{ backgroundColor: '#F7F2E9' }}>
                <p className="mb-3">MTD Buddy for the {by2027} due by April 2027: <strong style={{ color: '#1C1208' }}>{cost === 0 ? 'free' : `${money(cost)} a month plus VAT`}</strong>. Your first {FIRM_FREE_CLIENTS} clients are free.</p>
                <TrackedCta href="/for-accountants?utm_source=client-sorter&utm_medium=site&utm_campaign=exp-e-270102-07" placement="client_sorter_firm" className="inline-flex items-center gap-2 px-5 rounded-full text-sm font-semibold" style={{ minHeight: '44px', backgroundColor: '#1C1208', color: '#FDFCF8' }}>
                  See how it works for firms <ArrowRight size={16} aria-hidden />
                </TrackedCta>
              </div>
            )}
          </div>
        )}
      </div>
      <p className="text-xs mt-4" style={{ color: '#6B6256' }}>A client with over £50,000 in 2024 to 2025 had to start on 6 April 2026. Some people are exempt. <a href="/mtd-exemption-checker" style={{ color: '#A04E1C' }}>Check exemptions</a>.</p>
    </section>
  );
}
