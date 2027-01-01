import { SITE_CARD } from '@/lib/og-card';
import type { Metadata } from 'next';
import Link from 'next/link';
import { pageTitle } from '@/lib/seo-meta';
import GuideShell, { GuideTable, guideH2, guideLink, guideText } from '@/components/GuideShell';
import StartFreeCard from '@/components/StartFreeCard';
import FaqSection, { type Faq } from '@/components/FaqSection';
import CsvChecker from './CsvChecker';

// Free check of a record-keeping spreadsheet (E-261229-01). Rules from GOV.UK,
// "Create digital records", checked 2026-12-29.

const CANONICAL = 'https://mtdbuddy.com/mtd-spreadsheet-checker';
const RECORDS = 'https://www.gov.uk/guidance/use-making-tax-digital-for-income-tax/create-digital-records';

export const metadata: Metadata = {
  title: pageTitle('MTD Spreadsheet Checker for Sole Traders'),
  description: 'Check if your income and expenses spreadsheet has what Making Tax Digital asks for, and see your totals for the year so far. Free, no signup, no upload.',
  alternates: { canonical: CANONICAL },
  openGraph: { images: SITE_CARD, type: 'website', url: CANONICAL, title: 'Is your spreadsheet ready for Making Tax Digital?', description: 'Check the columns and see your totals. The file stays on your device.' },
};

const faqs: Faq[] = [
  { q: 'Can I keep using a spreadsheet for Making Tax Digital?', a: 'Yes, for your records. A spreadsheet cannot send anything to HMRC by itself, so you also need software that can, and the two must be digitally linked. Uploading a CSV file counts as a digital link.' },
  { q: 'Can I type my spreadsheet totals into other software?', a: 'No. HMRC says you must not write the figures out again, or copy and paste them, to move records between products.' },
  { q: 'Do you keep my file?', a: 'No. Your browser reads it on your own device. We only count that the checker was used and whether the file passed.' },
  { q: 'How do I save my spreadsheet as CSV?', a: 'In Excel, choose Save As and pick CSV. In Google Sheets, choose File, Download, Comma-separated values.' },
  { q: 'Does this check whether my expenses are allowed?', a: 'No. It checks the layout and adds up the amounts. You decide what belongs to the business.' },
];

export default function SpreadsheetCheckerPage() {
  return (
    <GuideShell title="Is your spreadsheet ready for Making Tax Digital?" intro={
      <p>Choose your income and expenses file. You will see what is missing and your totals for the tax year so far.</p>
    }>
      <CsvChecker />

      <h2 className="mt-12 mb-4" style={guideH2}>What HMRC needs for each record</h2>
      <GuideTable head={['Detail', 'What it means']} rows={[
        ['Amount', 'What you were paid or what you spent'],
        ['Date', 'When you received the income or had the expense'],
        ['Category', 'The type of income or expense, using the same categories as Self Assessment'],
      ]} />
      <p className="mt-3" style={guideText}>A description is optional, but it helps you later. No spreadsheet yet? <Link href="/self-employed-spreadsheet-template" style={guideLink}>Download our free template</Link>.</p>

      <h2 className="mt-12 mb-3" style={guideH2}>What to do next</h2>
      <p style={guideText}>If you are self-employed and in Making Tax Digital, upload the same file to MTD Buddy, check the category it suggests for each row, and send your totals to HMRC. Property income has to be typed in for now. Two trades? <Link href="/mtd-more-than-one-business" style={guideLink}>Keep one file for each</Link>.</p>

      <div className="mt-10"><StartFreeCard placement="csv_check" /></div>
      <FaqSection faqs={faqs} pageUrl={CANONICAL} heading="Common questions" />
      <p className="mt-10 text-sm" style={{ color: '#6B6256', lineHeight: 1.6 }}>
        Source, checked on 29 December 2026: GOV.UK, <a href={RECORDS} target="_blank" rel="noopener noreferrer" style={{ color: '#A04E1C' }}>Create digital records</a>. General information, not tax advice.
      </p>
    </GuideShell>
  );
}
