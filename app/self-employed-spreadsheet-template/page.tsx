import { SITE_CARD } from '@/lib/og-card';
import type { Metadata } from 'next';
import Link from 'next/link';
import { pageTitle } from '@/lib/seo-meta';
import GuideShell, { GuideTable, guideH2, guideLink, guideText } from '@/components/GuideShell';
import StartFreeCard from '@/components/StartFreeCard';
import FaqSection, { type Faq } from '@/components/FaqSection';
import TemplateDownloads from './TemplateDownloads';

// Free record-keeping template (E-261228-01). The column names are the ones
// guessColumns() in lib/csv-statement.ts picks up, so the file uploads as is.
// Rules from GOV.UK, "Create digital records", checked 2026-12-28.

const CANONICAL = 'https://mtdbuddy.com/self-employed-spreadsheet-template';
const RECORDS = 'https://www.gov.uk/guidance/use-making-tax-digital-for-income-tax/create-digital-records';

export const metadata: Metadata = {
  title: pageTitle('Free Self-Employed Spreadsheet Template'),
  description: 'Download a free income and expenses spreadsheet for sole traders, 2026/27. It has the details Making Tax Digital asks for. No signup needed.',
  alternates: { canonical: CANONICAL },
  openGraph: { images: SITE_CARD, type: 'article', url: CANONICAL, title: 'Free income and expenses spreadsheet for the self-employed', description: 'For sole traders, with the details Making Tax Digital asks for.' },
};

const faqs: Faq[] = [
  { q: 'Can I use a spreadsheet for Making Tax Digital?', a: 'Yes, for your records. A spreadsheet cannot send anything to HMRC by itself, so you also need software that can. The two must be digitally linked, for example by uploading the file as a CSV.' },
  { q: 'Can I copy my totals from the spreadsheet into other software?', a: 'No. HMRC says you must not write the figures out again or use copy and paste to move records between products. Uploading a CSV file is allowed.' },
  { q: 'Does the template open in Excel, Google Sheets and Numbers?', a: 'Yes. It is a CSV file, which all of them open. If you add formulas or colours, save your working copy as a normal spreadsheet and export a CSV when you are ready to upload.' },
  { q: 'Do I still need to keep receipts?', a: 'Yes. Keep the original invoices, receipts and bank statements, or copies of them.' },
  { q: 'Can I use it for rental property?', a: 'You can keep your records in it, but MTD Buddy cannot upload rental income from a file yet. If you are already in Making Tax Digital, enter your rent and costs in MTD Buddy itself instead of copying totals from a spreadsheet.' },
  { q: 'I have two businesses. Can I use one file?', a: 'Use one file for each. HMRC wants separate records and separate quarterly updates for each trade.' },
];

export default function SpreadsheetTemplatePage() {
  return (
    <GuideShell title="Free spreadsheet for self-employed income and expenses" intro={
      <p>Keep one row for each payment in or out. The template covers the 2026/27 tax year and has the details HMRC asks for under Making Tax Digital. There is no signup.</p>
    }>
      <TemplateDownloads />
      <p className="mt-3 text-sm" style={guideText}>A CSV file. It opens in Excel, Google Sheets and Numbers. Delete the three example rows before you start.</p>

      <h2 className="mt-12 mb-4" style={guideH2}>What goes in each column</h2>
      <GuideTable head={['Column', 'What to write', 'Needed for MTD?']} rows={[
        ['Date', 'The day you were paid or paid for something, as day/month/year', 'Yes'],
        ['Description', 'Who it was and what for', 'No, but you will want it'],
        ['Category', 'The type of income or expense, such as sales, travel or repairs', 'Yes'],
        ['Money in', 'The amount you received', 'Yes'],
        ['Money out', 'The amount you spent', 'Yes'],
      ]} />
      <p className="mt-3" style={guideText}>Put each amount in one column only, and leave the other one empty.</p>

      <p className="mt-3" style={guideText}>Already have a spreadsheet? <Link href="/mtd-spreadsheet-checker" style={guideLink}>Check if it has what HMRC asks for</Link>.</p>

      <h2 className="mt-12 mb-3" style={guideH2}>How to send it to HMRC</h2>
      <p style={guideText}>If you are in Making Tax Digital, you send HMRC your totals four times a year. The next update is due by 7 February 2027.</p>
      <ol className="mt-3 space-y-2" style={{ ...guideText, listStyle: 'decimal', paddingLeft: '1.25rem' }}>
        <li>Save your spreadsheet as a CSV file.</li>
        <li>Upload it to MTD Buddy. It reads the date, description and amounts, and suggests a category for each row.</li>
        <li>Check the categories and totals, then send the update.</li>
      </ol>
      <p className="mt-3" style={guideText}>Not sure if you have to do this yet? <Link href="/mtd-deadline-checker" style={guideLink}>Check when you start</Link>.</p>

      <div className="mt-10"><StartFreeCard placement="template" /></div>
      <FaqSection faqs={faqs} pageUrl={CANONICAL} heading="Common questions" />
      <p className="mt-10 text-sm" style={{ color: '#6B6256', lineHeight: 1.6 }}>
        Source, checked on 28 December 2026: GOV.UK, <a href={RECORDS} target="_blank" rel="noopener noreferrer" style={{ color: '#A04E1C' }}>Create digital records</a>. General information, not tax advice.
      </p>
    </GuideShell>
  );
}
