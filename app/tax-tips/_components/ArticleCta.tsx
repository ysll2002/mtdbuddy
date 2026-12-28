'use client';

import Link from 'next/link';
import { ArrowRight, ShieldCheck } from 'lucide-react';
import { trackClient } from '@/components/PageViewTracker';
import TrackedCta from '@/components/TrackedCta';
import DeadlineScheduleForm from '@/components/DeadlineScheduleForm';

// Conversion path for article traffic.
//
// The Tax Tips archive is the site's largest body of indexable content, but an
// article page linked only back to the article index — a reader who arrived
// from search had no route to the product at all. The click is tracked so the
// archive's contribution to signups is measurable rather than assumed.

// The page that answers the reader's next question, by subject (E-261228-09).
// First match wins; the slug is built from the title.
const NEXT_STEPS: { match: RegExp; key: string; href: string; label: string }[] = [
  { match: /home-office|home-working|working-from-home/, key: 'home_office', href: '/working-from-home-calculator', label: 'Work out your working from home claim' },
  { match: /mileage|car-expenses|vehicle/, key: 'mileage', href: '/mileage-allowance-calculator', label: 'Work out your mileage claim' },
  { match: /(^|-)cis(-|$)|subcontractor/, key: 'cis', href: '/mtd-for-cis-subcontractors', label: 'See how Making Tax Digital works for subcontractors' },
  { match: /landlord|rental|property-income/, key: 'landlord', href: '/landlord-tax-software', label: 'See how landlords send updates for free' },
  { match: /payments?-on-account/, key: 'poa', href: '/payments-on-account-calculator', label: 'Work out your payments on account' },
  { match: /penalt|late-(filing|tax|return)/, key: 'penalty', href: '/self-assessment-penalty-calculator', label: 'Work out a late filing penalty' },
  { match: /mtd|making-tax-digital|quarterly/, key: 'mtd', href: '/how-to-sign-up-for-making-tax-digital', label: 'See how to sign up for Making Tax Digital' },
];

export default function ArticleCta({ slug }: { slug: string }) {
  const next = NEXT_STEPS.find(s => s.match.test(slug));
  return (
    <aside
      className="mt-12 p-5 sm:p-6 rounded-2xl"
      style={{ backgroundColor: '#F0EBE1', border: '1px solid #DDD5C8' }}
    >
      <p
        style={{
          fontFamily: 'var(--font-display), Playfair Display, Georgia, serif',
          fontSize: '1.15rem',
          fontWeight: 700,
          color: '#1C1208',
          marginBottom: '0.5rem',
        }}
      >
        When does this apply to you?
      </p>
      {next && (
        <p className="text-sm mb-4">
          <TrackedCta href={next.href} placement={`article_${next.key}`} style={{ color: '#A04E1C', fontWeight: 600, textDecoration: 'underline' }}>{next.label}</TrackedCta>
        </p>
      )}
      <p className="text-sm mb-5" style={{ color: '#4A4035', lineHeight: 1.65 }}>
        Making Tax Digital replaces one annual return with four quarterly updates and a final
        declaration. Find out which tax year that starts for you, and we will send you the dates.
      </p>

      {/* A reader who arrived from search has a question, not an intention to
          sign up, so the dates come first and the account link sits below. */}
      <DeadlineScheduleForm
        source={`article:${slug}`}
        heading="Get your MTD deadlines by email"
        blurb="Enter your qualifying income and we will work out which tax year brings you into MTD, your four quarterly dates and your final declaration date."
      />

      <div className="flex flex-col sm:flex-row gap-3 sm:items-center mt-5">
        <TrackedCta href="/register" placement="article_register" className="inline-flex items-center justify-center gap-2 px-6 rounded-full text-sm font-semibold" style={{ backgroundColor: '#A04E1C', color: '#FDFCF8', minHeight: '44px' }}>
          File MTD updates free <ArrowRight size={14} aria-hidden />
        </TrackedCta>
        <Link
          href="/tools"
          onClick={() => trackClient('article_cta_click', { slug, target: 'tools' })}
          className="inline-flex items-center justify-center gap-2"
          style={{
            color: '#4A4035',
            textDecoration: 'none',
            fontSize: '0.85rem',
            fontWeight: 500,
            minHeight: '44px',
          }}
        >
          Free tax calculators <ArrowRight size={14} />
        </Link>

        <Link
          href="/trust"
          onClick={() => trackClient('article_cta_click', { slug, target: 'trust' })}
          className="inline-flex items-center justify-center gap-1.5"
          style={{
            color: '#4A4035',
            textDecoration: 'none',
            fontSize: '0.85rem',
            fontWeight: 500,
            minHeight: '44px',
          }}
        >
          <ShieldCheck size={14} /> How we handle your data
        </Link>
      </div>
    </aside>
  );
}
