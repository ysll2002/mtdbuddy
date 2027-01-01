import { SITE_CARD } from '@/lib/og-card';
import type { Metadata } from 'next';
import Link from 'next/link';
import { pageTitle } from '@/lib/seo-meta';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';
import StartFreeCard from '@/components/StartFreeCard';
import FaqSection, { type Faq } from '@/components/FaqSection';
import { getMtdStatus } from '@/lib/mtd-status';
import { quartersForTaxYear } from '@/lib/mtd-dates';
import { addDays, earlySubmissionOpensOn } from '@/lib/period';

// "Can I send my MTD quarterly update early?" (E-261224-01). The rule is from
// GOV.UK, "Send quarterly updates", under "When to send an update". Dates are
// computed, never typed.

export const revalidate = 3600;

const CANONICAL = 'https://mtdbuddy.com/send-mtd-update-early';
const GOV_UK = 'https://www.gov.uk/guidance/use-making-tax-digital-for-income-tax/send-quarterly-updates';

export const metadata: Metadata = {
  title: pageTitle('Can You Send an MTD Quarterly Update Early?'),
  description: 'Yes, up to 10 days before the period ends, if you expect no more transactions. See the earliest date for each Making Tax Digital quarterly update.',
  alternates: { canonical: CANONICAL },
  openGraph: {
    images: SITE_CARD,
    type: 'article', url: CANONICAL,
    title: 'Can you send an MTD quarterly update early?',
    description: 'Yes, up to 10 days before the period ends. The earliest date for each update.',
  },
};

const display = 'var(--font-display), Playfair Display, Georgia, serif';
const label = (iso: string) => new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

