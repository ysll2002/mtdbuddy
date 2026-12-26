'use client';
import { useRef, useState } from 'react';
import Link from 'next/link';
import { trackClient } from '@/components/PageViewTracker';

// Rules from GOV.UK, "Find out if you can get an exemption from Making Tax
// Digital for Income Tax" (updated 10 December 2026, checked 2026-12-26).
const APPLY = 'https://www.gov.uk/guidance/apply-for-an-exemption-from-making-tax-digital-for-income-tax';

type Option = { key: string; label: string; verdict: string; body: string; apply?: boolean; checkDates?: boolean };

const OPTIONS: Option[] = [
  { key: 'low_income', label: 'My self-employed and rental income is £20,000 or less, before expenses', verdict: 'You are exempt', body: 'This is automatic. You do not need to contact HMRC. If your income goes over a limit in a later year, you may need to start then.' },
  { key: 'no_nino', label: 'I do not have a National Insurance number', verdict: 'You are exempt for now', body: 'This is automatic for any tax year that starts before you have a number.' },
  { key: 'care', label: 'I am a foster carer or get other qualifying care relief', verdict: 'You are exempt until further notice', body: 'The government announced this at Autumn Budget 2026. HMRC says more guidance will follow.' },
  { key: 'no_digital', label: 'I cannot use a computer, tablet or smartphone because of my age, health, disability or religion, or I cannot get internet access', verdict: 'You can apply for an exemption', body: 'HMRC calls this being digitally excluded and looks at each case. Call or write to HMRC and explain your reasons. It aims to reply within 28 days.', apply: true },
  { key: 'attorney', label: 'Someone manages my affairs under a power of attorney, or as a deputy, controller or guardian', verdict: 'You are probably exempt', body: 'It is automatic if your 2024/25 tax return said you are not able to give HMRC information yourself and that this arrangement is in place. If the return did not say so, contact HMRC.', apply: true },
  { key: 'trust_foreign', label: 'My 2024/25 tax return had the trusts and estates pages (SA107) or the residence pages (SA109)', verdict: 'You are exempt for 2026/27', body: 'This is automatic. You need to start on 6 April 2027 if your 2025/26 income was over £30,000. HMRC has announced a longer exemption for some people who are not UK residents, so check the GOV.UK page if that is you.' },
  { key: 'averaging', label: 'I claimed averaging relief in 2024/25 as a farmer, writer or artist', verdict: 'You are exempt for 2026/27', body: 'This is automatic. You need to start on 6 April 2027 if your 2025/26 income was over £30,000.' },
  { key: 'later', label: 'My 2024/25 tax return had the minister of religion pages, Lloyd’s underwriter pages, Married Couple’s Allowance or Blind Person’s Allowance', verdict: 'You are exempt for now', body: 'This is automatic and lasts beyond April 2027. HMRC will set a start date later.' },
  { key: 'partnership', label: 'My only business income is my share of a partnership', verdict: 'You do not need to start yet', body: 'A share of partnership profit does not count towards the limits, and partnerships have no start date yet.' },
  { key: 'cost', label: 'I do not want to use software, or it costs too much', verdict: 'This is not a reason for an exemption', body: 'HMRC turns down applications based only on cost, extra time, having few records, filing on paper before or not knowing accounting software. Free software is available.', checkDates: true },
  { key: 'none', label: 'None of these', verdict: 'You are probably not exempt', body: 'The start date depends on your income from self-employment and property before expenses. GOV.UK lists a few less common exemptions, so look there if you are not sure.', checkDates: true },
];

export default function ExemptionChecker() {
  const [key, setKey] = useState('');
  const counted = useRef(false);
  const picked = OPTIONS.find(o => o.key === key);

  const choose = (k: string) => {
    setKey(k);
    if (!counted.current) {
      counted.current = true;
      trackClient('tool_started', { tool: 'exemption' });
      trackClient('tool_completed', { tool: 'exemption' });
    }
  };

  return (
    <div className="p-5 sm:p-7 rounded-2xl" style={{ backgroundColor: '#FFFFFF', border: '1px solid #DDD5C8' }}>
      <fieldset>
        <legend className="font-semibold mb-2">Which of these is true for you?</legend>
        {OPTIONS.map(o => (
          <label key={o.key} className="flex items-start gap-3 py-2.5 text-sm sm:text-base cursor-pointer" style={{ color: '#4A4035', lineHeight: 1.5 }}>
            <input type="radio" name="exemption" value={o.key} checked={key === o.key} onChange={() => choose(o.key)} className="mt-1 flex-shrink-0 accent-[#A04E1C]" />
            <span>{o.label}</span>
          </label>
        ))}
      </fieldset>
      <div aria-live="polite">
        {picked && (
          <div className="mt-5 p-5 rounded-xl" style={{ backgroundColor: '#F7F2E9' }}>
            <p className="text-lg font-bold" style={{ color: '#1C1208' }}>{picked.verdict}</p>
            <p className="mt-1 text-sm sm:text-base" style={{ color: '#4A4035', lineHeight: 1.65 }}>{picked.body}</p>
            {picked.apply && <p className="mt-3 text-sm"><a href={APPLY} target="_blank" rel="noopener noreferrer" style={{ color: '#A04E1C', fontWeight: 600 }}>How to apply on GOV.UK</a></p>}
            {picked.checkDates && <p className="mt-3 text-sm"><Link href="/mtd-deadline-checker" style={{ color: '#A04E1C', fontWeight: 600 }}>Check when you need to start</Link></p>}
          </div>
        )}
      </div>
    </div>
  );
}
