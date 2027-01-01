import { SITE_CARD } from '@/lib/og-card';
import type { Metadata } from 'next';
import { pageTitle } from '@/lib/seo-meta';
import Link from 'next/link';
import SiteHeader from '@/components/SiteHeader';
import TrackEvent from '@/components/TrackEvent';
import DeadlineScheduleForm from '@/components/DeadlineScheduleForm';
import SiteFooter from '@/components/SiteFooter';
import TrackedCta from '@/components/TrackedCta';
import { TOOLS } from '@/lib/tools';

const MORE_TOOLS = [
  { key: 'csv_check', href: '/mtd-spreadsheet-checker', name: 'Spreadsheet checker', note: 'See if your records have what Making Tax Digital asks for.' },
  { key: 'template', href: '/self-employed-spreadsheet-template', name: 'Income and expenses spreadsheet', note: 'A free template for sole traders.' },
  { key: 'mileage', href: '/mileage-allowance-calculator', name: 'Mileage calculator', note: 'Your claim at the 2026/27 rate of 55p a mile.' },
  { key: 'home_office', href: '/working-from-home-calculator', name: 'Working from home calculator', note: 'What you can claim at the flat rate.' },
  { key: 'exemption', href: '/mtd-exemption-checker', name: 'MTD exemption checker', note: 'Find out if you can stay out of Making Tax Digital.' },
  { key: 'ai_assistants', href: '/ai-assistants', name: 'Use these in Claude or ChatGPT', note: 'Add our tax tools to your AI assistant.' },
  { key: 'client_letter', href: '/tools/mtd-client-letter', name: 'Client and engagement letters for accountants', note: 'Tell clients about Making Tax Digital, and add it to your engagement letter.' },
  { key: 'client_fee', href: '/tools/mtd-client-fee-calculator', name: 'Client fee calculator for accountants', note: 'Work out what to charge for Making Tax Digital.' },
];

// A hub for the free calculators.
//
// Two jobs. For readers: one place that answers "is there a tool for this?".
// For search engines: the tools were otherwise three unconnected leaf pages
// reachable only from the nav, with nothing linking them to each other or
// grouping them as a set. A hub gives the cluster an entry point, gives each
// tool a second inbound internal link, and is itself a page that can rank for
// the generic "free UK tax calculator" queries that no single tool targets.

export const metadata: Metadata = {
  title: pageTitle('Free UK Tax Calculators & MTD Deadline Tools'),
  description:
    'Free tools for UK sole traders, landlords and small limited companies. Check whether you are in Making Tax Digital, work out a late filing penalty, and see what really leaves your account on 31 January. No signup, nothing stored.',
  keywords: [
    'free UK tax calculator',
    'self assessment calculator',
    'MTD tools',
    'tax deadline checker',
    'HMRC penalty calculator',
    'payments on account calculator',
    'tax tools for sole traders',
  ],
  alternates: { canonical: 'https://mtdbuddy.com/tools' },
  openGraph: {
    images: SITE_CARD,
    type: 'website',
    url: 'https://mtdbuddy.com/tools',
    title: 'Free UK Tax Calculators & Tools',
    description:
      'MTD deadline checker, late filing penalty calculator and payments on account calculator. Free, no signup.',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Free UK Tax Calculators & Tools',
    description: 'Three free calculators for UK sole traders, landlords and small companies.',
  },
};

