import { SITE_CARD } from '@/lib/og-card';
import type { Metadata } from 'next';
import { ArrowRight } from 'lucide-react';
import { pageTitle } from '@/lib/seo-meta';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';
import TrackedCta from '@/components/TrackedCta';
import { getMtdStatus } from '@/lib/mtd-status';
import { FIRM_FREE_CLIENTS } from '@/lib/pricing';
import ClientLetter from './ClientLetter';

// Free letter template for accountants and bookkeepers (E-261224-03).

export const revalidate = 3600;

const CANONICAL = 'https://mtdbuddy.com/tools/mtd-client-letter';

export const metadata: Metadata = {
  title: pageTitle('MTD Client and Engagement Letter Templates'),
  description: 'Free Making Tax Digital letter for your clients, and wording for your engagement letter. Add your firm’s name and copy it. Dates are filled in.',
  alternates: { canonical: CANONICAL },
  openGraph: { images: SITE_CARD, type: 'website', url: CANONICAL, title: 'MTD client letter template', description: 'A Making Tax Digital letter for your clients, with the dates filled in.' },
};

export default function ClientLetterPage() {
  const { dueQuarter } = getMtdStatus();
  return (
    <div className="flex flex-col min-h-screen" style={{ backgroundColor: '#FDFCF8', color: '#1C1208', fontFamily: 'var(--font-body), DM Sans, system-ui, sans-serif' }}>
      <SiteHeader />
      <main id="main-content" className="flex-grow w-full max-w-5xl mx-auto px-4 sm:px-6 py-10 sm:py-16">
        <h1 style={{ fontFamily: 'var(--font-display), Playfair Display, Georgia, serif', fontSize: 'clamp(1.75rem, 5vw, 2.6rem)', fontWeight: 700, lineHeight: 1.15, marginBottom: '1rem' }}>
          Making Tax Digital client letter and engagement letter wording
        </h1>
        <p className="text-base sm:text-lg mb-8" style={{ color: '#4A4035', lineHeight: 1.65, maxWidth: '42rem' }}>
          For accountants and bookkeepers. Choose a letter that tells a client about MTD, a reply for when HMRC writes to them, or wording to add to your engagement letter. Add your details, then copy it. What you type stays in your browser.
        </p>
        <ClientLetter nextPeriodEnd={dueQuarter ? dueQuarter.periodEnd.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }) : null} nextDeadline={dueQuarter?.deadlineLabel ?? null} />
        <section className="mt-14 p-5 sm:p-6 rounded-2xl flex flex-col sm:flex-row sm:items-center gap-4" style={{ backgroundColor: '#F0EBE1' }}>
          <div className="flex-1">
            <h2 className="font-semibold mb-1">Send the updates for them too</h2>
            <p className="text-sm" style={{ color: '#4A4035', lineHeight: 1.6 }}>MTD Buddy files quarterly updates for your self-employed clients. Your first {FIRM_FREE_CLIENTS} clients are free.</p>
          </div>
          <TrackedCta href="/for-accountants?utm_source=client-letter&utm_medium=site&utm_campaign=exp-e-261224-03" placement="client_letter_firm" className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full text-sm font-semibold" style={{ backgroundColor: '#1C1208', color: '#FDFCF8', minHeight: '44px' }}>
            See how it works <ArrowRight size={16} aria-hidden />
          </TrackedCta>
        </section>
        <p className="mt-8 text-sm" style={{ color: '#6B6256', lineHeight: 1.6 }}>
          Thresholds and dates are from <a href="https://www.gov.uk/guidance/find-out-if-and-when-you-need-to-use-making-tax-digital-for-income-tax" target="_blank" rel="noopener noreferrer" style={{ color: '#A04E1C' }}>GOV.UK</a>. Check the letter suits each client before you send it. The engagement letter wording is a starting point, not legal advice: check it against your professional body’s template.
        </p>
      </main>
      <SiteFooter />
    </div>
  );
}
