'use client';
import { useState } from 'react';
import { Check } from 'lucide-react';
import { trackClient } from '@/components/PageViewTracker';

// Would a firm pay for these? (E-261227-06, -09, E-261228-08, E-261229-06, E-261231-10.) Interest only: none
// exists, nothing is charged and no contact details are taken.
const ADDONS = [
  { addon: 'firm_property', exp: 'E-261231-10', price: 3, title: 'Quarterly updates for your landlord clients', body: 'Send UK rental income for clients, as you can for self-employed clients today. Same price: about £3 per client per month plus VAT, after your free clients.' },
  { addon: 'firm_flat', exp: 'E-261229-06', price: 49, title: 'One flat price', body: 'File for as many clients as you like for the same amount each month, instead of paying per client. About £49 per month plus VAT.' },
  { addon: 'firm_chasing', exp: 'E-261227-06', price: 1, title: 'Chase clients for their records', body: 'Emails that ask each client for their figures before a deadline, and stop once they arrive. About £1 per client per month plus VAT.' },
  { addon: 'firm_import', exp: 'E-261227-09', price: 99, title: 'We move your clients in for you', body: 'Send us your client list and spreadsheets, and we set them up. About £99 plus VAT, once.' },
  { addon: 'firm_branding', exp: 'E-261228-08', price: 10, title: 'Your name on what clients see', body: 'Client emails and authorisation requests carry your firm’s name and logo instead of ours. About £10 per month plus VAT, for any number of clients.' },
];

export default function FirmAddonInterest() {
  const [done, setDone] = useState<string[]>([]);
  return (
    <section className="pb-12 sm:pb-16">
      <div className="max-w-4xl mx-auto px-4 sm:px-6">
        <h2 className="mb-2" style={{ fontFamily: 'var(--font-display), Playfair Display, Georgia, serif', fontSize: 'clamp(1.5rem, 3.5vw, 2rem)', fontWeight: 700 }}>What should we build next?</h2>
        <p className="text-sm sm:text-base mb-6" style={{ color: '#4A4035', lineHeight: 1.6 }}>These are not available yet. Tell us if your firm would pay for them.</p>
        <div className="grid sm:grid-cols-2 gap-5">
          {ADDONS.map(a => {
            const noted = done.includes(a.addon);
            return (
              <div key={a.addon} className="p-5 rounded-2xl flex flex-col" style={{ backgroundColor: '#F7F2E9', border: '1px solid #E8E2DA' }}>
                <h3 className="font-semibold">{a.title}</h3>
                <p className="text-sm mt-1 mb-4 flex-1" style={{ color: '#4A4035', lineHeight: 1.6 }}>{a.body}</p>
                <button type="button" disabled={noted} onClick={() => { setDone(d => [...d, a.addon]); trackClient('addon_interest', { addon: a.addon, price: a.price, exp: a.exp }); }}
                  className="self-start inline-flex items-center gap-2 px-5 rounded-full text-sm font-semibold" style={{ minHeight: '44px', border: '1.5px solid #1C1208', color: '#1C1208', backgroundColor: 'transparent' }}>
                  {noted && <Check size={16} aria-hidden />}{noted ? 'Thanks, noted' : 'We would pay for this'}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