export default function SendEarlyPage() {
  const status = getMtdStatus();
  const rows = quartersForTaxYear(status.taxYearStart).map(q => {
    const end = q.periodEnd.toISOString().slice(0, 10);
    return { key: q.key, end: label(end), early: label(earlySubmissionOpensOn(end)), normal: label(addDays(end, 1)), due: q.deadlineLabel };
  });
  const next = rows.find(r => r.key === status.dueQuarter?.key) ?? rows[rows.length - 1];

  const faqs: Faq[] = [
    { q: 'What if I get paid after I have sent it?', a: 'Add the payment to your records. Each update covers the whole tax year so far, so the correction goes to HMRC with your next one. In MTD Buddy you can also send the same update again once the period has ended.' },
    { q: 'Does sending early change the deadline or my tax bill?', a: 'No. The deadline stays the same, and a quarterly update is a summary, not a tax return. You do not pay anything when you send one.' },
    { q: 'I have no income this quarter. Do I still send an update?', a: 'Yes. GOV.UK says you must still send a quarterly update if you had no income or expenses in the period.' },
    { q: 'I use calendar quarters. What are my dates?', a: 'Your periods end on 30 June, 30 September, 31 December and 31 March, and the same 10-day rule applies. The deadlines are the same as in the table.' },
    { q: 'Can I send a property update early with MTD Buddy?', a: 'Yes, for UK property. GOV.UK gives the same 10-day rule for every quarterly update. You can also save your rental figures at any time in the period and send them later.' },
  ];

  return (
    <div className="flex flex-col min-h-screen" style={{ backgroundColor: '#FDFCF8', color: '#1C1208', fontFamily: 'var(--font-body), DM Sans, system-ui, sans-serif' }}>
      <SiteHeader />
      <main id="main-content" className="flex-grow">
        <article className="max-w-3xl mx-auto px-4 sm:px-6 py-10 sm:py-16">
          <h1 style={{ fontFamily: display, fontSize: 'clamp(1.75rem, 5vw, 2.6rem)', fontWeight: 700, lineHeight: 1.15, letterSpacing: '-0.02em', marginBottom: '1.25rem' }}>
            Can you send an MTD quarterly update early?
          </h1>
          <p className="text-base sm:text-lg" style={{ color: '#4A4035', lineHeight: 1.7 }}>
            <strong style={{ color: '#1C1208' }}>Yes, up to 10 days before the period ends</strong>, as long as you do not expect any more income or expenses in that period.
            For the period ending {next.end}, the first day to try is <strong style={{ color: '#1C1208' }}>{next.early}</strong>. It is due by {next.due}.
          </p>

          <div className="mt-8"><StartFreeCard placement="send_early" /></div>

          <h2 className="mt-12 mb-4" style={{ fontFamily: display, fontSize: '1.5rem', fontWeight: 700 }}>Earliest dates for {status.taxYear}</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-sm" style={{ borderCollapse: 'collapse', minWidth: '520px' }}>
              <thead>
                <tr style={{ borderBottom: '1.5px solid #DDD5C8', color: '#6B6256' }}>
                  {['Period ends', 'Earliest, if finished', 'Otherwise from', 'Deadline'].map(h => <th key={h} scope="col" className="text-left py-2.5 pr-4 font-semibold">{h}</th>)}
                </tr>
              </thead>
              <tbody>
                {rows.map(r => (
                  <tr key={r.key} style={{ borderBottom: '1px solid #E8E2DA', color: '#4A4035', backgroundColor: r.key === next.key ? '#F7F2E9' : undefined }}>
                    <th scope="row" className="text-left py-3 pr-4 font-medium" style={{ color: '#1C1208' }}>{r.end}</th>
                    <td className="py-3 pr-4">{r.early}</td>
                    <td className="py-3 pr-4">{r.normal}</td>
                    <td className="py-3">{r.due}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <h2 className="mt-12 mb-3" style={{ fontFamily: display, fontSize: '1.5rem', fontWeight: 700 }}>If HMRC says it is too early</h2>
          <p style={{ color: '#4A4035', lineHeight: 1.7 }}>
            Software may show the error <strong>&ldquo;Cannot submit data more than 10 days before end of Period&rdquo;</strong> (RULE_EARLY_DATA_SUBMISSION_NOT_ACCEPTED). Nothing has been filed and there is no penalty.
            GOV.UK does not say how the 10 days are counted, so the table starts one day later to be safe.
            If you get the error, try again the next day, or wait until the period has ended.
          </p>
          <p className="mt-3" style={{ color: '#4A4035', lineHeight: 1.7 }}>
            HMRC accepted early self-employment updates sent through MTD Buddy on 30 and 31 December 2026, 6 and 5 days before the period to 5 January 2027 ended, and marked both as fulfilled. The second customer had signed up about 20 minutes earlier. <Link href="/first-mtd-quarterly-update" style={{ color: '#A04E1C' }}>See the steps</Link>.
          </p>

          <h2 className="mt-12 mb-3" style={{ fontFamily: display, fontSize: '1.5rem', fontWeight: 700 }}>When it makes sense</h2>
          <p style={{ color: '#4A4035', lineHeight: 1.7 }}>
            You have stopped work for the period, every invoice is paid and no more bills are due. GOV.UK gives the example of going on holiday until the period ends.
            If a client might still pay you, or a subscription will renew, wait until the day after the period ends.
          </p>

          <h2 className="mt-12 mb-3" style={{ fontFamily: display, fontSize: '1.5rem', fontWeight: 700 }}>How to do it</h2>
          <ol className="space-y-2" style={{ color: '#4A4035', lineHeight: 1.7, paddingLeft: '1.25rem', listStyle: 'decimal' }}>
            <li>Sign up for Making Tax Digital for Income Tax on GOV.UK, if you have not already.</li>
            <li>Enter your income and expenses since 6 April in your software, up to today.</li>
            <li>Confirm you expect nothing more before the period ends, then send.</li>
          </ol>

          <FaqSection faqs={faqs} pageUrl={CANONICAL} heading="Common questions" />

          <p className="mt-10 text-sm" style={{ color: '#6B6256', lineHeight: 1.6 }}>
            Source: <a href={GOV_UK} target="_blank" rel="noopener noreferrer" style={{ color: '#A04E1C' }}>GOV.UK, Send quarterly updates</a>.
            See also <Link href="/mtd-quarterly-update-deadlines" style={{ color: '#A04E1C' }}>every quarterly update deadline</Link>. General information, not tax advice.
          </p>
        </article>
      </main>
      <SiteFooter />
    </div>
  );
}
