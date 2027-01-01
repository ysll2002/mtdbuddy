import { SITE_CARD } from '@/lib/og-card';
import type { Metadata } from 'next';
import Link from 'next/link';
import { pageTitle } from '@/lib/seo-meta';
import GuideShell, { GuideTable, guideH2, guideLink, guideText } from '@/components/GuideShell';
import StartFreeCard from '@/components/StartFreeCard';
import FaqSection, { type Faq } from '@/components/FaqSection';

// Making Tax Digital for people with a job and a side business (E-261228-03).
// Rules from GOV.UK, checked 2026-12-28: "Work out your qualifying income",
// "Create digital records" and "Send quarterly updates".

const CANONICAL = 'https://mtdbuddy.com/mtd-employed-and-self-employed';
const INCOME = 'https://www.gov.uk/guidance/work-out-your-qualifying-income-for-making-tax-digital-for-income-tax';
const RECORDS = 'https://www.gov.uk/guidance/use-making-tax-digital-for-income-tax/create-digital-records';

export const metadata: Metadata = {
  title: pageTitle('MTD If You Are Employed and Self-Employed'),
  description: 'Have a job and a side business? Your wages do not count towards the Making Tax Digital limit. See what does, with examples, and what you would have to send.',
  alternates: { canonical: CANONICAL },
  openGraph: { images: SITE_CARD, type: 'article', url: CANONICAL, title: 'A job and a side business: does Making Tax Digital apply?', description: 'Your wages do not count towards the limit. See what does.' },
};

const faqs: Faq[] = [
  { q: 'Do I put my wages in the quarterly update?', a: 'No. A quarterly update only covers self-employment and property. HMRC already gets your wages from your employer. You check them on your tax return.' },
  { q: 'I run my side business through a limited company. Does this apply?', a: 'Not to the company, or to salary and dividends you take from it. Making Tax Digital for Income Tax is for sole traders and landlords.' },
  { q: 'I am in a partnership. Does my share count?', a: 'No. Your share of profit from a partnership does not count towards the limit.' },
  { q: 'I only started trading this year. How does HMRC work out my income?', a: 'If you traded for part of a year, HMRC scales the figure up to 12 months where it has the information. Six months of £12,000 would be treated as £24,000.' },
  { q: 'Do I still send a tax return?', a: 'Yes. You still send one tax return a year, and it covers your job, your side business and any other income.' },
];

export default function EmployedAndSelfEmployedPage() {
  return (
    <GuideShell title="A job and a side business: does Making Tax Digital apply?" intro={
      <p><strong style={{ color: '#1C1208' }}>Your wages do not count.</strong> HMRC only looks at income from self-employment and property, before expenses. Many people with a full-time job and a small business are under the limit.</p>
    }>
      <h2 className="mt-12 mb-4" style={guideH2}>What counts</h2>
      <GuideTable head={['Income', 'Counts towards the limit?']} rows={[
        ['Sales and fees from self-employment', 'Yes, before expenses'],
        ['Rent from property', 'Yes, your share before expenses'],
        ['Wages from a job', 'No'],
        ['Dividends, including from your own company', 'No'],
        ['State or private pension', 'No'],
        ['Share of profit from a partnership', 'No'],
      ]} />

      <h2 className="mt-12 mb-4" style={guideH2}>Examples</h2>
      <GuideTable head={['Your income in a year', 'Income that counts', 'Over £30,000?']} rows={[
        ['£48,000 salary and £9,000 from weekend photography', '£9,000', 'No'],
        ['£25,000 salary and £32,000 from an online shop, with £20,000 of costs', '£32,000', 'Yes'],
        ['£30,000 salary, £15,000 of tutoring and £17,000 of rent', '£32,000', 'Yes'],
      ]} />
      <p className="mt-3" style={guideText}>The limit is £50,000 from April 2026, £30,000 from April 2027 and £20,000 from April 2028. HMRC checks it on an earlier tax return. <Link href="/mtd-april-2027" style={guideLink}>See which return counts for April 2027</Link>.</p>

      <h2 className="mt-12 mb-3" style={guideH2}>If you are over the limit</h2>
      <ul className="space-y-2" style={{ ...guideText, listStyle: 'disc', paddingLeft: '1.25rem' }}>
        <li>Keep digital records of your business income and expenses. You do not need records of your wages.</li>
        <li>Send HMRC your business totals four times a year.</li>
        <li>If you have two trades, <Link href="/mtd-more-than-one-business" style={guideLink}>keep separate records and send separate updates for each</Link>.</li>
        <li>Send one tax return at the end, covering everything.</li>
      </ul>

      <h2 className="mt-12 mb-3" style={guideH2}>If you are under the limit</h2>
      <p style={guideText}>Nothing changes for now. Carry on with Self Assessment, and check again each year when you send your tax return. A <Link href="/self-employed-spreadsheet-template" style={guideLink}>simple spreadsheet</Link> is enough for your records.</p>

      <div className="mt-10"><StartFreeCard placement="employed" /></div>
      <FaqSection faqs={faqs} pageUrl={CANONICAL} heading="Common questions" />
      <p className="mt-10 text-sm" style={{ color: '#6B6256', lineHeight: 1.6 }}>
        Sources, checked on 28 December 2026: GOV.UK, <a href={INCOME} target="_blank" rel="noopener noreferrer" style={{ color: '#A04E1C' }}>Work out your qualifying income</a> and <a href={RECORDS} target="_blank" rel="noopener noreferrer" style={{ color: '#A04E1C' }}>Create digital records</a>. General information, not tax advice.
      </p>
    </GuideShell>
  );
}
