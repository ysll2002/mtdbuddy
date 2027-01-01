import { SITE_CARD } from '@/lib/og-card';
import type { Metadata } from 'next';
import Link from 'next/link';
import { pageTitle } from '@/lib/seo-meta';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';
import StartFreeCard from '@/components/StartFreeCard';
import FaqSection, { type Faq } from '@/components/FaqSection';
import { getMtdStatus } from '@/lib/mtd-status';

// Making Tax Digital for CIS subcontractors (E-261226-01).
// GOV.UK, "What you must do as a CIS subcontractor": record total pay before
// deductions as income. Checked 2026-12-26.

export const revalidate = 3600;

const CANONICAL = 'https://mtdbuddy.com/mtd-for-cis-subcontractors';
const link = { color: '#A04E1C' } as const;
const h2 = { fontFamily: 'var(--font-display), Playfair Display, Georgia, serif', fontSize: '1.5rem', fontWeight: 700 } as const;
const p = { color: '#4A4035', lineHeight: 1.7 } as const;

export const metadata: Metadata = {
  title: pageTitle('Making Tax Digital for CIS Subcontractors'),
  description: 'Self-employed in construction? HMRC looks at your pay before CIS deductions, not what reaches your bank. See when Making Tax Digital starts for you.',
  alternates: { canonical: CANONICAL },
  openGraph: { images: SITE_CARD, type: 'article', url: CANONICAL, title: 'Making Tax Digital for CIS subcontractors', description: 'Use your pay before CIS deductions to see when you start.' },
};

const starts = [
  ['Over £50,000 in 2024/25', '6 April 2026'],
  ['Over £30,000 in 2025/26', '6 April 2027'],
  ['Over £20,000 in 2026/27', '6 April 2028'],
];

const example = [
  ['Pay before CIS deductions', '£52,000'],
  ['CIS deducted at 20%', '£10,400'],
  ['Paid into your bank', '£41,600'],
];

const faqs: Faq[] = [
  { q: 'Do I stop getting CIS deductions once I use Making Tax Digital?', a: 'No. Contractors carry on deducting CIS and paying it to HMRC. The deductions still count towards your tax and National Insurance bill.' },
  { q: 'Will I get my CIS refund every quarter?', a: 'No. A quarterly update does not trigger a refund. HMRC works out what you owe after your tax return for the year, takes off the CIS already deducted and repays any difference.' },
  { q: 'I work through my own limited company. Does this apply to me?', a: 'Making Tax Digital for Income Tax is for sole traders and landlords. A limited company reclaims CIS through its payroll instead. If you also have self-employed or rental income of your own, check that income against the limits.' },
  { q: 'I have several contractors. Do I send an update for each?', a: 'No. If it is all one self-employed trade, add the income from every contractor together and send one update.' },
];

