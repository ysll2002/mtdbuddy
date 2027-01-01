import { SITE_CARD } from '@/lib/og-card';
import type { Metadata } from 'next';
import { pageTitle } from '@/lib/seo-meta';
import Link from 'next/link';
import SiteHeader from '@/components/SiteHeader';
import { Check, X, ArrowRight } from 'lucide-react';
import { auth } from '@/auth';
import SiteFooter from '@/components/SiteFooter';
import TrackedCta from '@/components/TrackedCta';

// Landlords and Making Tax Digital: what MTD Buddy files for them.
// UK property quarterly updates and year-end went live on 16 December 2026
// (PR #205). Foreign property is year-end only, so quarterly updates for it are
// listed as not covered. HMRC's Terms of Use ask for an accurate description of
// the product: keep this page in step with what production can send.

const GOV_UK_FIND_SOFTWARE = 'https://www.gov.uk/guidance/find-software-thats-compatible-with-making-tax-digital-for-income-tax';

export const metadata: Metadata = {
  title: pageTitle('Free MTD Software for Landlords — UK Property Updates'),
  description: 'Send your UK property quarterly updates to HMRC free. MTD Buddy is HMRC recognised software for landlords: type in your rent and costs, send your update, then your year-end declaration.',
  alternates: { canonical: 'https://mtdbuddy.com/landlord-tax-software' },
  openGraph: {
    images: SITE_CARD,
    title: 'Free MTD Software for Landlords',
    description: 'Send your UK property quarterly updates to HMRC, free. No subscription, no card.',
    url: 'https://mtdbuddy.com/landlord-tax-software',
    type: 'article',
    locale: 'en_GB',
    siteName: 'MTD Buddy',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Free MTD Software for Landlords',
    description: 'Send your UK property quarterly updates to HMRC, free. No subscription, no card.',
  },
};

const display = 'var(--font-display), Playfair Display, Georgia, serif';

const covers: { text: string; yes: boolean }[] = [
  { text: 'Quarterly updates for UK property income', yes: true },
  { text: 'Quarterly updates for self-employment, if you also run a business or freelance', yes: true },
  { text: 'The year-end final declaration for 2026/27, once the tax year ends on 5 April 2027', yes: true },
  { text: 'MTD VAT returns, if you are VAT-registered', yes: true },
  { text: 'Keeping records of your rent and costs, typed in by type of income or expense', yes: true },
  { text: 'Quarterly updates for property outside the UK', yes: false },
  { text: 'The older SA100 / SA105 return for 2025/26 (use HMRC\'s online service)', yes: false },
  { text: 'CT600 Corporation Tax or company accounts for a buy-to-let limited company', yes: false },
  { text: 'Capital Gains Tax on selling a property', yes: false },
];