export default function ToolsPage() {
  const jsonLdList = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: 'Free UK tax calculators and tools',
    itemListElement: TOOLS.map((t, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: t.name,
      url: `https://mtdbuddy.com${t.href}`,
    })),
  };

  const jsonLdBreadcrumb = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'MTD Buddy', item: 'https://mtdbuddy.com' },
      { '@type': 'ListItem', position: 2, name: 'Free tax tools', item: 'https://mtdbuddy.com/tools' },
    ],
  };

  return (
    <div
      className="min-h-screen flex flex-col"
      style={{ backgroundColor: '#F0EBE1', fontFamily: 'var(--font-body), DM Sans, system-ui, sans-serif' }}
    >
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLdList) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLdBreadcrumb) }} />
      <TrackEvent name="tools_hub_viewed" />

      <SiteHeader />

      <main id="main-content" className="flex-grow w-full max-w-4xl mx-auto px-4 sm:px-6 py-10 sm:py-16">
        <div
          className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-medium mb-4"
          style={{ backgroundColor: '#FDFCF8', color: '#A04E1C', border: '1px solid #A04E1C30' }}
        >
          Free · no signup · nothing stored
        </div>

        <h1
          style={{
            fontFamily: 'var(--font-display), Playfair Display, Georgia, serif',
            fontSize: 'clamp(1.9rem, 6vw, 2.75rem)',
            fontWeight: 700,
            color: '#1C1208',
            lineHeight: 1.12,
            letterSpacing: '-0.02em',
            marginBottom: '1rem',
          }}
        >
          Free tax tools
        </h1>

        <p className="text-sm sm:text-base leading-relaxed mb-10" style={{ color: '#4A4035', maxWidth: 640 }}>
          Three questions UK sole traders, landlords and small company directors ask every year, each
          answered in under a minute. No account, no email gate, and nothing you type is saved.
        </p>

        <ul className="list-none p-0 m-0 grid grid-cols-1 md:grid-cols-3 gap-4">
          {TOOLS.map(tool => (
            <li key={tool.href}>
              <Link
                href={tool.href}
                className="flex flex-col h-full rounded-2xl p-5 sm:p-6 transition-all"
                style={{ backgroundColor: '#FDFCF8', border: '1px solid #DDD5C8', textDecoration: 'none' }}
              >
                <span className="text-xs font-medium mb-3" style={{ color: '#A04E1C' }}>
                  {tool.for}
                </span>
                <span
                  className="block mb-2"
                  style={{
                    fontFamily: 'var(--font-display), Playfair Display, Georgia, serif',
                    fontSize: '1.15rem',
                    fontWeight: 700,
                    color: '#1C1208',
                    lineHeight: 1.25,
                  }}
                >
                  {tool.question}
                </span>
                <span className="block text-sm leading-relaxed flex-grow" style={{ color: '#4A4035' }}>
                  {tool.blurb}
                </span>
                <span className="block text-sm font-semibold mt-4" style={{ color: '#A04E1C' }}>
                  Open the {tool.name} →
                </span>
              </Link>
            </li>
          ))}
        </ul>

        {/* Newer tools, moved up from a paragraph near the foot (E-261228-10). */}
        <h2 className="mt-10 mb-3 font-semibold" style={{ color: '#1C1208' }}>More free tools</h2>
        <ul className="list-none p-0 m-0 grid grid-cols-1 sm:grid-cols-2 gap-3">
          {MORE_TOOLS.map(t => (
            <li key={t.href}>
              <TrackedCta href={t.href} placement={`tools_hub_${t.key}`} className="block h-full rounded-2xl p-4" style={{ backgroundColor: '#FDFCF8', border: '1px solid #DDD5C8', textDecoration: 'none' }}>
                <span className="block text-sm font-semibold" style={{ color: '#A04E1C' }}>{t.name}</span>
                <span className="block text-sm mt-1" style={{ color: '#4A4035', lineHeight: 1.55 }}>{t.note}</span>
              </TrackedCta>
            </li>
          ))}
        </ul>

        {/* ── For the other audience ──
            Everything above is addressed to someone who owes tax. This is
            addressed to someone who writes for people who do, and it is on the
            hub rather than only in the footer because an adviser who has come
            looking for "a tax tool" is exactly the reader who would take one
            away and put it on their own site. */}
        <Link
          href="/tools/embed"
          className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 rounded-2xl p-5 sm:p-6 mt-4"
          style={{ backgroundColor: '#F5E4D8', border: '1px solid #A04E1C40', textDecoration: 'none' }}
        >
          <span className="block">
            <span className="block text-xs font-medium mb-1" style={{ color: '#A04E1C' }}>
              Accountants, bookkeepers and advisers
            </span>
            <span className="block text-sm sm:text-base font-semibold" style={{ color: '#1C1208' }}>
              Put the next MTD deadline on your own website — free
            </span>
            <span className="block text-sm mt-1" style={{ color: '#4A4035' }}>
              One line of HTML. It updates itself every quarter, so you never edit the date again.
            </span>
          </span>
          <span className="text-sm font-semibold whitespace-nowrap" style={{ color: '#A04E1C' }}>
            Get the widget →
          </span>
        </Link>

        {/* ── Why they are free ── */}
        <section className="mt-14">
          <h2
            style={{
              fontFamily: 'var(--font-display), Playfair Display, Georgia, serif',
              fontSize: 'clamp(1.3rem, 4vw, 1.75rem)',
              fontWeight: 700,
              color: '#1C1208',
              marginBottom: '1rem',
            }}
          >
            Why these are free, and what else is
          </h2>
          <div className="text-sm sm:text-base leading-relaxed space-y-4" style={{ color: '#4A4035', maxWidth: 680 }}>
            <p>
              The tools answer questions; they do not file anything. Every one of them runs entirely
              in your browser — no figure you enter is sent to us or stored anywhere, which is why we
              can offer them without an account.
            </p>
            <p>
              The rest of MTD Buddy — the filing itself — is free as well. No subscription, no
              per-filing fee. HMRC granted our production access on 11 November 2026 for MTD ITSA
              quarterly updates, Self Assessment and VAT returns, so those are open. Corporation
              Tax (CT600) is not something we can file.
            </p>
            <p>
              If the tools are useful, the most helpful thing you can do is{' '}
              <Link href="/tax-tips" style={{ color: '#A04E1C', textDecoration: 'underline' }}>
                read the guides
              </Link>{' '}
              or leave your email below for a reminder before each MTD deadline.
            </p>
          </div>

        </section>

        <section className="mt-12" id="notify">
          <DeadlineScheduleForm source="tools" />
        </section>

        <p className="text-xs leading-relaxed mt-12" style={{ color: '#6B6256' }}>
          These tools give general information about HMRC&apos;s published rules. They are not tax
          advice and do not account for individual circumstances. See{' '}
          <Link href="/trust" style={{ color: '#6B6256', textDecoration: 'underline' }}>
            where MTD Buddy stands with HMRC
          </Link>
          .
        </p>
      </main>
      <SiteFooter />
    </div>
  );
}
