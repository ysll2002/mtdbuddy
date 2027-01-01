import { SITE_CARD } from '@/lib/og-card';
import type { Metadata } from 'next';
import Link from 'next/link';
import { pageTitle } from '@/lib/seo-meta';
import GuideShell, { GuideTable, guideH2, guideLink, guideText } from '@/components/GuideShell';
import StartFreeCard from '@/components/StartFreeCard';
import FaqSection, { type Faq } from '@/components/FaqSection';

// More than one self-employment under Making Tax Digital (E-261229-02). Rules
// from GOV.UK, checked 2026-12-29. The product side is PR #255: records and
// quarterly updates are kept per business; the year-end steps are not yet.

const CANONICAL = 'https://mtdbuddy.com/mtd-more-than-one-business';
const BASE = 'https://www.gov.uk/guidance/use-making-tax-digital-for-income-tax';

export const metadata: Metadata = {
  title: pageTitle('MTD With More Than One Business'),
  description: 'Two or more sole trader businesses? Making Tax Digital needs separate records and a separate quarterly update for each. See what to send and what to combine.',
  alternates: { canonical: CANONICAL },
  openGraph: { images: SITE_CARD, type: 'article', url: CANONICAL, title: 'Making Tax Digital with more than one business', description: 'Which businesses need their own update, and which you combine.' },
};

const faqs: Faq[] = [
  { q: 'Is the income limit checked for each business?', a: 'No. HMRC adds up your income from all self-employment and property, before expenses. Two trades of £28,000 each make £56,000, which is over £50,000.' },
  { q: 'I started a second business this year. Do I send updates for it now?', a: 'Not straight away. HMRC says you start records and updates for a new business after you have included it in a tax return for the first time. You can choose to start sooner in your HMRC online account.' },
  { q: 'One of my businesses closed. Do I still send an update for it?', a: 'Yes, for the period in which it stopped. Tell HMRC the end date in your online account by that update’s deadline. After that, you only send updates for the businesses that are still running.' },
  { q: 'What if one business had no income this quarter?', a: 'You still send its update, with no new income or expenses.' },
];

export default function MoreThanOneBusinessPage() {
  return (
    <GuideShell title="Making Tax Digital with more than one business" intro={
      <p><strong style={{ color: '#1C1208' }}>Each trade needs its own records and its own quarterly update.</strong> An electrician who also gives driving lessons sends two updates every quarter, not one.</p>
    }>
      <h2 className="mt-12 mb-4" style={guideH2}>What to send each quarter</h2>
      <GuideTable head={['What you have', 'Updates each quarter']} rows={[
        ['One trade', '1'],
        ['Two different trades', '2, one for each'],
        ['One trade and three UK rental properties', '2: one for the trade, one for all UK property'],
        ['Rental property in the UK and abroad', '2: one for UK property, one for foreign property'],
        ['A trade and a job', '1. Wages are not included'],
      ]} />
      <p className="mt-3" style={guideText}>All the updates have the same deadlines. The next one is 7 February 2027. You still send one tax return a year, covering everything.</p>

      <h2 className="mt-12 mb-3" style={guideH2}>How to keep them apart</h2>
      <ul className="space-y-2" style={{ ...guideText, listStyle: 'disc', paddingLeft: '1.25rem' }}>
        <li>Record each payment under one business. If you use a spreadsheet, keep one file for each.</li>
        <li>Before you send, check the business name as well as the totals.</li>
        <li>Check that HMRC lists all your businesses. If one is missing, add it in your HMRC online account.</li>
      </ul>

      <h2 className="mt-12 mb-3" style={guideH2}>How it works in MTD Buddy</h2>
      <p style={guideText}>MTD Buddy reads your list of businesses from HMRC. Each one has its own records and its own update, and you see the business name before you send. The year-end steps do not support more than one trade yet. They open in April 2027, and we plan to add this before then.</p>

      <div className="mt-10"><StartFreeCard placement="multi_business" /></div>
      <FaqSection faqs={faqs} pageUrl={CANONICAL} heading="Common questions" />
      <p className="mt-10 text-sm" style={{ color: '#6B6256', lineHeight: 1.6 }}>
        Sources, checked on 29 December 2026: GOV.UK, <a href={`${BASE}/create-digital-records`} target="_blank" rel="noopener noreferrer" style={{ color: '#A04E1C' }}>Create digital records</a>, <a href={`${BASE}/send-quarterly-updates`} target="_blank" rel="noopener noreferrer" style={{ color: '#A04E1C' }}>Send quarterly updates</a> and <a href={`${BASE}/add-or-cease-income-sources`} target="_blank" rel="noopener noreferrer" style={{ color: '#A04E1C' }}>Add or cease income sources</a>. See also <Link href="/mtd-employed-and-self-employed" style={guideLink}>a job and a side business</Link>. General information, not tax advice.
      </p>
    </GuideShell>
  );
}
