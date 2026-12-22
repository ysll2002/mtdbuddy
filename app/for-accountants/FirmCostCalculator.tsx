'use client';
import { useState } from 'react';
import { FIRM_FREE_CLIENTS, FIRM_PRICE_PER_CLIENT, firmMonthlyCost } from '@/lib/pricing';

/** "How many clients?" → what the firm would pay a month, excluding VAT. */
export default function FirmCostCalculator() {
  const [clients, setClients] = useState(20);
  const paid = Math.max(0, clients - FIRM_FREE_CLIENTS);
  return (
    <div className="p-5 sm:p-7 rounded-2xl" style={{ backgroundColor: '#FFFFFF', border: '1px solid #DDD5C8' }}>
      <label htmlFor="firm-clients" className="block font-semibold mb-3" style={{ color: '#1C1208' }}>
        How many clients would you file for?
      </label>
      <div className="flex items-center gap-4">
        <input id="firm-clients" type="range" min={1} max={200} value={clients}
          onChange={e => setClients(Number(e.target.value))} className="flex-1 min-w-0 accent-[#A04E1C]" style={{ minHeight: '44px' }} />
        <output htmlFor="firm-clients" className="text-lg font-bold text-right" style={{ color: '#1C1208', minWidth: '3ch' }}>{clients}</output>
      </div>
      <p className="mt-4" aria-live="polite" style={{ color: '#1C1208' }}>
        <span style={{ fontFamily: 'var(--font-display), Playfair Display, Georgia, serif', fontSize: '2rem', fontWeight: 700 }}>£{firmMonthlyCost(clients)}</span>
        {' '}a month{paid > 0 && ' plus VAT'}
      </p>
      <p className="text-sm mt-1" style={{ color: '#4A4035' }}>
        {paid === 0
          ? `Your first ${FIRM_FREE_CLIENTS} clients are free.`
          : `${FIRM_FREE_CLIENTS} clients free, ${paid} at £${FIRM_PRICE_PER_CLIENT}.`}
      </p>
    </div>
  );
}
