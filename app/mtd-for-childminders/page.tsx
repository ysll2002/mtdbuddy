import { SITE_CARD } from '@/lib/og-card';
import type { Metadata } from 'next';
import Link from 'next/link';
import { pageTitle } from '@/lib/seo-meta';
import GuideShell, { GuideTable, guideH2, guideLink, guideText } from '@/components/GuideShell';
import StartFreeCard from '@/components/StartFreeCard';
import FaqSection, { type Faq } from '@/components/FaqSection';

// Childminders lose the 10% wear and tear allowance and the fixed household
// percentages once they are in MTD (E-270102-02). Rules from GOV.UK's
// childminder guidance (18 March 2026) and BIM52751, checked 2027-01-02.

const CANONICAL = 'https://mtdbuddy.com/mtd-for-childminders';
const GUIDE = 'https://www.gov.uk/guidance/claiming-expenses-and-keeping-records-if-youre-a-childminder';
const MANUAL = 'https://www.gov.uk/hmrc-internal-manuals/business-income-manual/bim52751';

export const metadata: Metadata = {
  title: pageTitle('Making Tax Digital for Childminders: Expenses'),
  description: 'In Making Tax Digital, childminders claim actual costs, not the 10% wear and tear allowance. See what changes, what stays, and when you have to start.',
  alternates: { canonical: CANONICAL },
  openGraph: { images: SITE_CARD, type: 'article', url: CANONICAL, title: 'Making Tax Digital for childminders', description: 'What changes for wear and tear, household costs, food and receipts.' },
};

const faqs: Faq[] = [
  { q: 'Do I lose the 10% allowance now?', a: 'Only once you have to use Making Tax Digital for Income Tax. Until then you can keep using it.' },
  { q: 'Is the income limit my profit?', a: 'No. It is your income from self-employment and property added together, before you take off any expenses.' },
  { q: 'Can I still claim for a sofa the children use?', a: 'Yes, for the business share of what you paid. HMRC’s example is a £400 sofa used 80% for childminding, which gives a £320 expense.' },
];

export default function ChildmindersPage() {
  return (
    <GuideShell title="Making Tax Digital for childminders" intro={
      <p><strong style={{ color: '#1C1208' }}>Once you are in Making Tax Digital, you claim what you actually spent.</strong> The 10% wear and tear allowance and the fixed percentages for household costs are only for childminders who are not in it yet.</p>
    }>
      <h2 className="mt-12 mb-4" style={guideH2}>What changes</h2>
      <GuideTable head={['Expense', 'Before you join', 'In Making Tax Digital']} rows={[
        ['Wear and tear', '10% of your income from childminding at home', 'The business share of what you spent on buying, repairing or replacing items'],
        ['Household bills', 'Up to 33% of running costs and 10% of fixed costs, based on your hours', 'A business share you work out in a reasonable way, such as rooms or time used'],
        ['Food and drink', 'An estimate', 'What you spent on food for the children, or a fair share of a family shop'],
        ['Records', 'A cashbook and attendance register. No receipt needed under £10', 'Digital records of your income and expenses'],
      ]} />

      <h2 className="mt-12 mb-3" style={guideH2}>When you have to start</h2>
      <GuideTable head={['Start date', 'Your income before expenses', 'Tax year HMRC looks at']} rows={[
        ['6 April 2026', 'Over £50,000', '2024 to 2025'],
        ['6 April 2027', 'Over £30,000', '2025 to 2026'],
        ['6 April 2028', 'Over £20,000', '2026 to 2027'],
      ]} />
      <p className="mt-3" style={guideText}>Count rent from property as well. Do not count wages from a job. <Link href="/mtd-deadline-checker" style={guideLink}>Check your start date</Link>.</p>

      <h2 className="mt-12 mb-3" style={guideH2}>What to do before you join</h2>
      <ul className="list-disc pl-5 space-y-2" style={guideText}>
        <li>Keep receipts for furniture, toys, equipment and repairs from your start date.</li>
        <li>Decide how you will split household bills, write the method down, and use the same one all year.</li>
        <li>Keep food for the children on its own receipt where you can.</li>
      </ul>

      <h2 className="mt-12 mb-3" style={guideH2}>What you send</h2>
      <p style={guideText}>Four updates a year with your total income and expenses so far, then one tax return. In MTD Buddy you can type the amounts in or upload a CSV file, then check the totals and send them. See <Link href="/first-mtd-quarterly-update" style={guideLink}>your first update, step by step</Link>.</p>

      <div className="mt-10"><StartFreeCard placement="childminders" /></div>
      <FaqSection faqs={faqs} pageUrl={CANONICAL} heading="Common questions" />
      <p className="mt-10 text-sm" style={{ color: '#6B6256', lineHeight: 1.6 }}>
        Sources, checked on 2 January 2027: GOV.UK, <a href={GUIDE} target="_blank" rel="noopener noreferrer" style={{ color: '#A04E1C' }}>Claiming expenses if you’re a childminder</a>, and HMRC’s <a href={MANUAL} target="_blank" rel="noopener noreferrer" style={{ color: '#A04E1C' }}>Business Income Manual BIM52751</a>. General information, not tax advice.
      </p>
    </GuideShell>
  );
}
