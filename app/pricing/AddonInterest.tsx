'use client';
import { useState } from 'react';
import { Check } from 'lucide-react';
import { trackClient } from '@/components/PageViewTracker';

// Would an individual pay for an extra? (E-261221-10; setup_call is E-261226-10.) Interest only: nothing
// here exists yet, nothing is charged, and no contact details are taken.
// Filing stays free, and nothing that is free today may move into this list.
const ADDONS = [
  { key: 'setup_call', exp: 'E-261226-10', price: 25, name: 'One-to-one setup', per: 'once', body: 'A 30-minute call with a person. We go through connecting to HMRC and your first quarterly update together.' },
  { key: 'pre_send_check', exp: 'E-261228-07', price: 29, name: 'A check before you send', per: 'once', body: 'An accountant looks through your figures and categories and tells you what to fix. You still send the update yourself.' },
  { key: 'records_done', exp: 'E-261229-08', price: 39, name: 'We sort your records', per: 'for each update', body: 'You send your bank statement as a CSV. A person sorts it into income and expenses, ready for you to check and send.' },
  { key: 'gains_report', exp: 'E-261230-08', price: 19, name: 'Capital gains worked out', per: 'a year', body: 'You list what you bought and sold. You get each gain or loss worked out, with the totals for your tax return.' },
  // A referral: the customer pays us nothing, so there is no price (E-270102-09).
  { key: 'find_accountant', exp: 'E-270102-09', price: 0, name: 'Find me an accountant', per: '', body: 'We introduce you to an accountant or bookkeeper who works in MTD Buddy. You agree their fee with them.' },
  { key: 'priority_support', exp: 'E-261221-10', price: 4, name: 'Priority support', per: 'a month', body: 'A reply from a person within one working day, all year.' },
  { key: 'annual_report', exp: 'E-261221-10', price: 9, name: 'Yearly report', per: 'a year', body: 'Your year’s income, expenses and submissions in one tidy PDF for your files or a lender.' },
];

export default function AddonInterest() {
  const [chosen, setChosen] = useState<string[]>([]);
  return (
    <section className="pb-16 sm:pb-20" aria-labelledby="addons-h">
      <div className="max-w-lg mx-auto px-4 sm:px-6">
        <h2 id="addons-h" className="text-lg font-semibold mb-1" style={{ color: '#1C1208' }}>Extras we are thinking about</h2>
        <p className="text-sm mb-4" style={{ color: '#4A4035', lineHeight: 1.6 }}>
          These are not available yet and nothing is charged. Tell us if you would want one. Filing your own tax stays free either way.
        </p>
        <ul className="space-y-3" style={{ listStyle: 'none', padding: 0 }}>
          {ADDONS.map(a => {
            const done = chosen.includes(a.key);
            return (
              <li key={a.key} className="p-4 rounded-2xl flex flex-col sm:flex-row sm:items-center gap-3" style={{ backgroundColor: '#FFFFFF', border: '1px solid #E8E2DA' }}>
                <div className="flex-1 text-sm" style={{ color: '#4A4035', lineHeight: 1.55 }}>
                  <p className="font-semibold" style={{ color: '#1C1208' }}>{a.price > 0 ? `${a.name}, £${a.price} ${a.per}` : a.name}</p>
                  <p>{a.body}</p>
                </div>
                <button
                  type="button"
                  disabled={done}
                  onClick={() => { trackClient('addon_interest', { addon: a.key, price: a.price, exp: a.exp }); setChosen(c => [...c, a.key]); }}
                  className="inline-flex items-center justify-center gap-1.5 px-5 rounded-full text-sm font-semibold flex-shrink-0"
                  style={{ minHeight: '44px', border: '1.5px solid #1C1208', color: done ? '#2F5232' : '#1C1208', backgroundColor: 'transparent' }}
                >
                  {done ? <><Check size={16} aria-hidden /> Thanks, noted</> : 'I would want this'}
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
