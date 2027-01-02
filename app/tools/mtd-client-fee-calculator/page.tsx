import { SITE_CARD } from '@/lib/og-card';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { pageTitle } from '@/lib/seo-meta';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';
import TrackedCta from '@/components/TrackedCta';
import FaqSection, { type Faq } from '@/components/FaqSection';
import { FIRM_FREE_CLIENTS, FIRM_PRICE_PER_CLIENT } from '@/lib/pricing';
import FeeCalculator from './FeeCalculator';
import ClientSorter from './ClientSorter';

// "What should I charge clients for MTD?" for accountants and bookkeepers (E-261225-04).

const CANONICAL = 'https://mtdbuddy.com/tools/mtd-client-fee-calculator';
const h2 = { fontFamily: 'var(--font-display), Playfair Display, Georgia, serif', fontSize: '1.5rem', fontWeight: 700 } as const;

export const metadata: Metadata = {
  title: pageTitle('What to Charge Clients for MTD: Fee Calculator'),
  description: 'For accountants and bookkeepers. Work out a monthly fee for Making Tax Digital clients from your own time, hourly cost and software. Free, no signup.',
  alternates: { canonical: CANONICAL },
  openGraph: { images: SITE_CARD, type: 'website', url: CANONICAL, title: 'What to charge clients for MTD', description: 'Work out a monthly fee from your own time and costs.' },
};

const faqs: Faq[] = [
  { q: 'How many times a year do I file for an MTD client?', a: 'Five for most clients with one business: four quarterly updates and one tax return after the year ends. A client with both self-employment and property income has a separate quarterly update for each.' },
  { q: 'Should I charge monthly or per update?', a: 'Either works. A monthly fee spreads the cost for the client and pays you for the chasing between updates. A fee per update is easier to explain to a client who does their own records.' },
  { q: 'What takes the most time?', a: 'Time each step for two or three clients and use your own figures. If getting records from clients takes longer than filing, put that time in the emails and chasing box.' },
];

export default function FeeCalculatorPage() {
  return (
    <div className="flex flex-col min-h-screen" style={{ backgroundColor: '#FDFCF8', color: '#1C1208', fontFamily: 'var(--font-body), DM Sans, system-ui, sans-serif' }}>
      <SiteHeader />
      <main id="main-content" className="flex-grow w-full max-w-3xl mx-auto px-4 sm:px-6 py-10 sm:py-16">
        <h1 style={{ ...h2, fontSize: 'clamp(1.75rem, 5vw, 2.6rem)', lineHeight: 1.15, letterSpacing: '-0.02em', marginBottom: '1rem' }}>What should you charge clients for MTD?</h1>
        <p className="text-base sm:text-lg mb-8" style={{ color: '#4A4035', lineHeight: 1.65 }}>
          For accountants and bookkeepers. One tax return a year becomes four updates and a return. Put in your own time and costs to see the fee that covers them.
        </p>
        <FeeCalculator />
        <ClientSorter />
        <section className="mt-10 p-5 sm:p-6 rounded-2xl flex flex-col sm:flex-row sm:items-center gap-4" style={{ backgroundColor: '#F0EBE1' }}>
          <div className="flex-1">
            <h2 className="font-semibold mb-1">Keep the software cost low</h2>
            <p className="text-sm" style={{ color: '#4A4035', lineHeight: 1.6 }}>MTD Buddy is free for your first {FIRM_FREE_CLIENTS} clients, then £{FIRM_PRICE_PER_CLIENT} per client per month plus VAT.</p>
          </div>
          <TrackedCta href="/for-accountants?utm_source=fee-calculator&utm_medium=site&utm_campaign=exp-e-261225-04" placement="fee_calculator_firm" className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full text-sm font-semibold" style={{ backgroundColor: '#1C1208', color: '#FDFCF8', minHeight: '44px' }}>
            See how it works <ArrowRight size={16} aria-hidden />
          </TrackedCta>
        </section>
        <FaqSection faqs={faqs} pageUrl={CANONICAL} heading="Common questions" />
        <p className="mt-10 text-sm" style={{ color: '#4A4035' }}>
          Next: <Link href="/tools/mtd-client-letter" style={{ color: '#A04E1C', fontWeight: 600 }}>write your clients a letter about MTD</Link>.
        </p>
      </main>
      <SiteFooter />
    </div>
  );
}