export default function CisPage() {
  const { dueQuarter } = getMtdStatus();
  return (
    <div className="flex flex-col min-h-screen" style={{ backgroundColor: '#FDFCF8', color: '#1C1208', fontFamily: 'var(--font-body), DM Sans, system-ui, sans-serif' }}>
      <SiteHeader />
      <main id="main-content" className="flex-grow w-full max-w-3xl mx-auto px-4 sm:px-6 py-10 sm:py-16">
        <h1 style={{ ...h2, fontSize: 'clamp(1.75rem, 5vw, 2.6rem)', lineHeight: 1.15, letterSpacing: '-0.02em', marginBottom: '1rem' }}>Making Tax Digital for CIS subcontractors</h1>
        <p className="text-base sm:text-lg" style={p}>
          If you are self-employed in construction and were paid over £50,000 <strong style={{ color: '#1C1208' }}>before CIS deductions</strong> in 2024/25, you now send HMRC an update four times a year.
          {dueQuarter && <> The next one is due by <strong style={{ color: '#1C1208' }}>{dueQuarter.deadlineLabel}</strong>.</>}
        </p>
        <div className="mt-8"><StartFreeCard placement="cis" /></div>

        <h2 className="mt-12 mb-3" style={h2}>Use your pay before deductions</h2>
        <p style={p}>HMRC compares your income before expenses with the limit. Your income is the full amount on your invoices, before the contractor takes off 20% or 30%. The money in your bank is a smaller figure, so do not use it to check.</p>
        <div className="overflow-x-auto mt-4">
          <table className="w-full text-sm" style={{ borderCollapse: 'collapse' }}>
            <caption className="text-left pb-2" style={{ color: '#6B6256' }}>Example for one tax year</caption>
            <tbody>{example.map(([a, b]) => <tr key={a} style={{ borderBottom: '1px solid #E8E2DA', color: '#4A4035' }}><th scope="row" className="text-left font-medium py-3 pr-4">{a}</th><td className="py-3 text-right">{b}</td></tr>)}</tbody>
          </table>
        </div>
        <p className="mt-3" style={p}>This subcontractor is over the £50,000 limit, even though £41,600 reached their bank.</p>

        <h2 className="mt-12 mb-3" style={h2}>When it starts for you</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-sm" style={{ borderCollapse: 'collapse' }}>
            <thead><tr style={{ borderBottom: '1.5px solid #DDD5C8', color: '#6B6256' }}><th scope="col" className="text-left py-2.5 pr-4">Pay before CIS and expenses</th><th scope="col" className="text-left py-2.5">You start on</th></tr></thead>
            <tbody>{starts.map(([a, b]) => <tr key={a} style={{ borderBottom: '1px solid #E8E2DA', color: '#4A4035' }}><td className="py-3 pr-4">{a}</td><td className="py-3">{b}</td></tr>)}</tbody>
          </table>
        </div>
        <p className="mt-3" style={p}>Add any rental income you have. Wages from a job do not count.</p>

        <h2 className="mt-12 mb-3" style={h2}>What to put in a quarterly update</h2>
        <ul className="space-y-2" style={{ ...p, listStyle: 'disc', paddingLeft: '1.25rem' }}>
          <li><strong style={{ color: '#1C1208' }}>Income:</strong> your full pay before CIS was taken off</li>
          <li><strong style={{ color: '#1C1208' }}>Expenses:</strong> materials, tools, van costs or mileage, insurance and other business costs</li>
          <li><strong style={{ color: '#1C1208' }}>Not an expense:</strong> the CIS deduction. It is tax you have already paid</li>
        </ul>
        <p className="mt-3" style={p}>Importing a bank statement? It shows the amount after CIS. Change each payment to the full figure on the contractor’s deduction statement.</p>

        <h2 className="mt-12 mb-3" style={h2}>Keep every deduction statement</h2>
        <p style={p}>Your contractor must give you a statement for each month they take money off. Keep them all. You need them to check that HMRC has counted every deduction when you finish your tax return.</p>

        <h2 className="mt-12 mb-3" style={h2}>What MTD Buddy does for you</h2>
        <p style={p}>You can send your quarterly updates free. Viewing and correcting CIS deductions for the year-end return is not available yet. The first Making Tax Digital returns, for 2026/27, are due by 31 January 2028.</p>
        <p className="mt-3" style={p}>Using your own van? <Link href="/mileage-allowance-calculator" style={{ ...link, fontWeight: 600 }}>Work out your mileage at the 55p rate</Link>.</p>

        <FaqSection faqs={faqs} pageUrl={CANONICAL} heading="Common questions" />
        <p className="mt-10 text-sm" style={{ color: '#6B6256', lineHeight: 1.6 }}>
          Sources: GOV.UK, <a href="https://www.gov.uk/what-you-must-do-as-a-cis-subcontractor/pay-tax-and-claim-back-deductions" target="_blank" rel="noopener noreferrer" style={link}>what you must do as a CIS subcontractor</a> and <a href="https://www.gov.uk/guidance/work-out-your-qualifying-income-for-making-tax-digital-for-income-tax" target="_blank" rel="noopener noreferrer" style={link}>work out your qualifying income</a>. General information, not tax advice.
        </p>
      </main>
      <SiteFooter />
    </div>
  );
}
