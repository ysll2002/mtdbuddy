import { SITE_CARD } from '@/lib/og-card';
import type { Metadata } from 'next';
import Link from 'next/link';
import { pageTitle } from '@/lib/seo-meta';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';
import StartFreeCard from '@/components/StartFreeCard';
import FaqSection, { type Faq } from '@/components/FaqSection';
import { getMtdStatus } from '@/lib/mtd-status';

// Making Tax Digital for taxi, private hire and delivery drivers (E-261225-03).
// Driving instructors added for a magazine pitch (E-261230-06).

export const revalidate = 3600;

const CANONICAL = 'https://mtdbuddy.com/mtd-for-drivers';
const link = { color: '#A04E1C' } as const;
const h2 = { fontFamily: 'var(--font-display), Playfair Display, Georgia, serif', fontSize: '1.5rem', fontWeight: 700 } as const;
const p = { color: '#4A4035', lineHeight: 1.7 } as const;

export const metadata: Metadata = {
  title: pageTitle('Making Tax Digital for Taxi and Delivery Drivers'),
  description: 'Self-employed driver? See if Making Tax Digital applies to you, why app commission does not lower the figure HMRC looks at, and what mileage you can claim.',
  alternates: { canonical: CANONICAL },
  openGraph: { images: SITE_CARD, type: 'article', url: CANONICAL, title: 'Making Tax Digital for taxi and delivery drivers', description: 'When it starts, what counts as income and what to record.' },
};

const starts = [
  ['Over £50,000 in 2024/25', '6 April 2026'],
  ['Over £30,000 in 2025/26', '6 April 2027'],
  ['Over £20,000 in 2026/27', '6 April 2028'],
];

const faqs: Faq[] = [
  { q: 'I drive for more than one app. Do I send an update for each?', a: 'Usually not. If all your driving is one self-employed business, you add the income from every app together and send one update for it.' },
  { q: 'I also have a job. Do my wages count towards the limit?', a: 'No. Only income from self-employment and property counts. Wages taxed through PAYE do not.' },
  { q: 'Do I pay tax every quarter?', a: 'No. An update is a summary of your income and expenses. Your payment dates stay the same.' },
  { q: 'I drive a black cab. Can I claim mileage at the flat rate?', a: 'No. The flat rate is not allowed for cars built for commercial use, such as black cabs. You claim the business share of your actual costs instead.' },
];

export default function DriversPage() {
  const { dueQuarter } = getMtdStatus();
  return (
    <div className="flex flex-col min-h-screen" style={{ backgroundColor: '#FDFCF8', color: '#1C1208', fontFamily: 'var(--font-body), DM Sans, system-ui, sans-serif' }}>
      <SiteHeader />
      <main id="main-content" className="flex-grow w-full max-w-3xl mx-auto px-4 sm:px-6 py-10 sm:py-16">
        <h1 style={{ ...h2, fontSize: 'clamp(1.75rem, 5vw, 2.6rem)', lineHeight: 1.15, letterSpacing: '-0.02em', marginBottom: '1rem' }}>Making Tax Digital for taxi and delivery drivers</h1>
        <p className="text-base sm:text-lg" style={p}>
          If you are self-employed and your fares and delivery income were over £50,000 in 2024/25, you now send HMRC an update four times a year.
          {dueQuarter && <> The next one is due by <strong style={{ color: '#1C1208' }}>{dueQuarter.deadlineLabel}</strong>.</>} Lower limits follow in 2027 and 2028.
        </p>
        <div className="mt-8"><StartFreeCard placement="drivers" /></div>

        <h2 className="mt-12 mb-3" style={h2}>When it starts for you</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-sm" style={{ borderCollapse: 'collapse' }}>
            <thead><tr style={{ borderBottom: '1.5px solid #DDD5C8', color: '#6B6256' }}><th scope="col" className="text-left py-2.5 pr-4">Income before expenses</th><th scope="col" className="text-left py-2.5">You start on</th></tr></thead>
            <tbody>{starts.map(([a, b]) => <tr key={a} style={{ borderBottom: '1px solid #E8E2DA', color: '#4A4035' }}><td className="py-3 pr-4">{a}</td><td className="py-3">{b}</td></tr>)}</tbody>
          </table>
        </div>

        <h2 className="mt-12 mb-3" style={h2}>Use your income before commission</h2>
        <p style={p}>
          HMRC looks at your income before any expenses. If you earn £55,000 in fares and the app keeps £12,000 in commission and fees, the figure to use is £55,000, not the £43,000 that reaches your bank. The commission is an expense, so you still do not pay tax on it.
        </p>
        <p className="mt-3" style={p}>Look for the fare before fees in your app’s statements or tax summary, not the amount paid out to you.</p>

        <h2 className="mt-12 mb-3" style={h2}>What to record</h2>
        <ul className="space-y-2" style={{ ...p, listStyle: 'disc', paddingLeft: '1.25rem' }}>
          <li>Fares, delivery pay and tips, including cash</li>
          <li>App commission and service fees</li>
          <li>Business miles, or your actual vehicle costs</li>
          <li>Licences, vehicle hire, parking and the business share of your phone bill</li>
        </ul>

        <h2 className="mt-12 mb-3" style={h2}>Mileage went up in April 2026</h2>
        <p style={p}>
          If you use your own car or van and claim the flat rate, it is now 55p a mile for the first 10,000 business miles in the tax year, then 25p. It covers fuel, insurance, repairs and servicing, so you do not claim those as well. <Link href="/mileage-allowance-calculator" style={{ ...link, fontWeight: 600 }}>Work out your mileage</Link>.
        </p>

        <h2 id="driving-instructors" className="mt-12 mb-3" style={h2}>If you are a driving instructor</h2>
        <p style={p}>
          The same limits apply. Count what pupils pay you before you take off a franchise fee, fuel or anything else. The franchise fee is an expense.
        </p>
        <p className="mt-3" style={p}>
          The flat rate for mileage is not allowed for a dual control instructor’s car. Claim the business share of what the car costs you to run instead, and keep the receipts.
        </p>

        <FaqSection faqs={faqs} pageUrl={CANONICAL} heading="Common questions" />
        <p className="mt-10 text-sm" style={{ color: '#6B6256', lineHeight: 1.6 }}>
          Sources: GOV.UK, <a href="https://www.gov.uk/guidance/find-out-if-and-when-you-need-to-use-making-tax-digital-for-income-tax" target="_blank" rel="noopener noreferrer" style={link}>who needs to use Making Tax Digital</a> and <a href="https://www.gov.uk/simpler-income-tax-simplified-expenses/vehicles-" target="_blank" rel="noopener noreferrer" style={link}>flat rates for vehicles</a>. General information, not tax advice.
        </p>
      </main>
      <SiteFooter />
    </div>
  );
}
