'use client';
import { useRef, useState } from 'react';
import { trackClient } from '@/components/PageViewTracker';
import { MILEAGE_BAND, MILEAGE_RATES, mileageClaim, type MileageYear, type Vehicle } from '@/lib/mileage';

const YEARS: { key: MileageYear; label: string }[] = [
  { key: 2026, label: '2026/27 (from 6 April 2026)' },
  { key: 2025, label: '2025/26' },
];
const VEHICLES: { key: Vehicle; label: string }[] = [
  { key: 'car', label: 'Car or van' },
  { key: 'motorcycle', label: 'Motorcycle' },
];
const gbp = (n: number) => `£${n.toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

/** `embedded`: shown inside someone else's page, where we promise to record
 *  nothing about the reader, and where there is only room for one column. */
export default function MileageCalculator({ embedded = false }: { embedded?: boolean }) {
  const [year, setYear] = useState<MileageYear>(2026);
  const [vehicle, setVehicle] = useState<Vehicle>('car');
  const [miles, setMiles] = useState('');
  const started = useRef(false);
  const completed = useRef(false);

  const start = () => { if (!embedded && !started.current) { started.current = true; trackClient('tool_started', { tool: 'mileage' }); } };
  const n = Number(miles.replace(/[^0-9.-]/g, ''));
  const valid = miles.trim() !== '' && Number.isFinite(n) && n > 0;
  const claim = mileageClaim(year, vehicle, valid ? n : 0);
  const rate = MILEAGE_RATES[year][vehicle];

  // Counted once, when the reader leaves the miles box with an answer showing.
  const done = () => { if (!embedded && valid && !completed.current) { completed.current = true; trackClient('tool_completed', { tool: 'mileage', vehicle, year }); } };

  const radios = <T extends string | number>(name: string, legend: string, options: { key: T; label: string }[], value: T, set: (v: T) => void) => (
    <fieldset>
      <legend className="text-sm font-semibold mb-1">{legend}</legend>
      <div className="flex flex-wrap gap-x-6">
        {options.map(o => (
          <label key={o.key} className="flex items-center gap-2 py-2.5 text-sm" style={{ color: '#4A4035' }}>
            <input type="radio" name={name} checked={value === o.key} onChange={() => { start(); set(o.key); }} /> {o.label}
          </label>
        ))}
      </div>
    </fieldset>
  );

  return (
    <div className={embedded ? 'grid gap-5' : 'grid md:grid-cols-2 gap-6 p-5 sm:p-7 rounded-2xl'} style={embedded ? undefined : { backgroundColor: '#FFFFFF', border: '1px solid #DDD5C8' }}>
      <form className="space-y-4" onSubmit={e => { e.preventDefault(); done(); }}>
        {radios('year', 'Tax year', YEARS, year, setYear)}
        {radios('vehicle', 'Vehicle', VEHICLES, vehicle, setVehicle)}
        <label className="block text-sm font-semibold">Business miles in the tax year
          <input value={miles} inputMode="decimal" onChange={e => { start(); setMiles(e.target.value); }} onBlur={done}
            style={{ display: 'block', width: '100%', minHeight: '44px', marginTop: '0.35rem', padding: '0.6rem 0.8rem', borderRadius: '0.6rem', border: '1px solid #A89D90', backgroundColor: '#FFFFFF', color: '#1C1208', fontSize: '1rem', fontWeight: 400 }} />
        </label>
      </form>
      <div aria-live="polite" className="p-5 rounded-xl" style={{ backgroundColor: '#F7F2E9' }}>
        <p className="text-sm font-semibold" style={{ color: '#4A4035' }}>You can claim</p>
        <p style={{ fontFamily: 'var(--font-display), Playfair Display, Georgia, serif', fontSize: '2.25rem', fontWeight: 700, overflowWrap: 'anywhere' }}>{gbp(claim.total)}</p>
        {valid ? (
          <ul className="text-sm mt-2 space-y-1" style={{ color: '#4A4035', listStyle: 'none', padding: 0 }}>
            <li>{Math.min(n, MILEAGE_BAND).toLocaleString('en-GB')} miles at {rate.first}p: {gbp(claim.first)}</li>
            {n > MILEAGE_BAND && <li>{(n - MILEAGE_BAND).toLocaleString('en-GB')} miles at {rate.after}p: {gbp(claim.after)}</li>}
          </ul>
        ) : <p className="text-sm mt-2" style={{ color: '#4A4035' }}>Enter your business miles to see the amount.</p>}
      </div>
    </div>
  );
}
