import { SITE_CARD } from '@/lib/og-card';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, Check, X } from 'lucide-react';
import { pageTitle } from '@/lib/seo-meta';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';
import TrackedCta from '@/components/TrackedCta';
import TrackedAnchor from '@/components/TrackedAnchor';
import FaqSection, { type Faq } from '@/components/FaqSection';
import { FIRM_FREE_CLIENTS, FIRM_PRICE_PER_CLIENT } from '@/lib/pricing';
import FirmCostCalculator from './FirmCostCalculator';
import AnnualInterest from './AnnualInterest';
import FirmAddonInterest from './FirmAddonInterest';

// The page an accounting firm lands on (E-261222-07). Until 2026-12-22 "For
// agents" in the header went straight to a sign-in form, which 7 visitors a
// week opened and none signed up from. List only what an agent account can do
// in production: see app/dashboard/agent and lib/agent.ts.

const CANONICAL = 'https://mtdbuddy.com/for-accountants';
const REGISTER = '/agent/register?utm_source=for-accountants&utm_medium=site&utm_campaign=exp-e-261222-07';

export const metadata: Metadata = {
  title: pageTitle('MTD Software for Accountants and Bookkeepers'),
  description: `File Making Tax Digital quarterly updates and VAT returns for your clients from one dashboard. First ${FIRM_FREE_CLIENTS} clients free, then £${FIRM_PRICE_PER_CLIENT} per client per month plus VAT.`,
  alternates: { canonical: CANONICAL },
  openGraph: {
    images: SITE_CARD,
    title: 'MTD Software for Accountants and Bookkeepers',
    description: `First ${FIRM_FREE_CLIENTS} clients free, then £${FIRM_PRICE_PER_CLIENT} per client per month plus VAT.`,
    url: CANONICAL,
    type: 'website',
    locale: 'en_GB',
    siteName: 'MTD Buddy',
  },
};

const display = 'var(--font-display), Playfair Display, Georgia, serif';

const steps = [
  { title: 'Sign in as an agent', body: 'Enter your Agent Reference Number, then sign in on GOV.UK with the Government Gateway for your agent services account.' },
  { title: 'Add a client', body: 'Enter their National Insurance number and postcode, or their VAT number. You get an HMRC link to send them, and they approve you on GOV.UK.' },
  { title: 'File from their records', body: 'Upload the client’s bank statement as a CSV or type in the figures. Check the totals and send the update to HMRC.' },
];

const covers: { text: string; yes: boolean }[] = [
  { text: 'Quarterly updates for self-employed clients', yes: true },
  { text: 'MTD VAT returns, including for limited companies', yes: true },
  { text: 'Each client’s open periods and deadlines, straight from HMRC', yes: true },
  { text: 'CSV statement import with AI categorisation', yes: true },
  { text: 'Quarterly property updates for clients (available to landlords filing for themselves)', yes: false },
  { text: 'Corporation Tax (CT600), company accounts and payroll', yes: false },
];

const faqs: Faq[] = [
  { q: 'What does it cost?', a: `Your first ${FIRM_FREE_CLIENTS} clients are free. From the next client on it is £${FIRM_PRICE_PER_CLIENT} per client per month, plus VAT. Only clients who have authorised you count. Nothing is charged today, and we will email you at least 30 days before billing starts.` },
  { q: 'Do I need an agent services account?', a: 'Yes. You need an HMRC agent services account and its Agent Reference Number (ARN). It is free to create on GOV.UK.' },
  { q: 'Is MTD Buddy recognised by HMRC?', a: 'Yes. MTD Buddy is HMRC recognised and appears in the GOV.UK list of software for Making Tax Digital for Income Tax.' },
  { q: 'Do my clients need their own MTD Buddy account?', a: 'No. They only need to approve your authorisation request on GOV.UK with their own Government Gateway.' },
  { q: 'Can I see it before I sign up?', a: 'Yes. Look around the example dashboard at mtdbuddy.com/for-accountants/demo, or email hello@mtdbuddy.com and we will arrange a 15-minute walkthrough.' },
];

