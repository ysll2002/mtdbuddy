import { SITE_CARD } from '@/lib/og-card';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { pageTitle } from '@/lib/seo-meta';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';
import TrackedCta from '@/components/TrackedCta';
import TrackedAnchor from '@/components/TrackedAnchor';
import FaqSection, { type Faq } from '@/components/FaqSection';
import { getMtdStatus } from '@/lib/mtd-status';
import { FIRM_FREE_CLIENTS, FIRM_PRICE_PER_CLIENT, firmMonthlyCost } from '@/lib/pricing';

// For bookkeepers, who usually act as a "supporting agent" (E-261226-08).
// Only list what an agent account can do in production; see app/for-accountants.

export const revalidate = 3600;

const CANONICAL = 'https://mtdbuddy.com/mtd-software-for-bookkeepers';
const REGISTER = '/agent/register?utm_source=bookkeepers&utm_medium=site&utm_campaign=exp-e-261226-08';
const QUOTE = 'mailto:hello@mtdbuddy.com?subject=MTD%20Buddy%20quote%20for%20our%20firm&body=Firm%20name%3A%0ANumber%20of%20MTD%20clients%3A%0ASoftware%20you%20use%20now%3A';
const link = { color: '#A04E1C' } as const;
const h2 = { fontFamily: 'var(--font-display), Playfair Display, Georgia, serif', fontSize: '1.5rem', fontWeight: 700 } as const;
const p = { color: '#4A4035', lineHeight: 1.7 } as const;

export const metadata: Metadata = {
  title: pageTitle('MTD Software for Bookkeepers: Prices by Client'),
  description: `Send Making Tax Digital quarterly updates for your bookkeeping clients. First ${FIRM_FREE_CLIENTS} clients free, then £${FIRM_PRICE_PER_CLIENT} per client per month plus VAT. HMRC recognised.`,
  alternates: { canonical: CANONICAL },
  openGraph: { images: SITE_CARD, type: 'website', url: CANONICAL, title: 'MTD software for bookkeepers', description: `First ${FIRM_FREE_CLIENTS} clients free, then £${FIRM_PRICE_PER_CLIENT} per client per month plus VAT.` },
};

const sizes = [5, 10, 20, 50];

const faqs: Faq[] = [
  { q: 'Can I send updates if the client already has an accountant?', a: 'Yes. A client can have one main agent and any number of supporting agents. As a supporting agent you can send the quarterly updates, and the accountant stays the main agent and finishes the tax return.' },
  { q: 'What do I need before I start?', a: 'An HMRC agent services account and its Agent Reference Number. Each client then approves you on GOV.UK.' },
  { q: 'Which clients count towards the price?', a: 'Only clients who have approved you through MTD Buddy. Clients you have added but who have not approved you yet do not count.' },
  { q: 'Do my clients need to sign up for MTD Buddy?', a: 'No. They only approve your request on GOV.UK with their own sign-in.' },
  { q: 'Can I send updates for landlords?', a: 'Not yet from an agent account. You can send quarterly updates for self-employed clients. Landlords can send their own property updates with a free personal account.' },
];

