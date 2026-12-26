'use client';
import { useRef, useState } from 'react';
import { trackClient } from '@/components/PageViewTracker';
import { HOME_BANDS, homeClaim } from './rates';

export default function HomeCalculator() {
  const [months, setMonths] = useState<number[]>([0, 0, 0]);
  const started = useRef(false);
  const total = months.reduce((a, b) => a + b, 0);
  const tooMany = total > 12;

  const set = (i: number, v: number) => {
    setMonths(m => m.map((x, j) => (j === i ? v : x)));
    if (!started.current) {
      started.current = true;
      trackClient('tool_started', { tool: 'home_office' });
      trackClient('tool_completed', { tool: 'home_office' });
    }
  };

  return (
    <div className="grid md:grid-cols-2 gap-6 p-5 sm:p-7 rounded-2xl" style={{ backgroundColor: '#FFFFFF', border: '1px solid #DDD5C8' }}>
      <fieldset className="space-y-4">
        <legend className="font-semibold mb-3">How many months did you work these hours at home?</legend>
        {HOME_BANDS.map((b, i) => (
          <label key={b.label} className="flex items-center justify-between gap-4 text-sm" style={{ color: '#4A4035' }}>
            <span>{b.label} hours a month</span>
            <select value={months[i]} onChange={e => set(i, Number(e.target.value))}
              style={{ minHeight: '44px', minWidth: '5rem', padding: '0.4rem 0.6rem', borderRadius: '0.6rem', border: '1px solid #A89D90', backgroundColor: '#FFFFFF', color: '#1C1208', fontSize: '1rem' }}>
              {Array.from({ length: 13 }, (_, n) => <option key={n} value={n}>{n}</option>)}
            </select>
          </label>
        ))}
      </fieldset>
      <div aria-live="polite" className="p-5 rounded-xl" style={{ backgroundColor: '#F7F2E9' }}>
        <p className="text-sm font-semibold" style={{ color: '#4A4035' }}>You can claim</p>
        <p style={{ fontFamily: 'var(--font-display), Playfair Display, Georgia, serif', fontSize: '2.25rem', fontWeight: 700 }}>{tooMany ? '–' : `£${homeClaim(months)}`}</p>
        <p className="text-sm mt-2" style={{ color: tooMany ? '#A04E1C' : '#4A4035', lineHeight: 1.6 }}>
          {tooMany
            ? `That adds up to ${total} months. A tax year has 12.`
            : total === 0
              ? 'Choose the number of months to see the amount.'
              : `For ${total} ${total === 1 ? 'month' : 'months'} in the tax year. Add the business share of your phone and internet bills on top.`}
        </p>
      </div>
    </div>
  );
}