export default function ForAccountantsPage() {
  return (
    <div className="flex flex-col min-h-screen" style={{ backgroundColor: '#FDFCF8', color: '#1C1208', fontFamily: 'var(--font-body), DM Sans, system-ui, sans-serif' }}>
      <SiteHeader />
      <main id="main-content" className="flex-grow">
        <section className="pt-12 sm:pt-16 pb-12 sm:pb-16">
          <div className="max-w-4xl mx-auto px-4 sm:px-6">
            <h1 style={{ fontFamily: display, fontSize: 'clamp(2rem, 5vw, 3.25rem)', fontWeight: 700, lineHeight: 1.15, letterSpacing: '-0.02em', marginBottom: '1.25rem' }}>
              File MTD for your clients.<br />
              <em style={{ color: '#A04E1C', fontStyle: 'italic' }}>First {FIRM_FREE_CLIENTS} clients free.</em>
            </h1>
            <p className="text-base sm:text-xl leading-relaxed mb-6" style={{ color: '#4A4035', maxWidth: '680px' }}>
              Quarterly updates and VAT returns for every client in one dashboard. After {FIRM_FREE_CLIENTS} clients it is £{FIRM_PRICE_PER_CLIENT} per client per month, plus VAT. HMRC recognised.
            </p>
            {/* Real, from hmrc_api_log. It was a sole trader's own account, so say so (E-261230-07). */}
            <p className="text-sm sm:text-base mb-6" style={{ color: '#4A4035', maxWidth: '680px', lineHeight: 1.6 }}>
              On 30 December 2026 HMRC accepted a quarterly update that a sole trader sent through MTD Buddy.
            </p>
            <div className="flex items-center gap-3 flex-wrap">
              <TrackedCta href={REGISTER} placement="firms_hero" className="inline-flex items-center gap-2 px-6 py-3 rounded-full font-semibold text-sm" style={{ backgroundColor: '#A04E1C', color: '#FDFCF8', minHeight: '44px' }}>
                Register your firm <ArrowRight size={16} aria-hidden />
              </TrackedCta>
              <TrackedCta href="/for-accountants/demo" placement="firms_demo" className="inline-flex items-center px-6 py-3 rounded-full font-medium text-sm" style={{ color: '#1C1208', border: '1.5px solid #1C1208', minHeight: '44px' }}>
                See the dashboard
              </TrackedCta>
              <Link href="/agent/login" className="inline-flex items-center px-6 py-3 rounded-full font-medium text-sm" style={{ color: '#1C1208', border: '1.5px solid #DDD5C8', minHeight: '44px' }}>
                Agent sign in
              </Link>
            </div>
          </div>
        </section>

        <section className="py-12 sm:py-16" style={{ backgroundColor: '#F0EBE1' }}>
          <div className="max-w-4xl mx-auto px-4 sm:px-6">
            <h2 style={{ fontFamily: display, fontSize: 'clamp(1.5rem, 3.5vw, 2rem)', fontWeight: 700, marginBottom: '1.5rem' }}>How it works</h2>
            <ol className="grid sm:grid-cols-3 gap-6" style={{ listStyle: 'none', padding: 0 }}>
              {steps.map((s, i) => (
                <li key={s.title}>
                  <p className="font-semibold mb-1.5"><span style={{ color: '#A04E1C' }}>{i + 1}.</span> {s.title}</p>
                  <p className="text-sm" style={{ color: '#4A4035', lineHeight: 1.6 }}>{s.body}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className="py-12 sm:py-16">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 grid lg:grid-cols-2 gap-10">
            <div>
              <h2 style={{ fontFamily: display, fontSize: 'clamp(1.5rem, 3.5vw, 2rem)', fontWeight: 700, marginBottom: '1.25rem' }}>What you can file</h2>
              <ul className="space-y-3" style={{ listStyle: 'none', padding: 0 }}>
                {covers.map(c => (
                  <li key={c.text} className="flex gap-3 text-sm sm:text-base">
                    {c.yes
                      ? <Check size={20} color="#4B6A4E" strokeWidth={2.5} className="flex-shrink-0 mt-0.5" aria-hidden />
                      : <X size={20} color="#C46262" strokeWidth={2.5} className="flex-shrink-0 mt-0.5" aria-hidden />}
                    <span><span className="sr-only">{c.yes ? 'Included: ' : 'Not included: '}</span>{c.text}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h2 style={{ fontFamily: display, fontSize: 'clamp(1.5rem, 3.5vw, 2rem)', fontWeight: 700, marginBottom: '1.25rem' }}>What it costs</h2>
              <FirmCostCalculator />
              <p className="text-sm mt-4" style={{ color: '#4A4035', lineHeight: 1.6 }}>
                Nothing is charged today. We will email you at least 30 days before billing starts.
              </p>
              <p className="text-sm mt-3" style={{ color: '#4A4035', lineHeight: 1.6 }}>
                More than 50 clients? <TrackedAnchor href="mailto:hello@mtdbuddy.com?subject=MTD%20Buddy%20quote%20for%20our%20firm&body=Firm%20name%3A%0ANumber%20of%20MTD%20clients%3A%0ASoftware%20you%20use%20now%3A" placement="firm_quote_firms" exp="E-261226-09" className="underline font-semibold" style={{ color: '#A04E1C' }}>Email us for a quote</TrackedAnchor>.
              </p>
              <AnnualInterest />
            </div>
          </div>
        </section>

        <FirmAddonInterest />

        <section className="pb-14 sm:pb-20">
          <div className="max-w-3xl mx-auto px-4 sm:px-6">
            <p className="text-sm sm:text-base p-5 rounded-2xl" style={{ backgroundColor: '#F0EBE1', color: '#4A4035', lineHeight: 1.6 }}>
              Telling clients about MTD first?{' '}
              <Link href="/tools/mtd-client-letter" style={{ color: '#A04E1C', fontWeight: 600 }}>Use our free client letter template</Link>. It fills in the right dates for you. Setting your prices? <Link href="/tools/mtd-client-fee-calculator" style={{ color: '#A04E1C', fontWeight: 600 }}>Work out what to charge for MTD</Link>. New to the agent services account? <Link href="/for-accountants/authorise-mtd-clients" style={{ color: '#A04E1C', fontWeight: 600 }}>Get authorised for your clients</Link>.
            </p>
            <FaqSection faqs={faqs} pageUrl={CANONICAL} heading="Questions from firms" />
            <div className="mt-10">
              <TrackedCta href={REGISTER} placement="firms_bottom" className="inline-flex items-center gap-2 px-6 py-3 rounded-full font-semibold text-sm" style={{ backgroundColor: '#1C1208', color: '#FDFCF8', minHeight: '44px' }}>
                Register your firm <ArrowRight size={16} aria-hidden />
              </TrackedCta>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
