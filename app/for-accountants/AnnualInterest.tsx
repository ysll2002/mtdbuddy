'use client';
import { useState } from 'react';
import { Check } from 'lucide-react';
import { trackClient } from '@/components/PageViewTracker';
import { FIRM_PRICE_PER_CLIENT } from '@/lib/pricing';

// Would a firm pay for a year up front? (E-261225-08.) Interest only: there is
// no yearly plan, nothing is charged and no contact details are taken.
const YEARLY = FIRM_PRICE_PER_CLIENT * 10;

export default function AnnualInterest() {
  const [done, setDone] = useState(false);
  return (
    <div className="mt-5 p-4 rounded-2xl" style={{ backgroundColor: '#F7F2E9', border: '1px solid #E8E2DA' }}>
      <p className="font-semibold text-sm">Would you rather pay once a year?</p>
      <p className="text-sm mt-1 mb-3" style={{ color: '#4A4035', lineHeight: 1.6 }}>
        We are thinking about £{YEARLY} per client per year plus VAT, the price of 10 months. It is not available yet.
      </p>
      <button type="button" disabled={done} onClick={() => { setDone(true); trackClient('addon_interest', { addon: 'firm_annual', price: YEARLY, exp: 'E-261225-08' }); }}
        className="inline-flex items-center gap-2 px-5 rounded-full text-sm font-semibold" style={{ minHeight: '44px', border: '1.5px solid #1C1208', color: '#1C1208', backgroundColor: 'transparent' }}>
        {done && <Check size={16} aria-hidden />}{done ? 'Thanks, noted' : 'I would want this'}
      </button>
    </div>
  );
}
