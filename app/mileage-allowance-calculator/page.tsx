import { SITE_CARD } from '@/lib/og-card';
import type { Metadata } from 'next';
import Link from 'next/link';
import { pageTitle } from '@/lib/seo-meta';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';
import StartFreeCard from '@/components/StartFreeCard';
import FaqSection, { type Faq } from '@/components/FaqSection';
import { MILEAGE_SOURCE } from '@/lib/mileage';
import MileageCalculator from './MileageCalculator';

// Mileage calculator with the 2026/27 rate (E-261225-01).

const CANONICAL = 'https://mtdbuddy.com/mileage-allowance-calculator';
const link = { color: '#A04E1C' } as const;
const h2 = { fontFamily: 'var(--font-display), Playfair Display, Georgia, serif', fontSize: '1.5rem', fontWeight: 700 } as const;

export const metadata: Metadata = {
  title: pageTitle('Mileage Calculator 2026/27: the 55p Rate'),
  description: 'Work out your self-employed mileage claim. Cars and vans are 55p a mile for the first 10,000 business miles from 6 April 2026, then 25p. Free, no signup.',
  alternates: { canonical: CANONICAL },
  openGraph: { images: SITE_CARD, type: 'website', url: CANONICAL, title: 'Self-employed mileage calculator 2026/27', description: '55p a mile for the first 10,000 business miles, then 25p.' },
};

const rows = [
  ['Cars and vans, first 10,000 miles', '55p', '45p'],
  ['Cars and vans, after 10,000 miles', '25p', '25p'],
  ['Motorcycles', '24p', '24p'],
];

const faqs: Faq[] = [
  { q: 'When did the mileage rate change to 55p?', a: 'On 6 April 2026. Miles you drove before that date use the old rate of 45p, so a 2025/26 tax return still uses 45p.' },
  { q: 'Can I claim fuel, insurance or repairs as well?', a: 'Not for the same vehicle. The flat rate replaces the cost of buying and running it. You can still claim parking and other travel, such as train fares, on top.' },
  { q: 'Can I switch between the flat rate and actual costs?', a: 'Not for the same vehicle. Once you use the flat rate for a vehicle, you keep using it for as long as that vehicle is used in the business. You can choose differently for another vehicle.' },
  { q: 'Who cannot use the flat rate?', a: 'Limited companies, and partnerships with a company as a partner. You also cannot use it for a vehicle you have already claimed capital allowances on, or for cars built for commercial use, such as black cabs and dual control driving instructors’ cars.' },
];

export default function MileagePage() {
  return (
    <div className="flex flex-col min-h-screen" style={{ backgroundColor: '#FDFCF8', color: '#1C1208', fontFamily: 'var(--font-body), DM Sans, system-ui, sans-serif' }}>
      <SiteHeader />
      <main id="main-content" className="flex-grow w-full max-w-3xl mx-auto px-4 sm:px-6 py-10 sm:py-16">
        <h1 style={{ ...h2, fontSize: 'clamp(1.75rem, 5vw, 2.6rem)', lineHeight: 1.15, letterSpacing: '-0.02em', marginBottom: '1rem' }}>Mileage calculator for the self-employed</h1>
        <p className="text-base sm:text-lg mb-8" style={{ color: '#4A4035', lineHeight: 1.65 }}>
          For the 2026/27 tax year you can claim <strong style={{ color: '#1C1208' }}>55p a mile</strong> for the first 10,000 business miles in a car or van, then 25p. The rate was 45p until 5 April 2026.
        </p>
        <MileageCalculator />

        <h2 className="mt-12 mb-4" style={h2}>Rates per mile</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-sm" style={{ borderCollapse: 'collapse' }}>
            <thead><tr style={{ borderBottom: '1.5px solid #DDD5C8', color: '#6B6256' }}>{['Vehicle', '2026/27', '2025/26'].map(h => <th key={h} scope="col" className="text-left py-2.5 pr-4">{h}</th>)}</tr></thead>
            <tbody>{rows.map(([v, now, before]) => (
              <tr key={v} style={{ borderBottom: '1px solid #E8E2DA', color: '#4A4035' }}><th scope="row" className="text-left font-medium py-3 pr-4">{v}</th><td className="py-3 pr-4 font-semibold" style={{ color: '#1C1208' }}>{now}</td><td className="py-3">{before}</td></tr>
            ))}</tbody>
          </table>
        </div>

        <h2 className="mt-12 mb-3" style={h2}>What to keep</h2>
        <p style={{ color: '#4A4035', lineHeight: 1.7 }}>
          Keep a record of your business miles through the year. A log with the date, where you went, why and how far is enough to work from. Driving between home and a regular place of work does not count as business travel.
        </p>
        <div className="mt-10"><StartFreeCard placement="mileage" /></div>
        <FaqSection faqs={faqs} pageUrl={CANONICAL} heading="Common questions" />
        <p className="mt-10 text-sm" style={{ color: '#6B6256', lineHeight: 1.6 }}>
          Source: <a href={MILEAGE_SOURCE} target="_blank" rel="noopener noreferrer" style={link}>GOV.UK, Simplified expenses: vehicles</a>. Drive for a living? See <Link href="/mtd-for-drivers" style={link}>Making Tax Digital for drivers</Link>. General information, not tax advice.
        </p>
      </main>
      <SiteFooter />
    </div>
  );
}