export default function BookkeepersPage() {
  const { dueQuarter } = getMtdStatus();
  return (
    <div className="flex flex-col min-h-screen" style={{ backgroundColor: '#FDFCF8', color: '#1C1208', fontFamily: 'var(--font-body), DM Sans, system-ui, sans-serif' }}>
      <SiteHeader />
      <main id="main-content" className="flex-grow w-full max-w-3xl mx-auto px-4 sm:px-6 py-10 sm:py-16">
        <h1 style={{ ...h2, fontSize: 'clamp(1.75rem, 5vw, 2.6rem)', lineHeight: 1.15, letterSpacing: '-0.02em', marginBottom: '1rem' }}>MTD software for bookkeepers</h1>
        <p className="text-base sm:text-lg" style={p}>
          Send Making Tax Digital quarterly updates for your self-employed clients. Your first {FIRM_FREE_CLIENTS} clients are free.
          {dueQuarter && <> The next updates are due by <strong style={{ color: '#1C1208' }}>{dueQuarter.deadlineLabel}</strong>.</>}
        </p>
        <p className="mt-3" style={p}>On 30 December 2026 HMRC accepted a quarterly update that a sole trader sent through MTD Buddy.</p>
        <div className="flex items-center gap-3 flex-wrap mt-6">
          <TrackedCta href={REGISTER} placement="bookkeepers_top" className="inline-flex items-center gap-2 px-6 py-3 rounded-full text-sm font-semibold" style={{ backgroundColor: '#A04E1C', color: '#FDFCF8', minHeight: '44px' }}>
            Register your firm <ArrowRight size={16} aria-hidden />
          </TrackedCta>
          <TrackedCta href="/for-accountants/demo" placement="bookkeepers_demo" className="inline-flex items-center px-6 py-3 rounded-full text-sm font-medium" style={{ border: '1.5px solid #1C1208', color: '#1C1208', minHeight: '44px' }}>
            See the dashboard
          </TrackedCta>
        </div>

        <h2 className="mt-12 mb-3" style={h2}>What you would pay</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-sm" style={{ borderCollapse: 'collapse' }}>
            <thead><tr style={{ borderBottom: '1.5px solid #DDD5C8', color: '#6B6256' }}><th scope="col" className="text-left py-2.5 pr-4">Clients</th><th scope="col" className="text-left py-2.5 pr-4">A month, plus VAT</th><th scope="col" className="text-left py-2.5">Average per client</th></tr></thead>
            <tbody>{sizes.map(n => (
              <tr key={n} style={{ borderBottom: '1px solid #E8E2DA', color: '#4A4035' }}><td className="py-3 pr-4">{n}</td><td className="py-3 pr-4 font-semibold" style={{ color: '#1C1208' }}>£{firmMonthlyCost(n)}</td><td className="py-3">£{(firmMonthlyCost(n) / n).toFixed(2)}</td></tr>
            ))}</tbody>
          </table>
        </div>
        <p className="mt-3" style={p}>
          No setup fee and no fee per update. More than 50 clients? <TrackedAnchor href={QUOTE} placement="firm_quote_bookkeepers" exp="E-261226-09" className="underline font-semibold" style={{ color: '#A04E1C' }}>Email us for a quote</TrackedAnchor>.
        </p>

        <h2 className="mt-12 mb-3" style={h2}>Working alongside an accountant</h2>
        <p style={p}>HMRC lets a client have more than one agent. You can be the supporting agent who sends the quarterly updates, while their accountant is the main agent who sends the tax return. You choose main or supporting for each client when you add them.</p>
        <p className="mt-3" style={p}>If you and another agent both work on the same business, agree who sends the update. HMRC wants one combined update for each business.</p>

        <h2 className="mt-12 mb-3" style={h2}>Each quarter</h2>
        <ol className="space-y-2" style={{ ...p, listStyle: 'decimal', paddingLeft: '1.25rem' }}>
          <li>See which clients have an update due, with dates from HMRC.</li>
          <li>Upload the client’s bank statement as a CSV file, or type in the figures.</li>
          <li>Check the totals and send the update to HMRC.</li>
        </ol>
        <p className="mt-3" style={p}>It is not full bookkeeping software. There are no invoices, payroll or bank feeds.</p>

        <FaqSection faqs={faqs} pageUrl={CANONICAL} heading="Questions from bookkeepers" />
        <p className="mt-8" style={p}>
          Free for your practice: <Link href="/tools/mtd-client-letter" style={link}>a client letter about MTD</Link> and <Link href="/tools/mtd-client-fee-calculator" style={link}>a calculator for your own fees</Link>.
        </p>
        <p className="mt-10 text-sm" style={{ color: '#6B6256', lineHeight: 1.6 }}>
          Source: <a href="https://www.gov.uk/guidance/choose-agents-for-making-tax-digital-for-income-tax" target="_blank" rel="noopener noreferrer" style={link}>GOV.UK, choose agents for Making Tax Digital for Income Tax</a>.
        </p>
      </main>
      <SiteFooter />
    </div>
  );
}