export default async function LandlordTaxSoftware() {
  const session = await auth();
  const ctaHref = session ? '/dashboard' : '/register';

  const faqItems = [
    {
      q: 'When does MTD ITSA apply to landlords?',
      a: 'From 6 April 2026, landlords whose qualifying income (gross property income plus any self-employment income) exceeds £50,000 must keep digital records and send quarterly updates to HMRC through compatible software. The threshold drops to £30,000 from 6 April 2027 and £20,000 from 6 April 2028.',
    },
    {
      q: 'Can MTD Buddy file my property income?',
      a: 'Yes, for UK property. Type in your rent and costs, check the totals, and MTD Buddy sends the quarterly update to HMRC. It is free for individuals. Uploading a bank statement works for self-employment, but not for property yet. Quarterly updates for property outside the UK are not supported.',
    },
    {
      q: 'I am a landlord and also self-employed. Can I use MTD Buddy?',
      a: 'Yes. HMRC treats them as two separate updates, one for your self-employment and one for your UK property. MTD Buddy shows both on your dashboard with their deadlines and sends each one.',
    },
    {
      q: 'I hold my property in a limited company. Can I use MTD Buddy?',
      a: 'Only for VAT, if the company is VAT-registered. MTD Buddy does not file CT600 Corporation Tax or prepare company accounts.',
    },
    {
      q: 'I own the property jointly. What do I report?',
      a: 'Your own share of the rent and costs. Each owner who is in Making Tax Digital sends their own updates from their own account. See mtdbuddy.com/mtd-jointly-owned-property for the simpler rules for joint owners.',
    },
  ];

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: 'Free MTD software for landlords',
    description: 'How UK landlords can send Making Tax Digital quarterly updates to HMRC free with MTD Buddy.',
    author: { '@type': 'Organization', name: 'MTD Buddy' },
    publisher: { '@type': 'Organization', name: 'Finance Panda Limited' },
    mainEntityOfPage: 'https://mtdbuddy.com/landlord-tax-software',
  };

  const jsonLdFaq = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqItems.map(({ q, a }) => ({
      '@type': 'Question',
      name: q,
      acceptedAnswer: { '@type': 'Answer', text: a },
    })),
  };

  return (
    <div className="flex flex-col min-h-screen" style={{ backgroundColor: '#FDFCF8', color: '#1C1208', fontFamily: 'var(--font-body), DM Sans, system-ui, sans-serif' }}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLdFaq) }} />

      <SiteHeader />

      <main id="main-content" className="flex-grow">

        {/* ── Hero ── */}
        <section className="pt-12 sm:pt-16 pb-10 sm:pb-14">
          <div className="max-w-4xl mx-auto px-4 sm:px-6">
            <h1 style={{ fontFamily: display, fontSize: 'clamp(2rem, 5vw, 3.25rem)', fontWeight: 700, lineHeight: 1.15, letterSpacing: '-0.02em', marginBottom: '1.25rem' }}>
              Making Tax Digital for landlords.<br />
              <em style={{ color: '#A04E1C', fontStyle: 'italic' }}>Send your property updates free.</em>
            </h1>
            <p className="text-base sm:text-xl leading-relaxed mb-6" style={{ color: '#4A4035', maxWidth: '680px' }}>
              MTD Buddy is HMRC recognised software. Type in your rent and costs, check the totals, and send your UK property quarterly update to HMRC. No subscription and no card.
            </p>
            <div className="flex items-center gap-3 flex-wrap">
              <TrackedCta href={ctaHref} placement="landlord_hero" className="inline-flex items-center gap-2 px-6 py-3 rounded-full font-medium text-sm" style={{ backgroundColor: '#A04E1C', color: '#FDFCF8' }}>
                Create a free account <ArrowRight size={16} aria-hidden />
              </TrackedCta>
              <Link href="/mtd-deadline-checker" className="inline-block px-6 py-3 rounded-full font-medium text-sm" style={{ backgroundColor: '#FDFCF8', color: '#1C1208', border: '1.5px solid #DDD5C8' }}>
                Check my deadlines
              </Link>
            </div>
          </div>
        </section>

        {/* ── MTD context ── */}
        <section className="py-12 sm:py-14" style={{ backgroundColor: '#F0EBE1' }}>
          <div className="max-w-4xl mx-auto px-4 sm:px-6">
            <h2 style={{ fontFamily: display, fontSize: 'clamp(1.5rem, 3.5vw, 2rem)', fontWeight: 700, marginBottom: '1.25rem' }}>
              Making Tax Digital has applied to landlords since April 2026
            </h2>
            <p className="text-base leading-relaxed mb-6" style={{ color: '#4A4035', maxWidth: '680px' }}>
              Making Tax Digital for Income Tax requires UK landlords and sole traders above the income threshold to keep digital records, send quarterly income and expense updates to HMRC, and make a final declaration after the tax year — all through HMRC-compatible software.
            </p>
            <div className="grid sm:grid-cols-3 gap-4">
              {[
                { label: 'April 2026', title: 'MTD ITSA: £50k+', body: 'Quarterly updates mandatory for landlords and sole traders with qualifying income over £50,000.' },
                { label: 'April 2027', title: 'MTD ITSA: £30k+', body: 'The threshold drops to £30,000.' },
                { label: 'April 2028', title: 'MTD ITSA: £20k+', body: 'The threshold drops to £20,000.' },
              ].map(item => (
                <div key={item.label} className="p-5 rounded-2xl" style={{ backgroundColor: '#FFFFFF', border: '1px solid #DDD5C8' }}>
                  <p className="text-xs font-semibold uppercase tracking-wider mb-2" style={{ color: '#A04E1C' }}>{item.label}</p>
                  <p className="font-semibold mb-1" style={{ color: '#1C1208' }}>{item.title}</p>
                  <p className="text-sm" style={{ color: '#4A4035' }}>{item.body}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── What MTD Buddy covers ── */}
        <section className="py-16 sm:py-20">
          <div className="max-w-3xl mx-auto px-4 sm:px-6">
            <h2 style={{ fontFamily: display, fontSize: 'clamp(1.75rem, 4vw, 2.5rem)', fontWeight: 700, marginBottom: '1.5rem' }}>
              What MTD Buddy does for landlords today
            </h2>
            <ul className="space-y-3" style={{ listStyle: 'none', padding: 0 }}>
              {covers.map(c => (
                <li key={c.text} className="flex gap-3 text-sm sm:text-base" style={{ color: '#1C1208' }}>
                  {c.yes
                    ? <Check size={20} color="#4B6A4E" strokeWidth={2.5} className="flex-shrink-0 mt-0.5" aria-hidden />
                    : <X size={20} color="#C46262" strokeWidth={2.5} className="flex-shrink-0 mt-0.5" aria-hidden />}
                  <span><span className="sr-only">{c.yes ? 'Covered: ' : 'Not covered: '}</span>{c.text}</span>
                </li>
              ))}
            </ul>
            <p className="text-sm mt-6" style={{ color: '#4A4035' }}>
              You need to be signed up for Making Tax Digital for Income Tax with HMRC first. For anything marked not covered, HMRC lists{' '}
              <a href={GOV_UK_FIND_SOFTWARE} rel="noopener" style={{ color: '#A04E1C', fontWeight: 600 }}>other compatible software on GOV.UK</a>.
            </p>
          </div>
        </section>

        {/* ── FAQ ── */}
        <section className="py-16 sm:py-20" style={{ backgroundColor: '#F0EBE1' }}>
          <div className="max-w-3xl mx-auto px-4 sm:px-6">
            <h2 style={{ fontFamily: display, fontSize: 'clamp(1.5rem, 3vw, 2rem)', fontWeight: 700, marginBottom: '1.5rem' }}>
              Landlords and MTD — frequently asked questions
            </h2>
            <div style={{ borderTop: '1px solid #DDD5C8' }}>
              {faqItems.map((item) => (
                <details key={item.q} className="group py-4" style={{ borderBottom: '1px solid #DDD5C8' }}>
                  <summary className="flex justify-between items-center cursor-pointer list-none font-semibold text-sm" style={{ color: '#1C1208' }}>
                    {item.q}
                    <span style={{ color: '#A04E1C', fontSize: '1.25rem', lineHeight: 1, flexShrink: 0, marginLeft: '1rem' }}>+</span>
                  </summary>
                  <p className="mt-3 text-sm leading-relaxed" style={{ color: '#4A4035' }}>{item.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

      </main>

      <SiteFooter />
    </div>
  );
}
