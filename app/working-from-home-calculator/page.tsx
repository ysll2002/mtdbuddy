import { SITE_CARD } from '@/lib/og-card';
import type { Metadata } from 'next';
import Link from 'next/link';
import { pageTitle } from '@/lib/seo-meta';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';
import StartFreeCard from '@/components/StartFreeCard';
import FaqSection, { type Faq } from '@/components/FaqSection';
import HomeCalculator from './HomeCalculator';
import { HOME_BANDS } from './rates';

// Working from home flat rate calculator (E-261226-05).

const CANONICAL = 'https://mtdbuddy.com/working-from-home-calculator';
const SOURCE = 'https://www.gov.uk/simpler-income-tax-simplified-expenses/working-from-home';
const link = { color: '#A04E1C' } as const;
const h2 = { fontFamily: 'var(--font-display), Playfair Display, Georgia, serif', fontSize: '1.5rem', fontWeight: 700 } as const;
const p = { color: '#4A4035', lineHeight: 1.7 } as const;

export const metadata: Metadata = {
  title: pageTitle('Working from Home Calculator: Self-Employed'),
  description: 'Self-employed and work from home? Work out what you can claim with the HMRC flat rate of £10, £18 or £26 a month. Free, no signup.',
  alternates: { canonical: CANONICAL },
  openGraph: { images: SITE_CARD, type: 'website', url: CANONICAL, title: 'Working from home calculator for the self-employed', description: 'The flat rate is £10, £18 or £26 a month, depending on your hours.' },
};

const faqs: Faq[] = [
  { q: 'I work fewer than 25 hours a month at home. Can I claim?', a: 'Not with the flat rate. You can still claim the business share of your actual costs, such as heating and electricity.' },
  { q: 'Does the flat rate cover my phone and internet?', a: 'No. Work out how much of those bills is for business and claim that on top.' },
  { q: 'Can I claim actual costs instead?', a: 'Yes. You work out the business share of bills such as heating, electricity, rent and Council Tax. A common way is to look at how many rooms you use for work and for how long. It takes more record keeping, but it can come to more.' },
  { q: 'I am employed and work from home. Is this for me?', a: 'No. This flat rate is for sole traders and for partnerships that have no company as a partner. Limited companies cannot use it either.' },
];

export default function HomePage() {
  return (
    <div className="flex flex-col min-h-screen" style={{ backgroundColor: '#FDFCF8', color: '#1C1208', fontFamily: 'var(--font-body), DM Sans, system-ui, sans-serif' }}>
      <SiteHeader />
      <main id="main-content" className="flex-grow w-full max-w-3xl mx-auto px-4 sm:px-6 py-10 sm:py-16">
        <h1 style={{ ...h2, fontSize: 'clamp(1.75rem, 5vw, 2.6rem)', lineHeight: 1.15, letterSpacing: '-0.02em', marginBottom: '1rem' }}>Working from home calculator for the self-employed</h1>
        <p className="text-base sm:text-lg mb-8" style={p}>If you work at home for 25 hours or more a month, you can claim a flat amount for each month instead of splitting your bills.</p>
        <HomeCalculator />

        <h2 className="mt-12 mb-4" style={h2}>Flat rates per month</h2>
        <table className="w-full text-sm" style={{ borderCollapse: 'collapse' }}>
          <thead><tr style={{ borderBottom: '1.5px solid #DDD5C8', color: '#6B6256' }}><th scope="col" className="text-left py-2.5 pr-4">Hours worked at home in the month</th><th scope="col" className="text-left py-2.5">You can claim</th></tr></thead>
          <tbody>{HOME_BANDS.map(b => <tr key={b.label} style={{ borderBottom: '1px solid #E8E2DA', color: '#4A4035' }}><td className="py-3 pr-4">{b.label}</td><td className="py-3 font-semibold" style={{ color: '#1C1208' }}>£{b.rate}</td></tr>)}</tbody>
        </table>

        <h2 className="mt-12 mb-3" style={h2}>An example</h2>
        <p style={p}>You work 40 hours a month at home for 10 months, and 60 hours a month for the other 2. That is 10 months at £10 and 2 months at £18, so you claim £136 for the year.</p>

        <h2 className="mt-12 mb-3" style={h2}>What to keep</h2>
        <p style={p}>Note the hours you work at home each month. A calendar or a simple spreadsheet is enough. If you claim actual costs instead, keep the bills and a note of how you worked out the business share.</p>

        <p className="mt-6" style={p}>Do you also drive for work? <Link href="/mileage-allowance-calculator" style={{ ...link, fontWeight: 600 }}>Work out your mileage claim</Link>.</p>
        <div className="mt-10"><StartFreeCard placement="home_office" /></div>
        <FaqSection faqs={faqs} pageUrl={CANONICAL} heading="Common questions" />
        <p className="mt-10 text-sm" style={{ color: '#6B6256', lineHeight: 1.6 }}>
          Source: <a href={SOURCE} target="_blank" rel="noopener noreferrer" style={link}>GOV.UK, Simplified expenses: working from home</a>. General information, not tax advice.
        </p>
      </main>
      <SiteFooter />
    </div>
  );
}
