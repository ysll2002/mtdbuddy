import { SITE_CARD } from '@/lib/og-card';
import type { Metadata } from 'next';
import Link from 'next/link';
import { pageTitle } from '@/lib/seo-meta';
import GuideShell, { GuideTable, guideH2, guideLink, guideText } from '@/components/GuideShell';
import StartFreeCard from '@/components/StartFreeCard';
import FaqSection, { type Faq } from '@/components/FaqSection';
import { getMtdStatus } from '@/lib/mtd-status';

// "How do I do my first quarterly update, and how long does it take?"
// (E-261231-02). The 20 minutes is real: a new customer on 31 December 2026,
// from opening the home page to HMRC accepting the update.

export const revalidate = 3600;

const CANONICAL = 'https://mtdbuddy.com/first-mtd-quarterly-update';
const GOV_UK = 'https://www.gov.uk/guidance/use-making-tax-digital-for-income-tax/send-quarterly-updates';

export const metadata: Metadata = {
  title: pageTitle('Your First MTD Quarterly Update'),
  description: 'What to have ready, the five steps, and how long a first Making Tax Digital quarterly update takes. One new customer did it in about 20 minutes.',
  alternates: { canonical: CANONICAL },
  openGraph: { images: SITE_CARD, type: 'article', url: CANONICAL, title: 'Your first MTD quarterly update, step by step', description: 'What to have ready, the steps, and how long it takes.' },
};

const faqs: Faq[] = [
  { q: 'I missed the earlier updates. Do I send those too?', a: 'Each update covers the tax year so far, from 6 April. Your first one therefore includes the earlier months, and you do not send them again separately.' },
  { q: 'Do I pay tax when I send it?', a: 'No. A quarterly update is a summary of income and expenses, not a tax return. Your payment dates stay the same.' },
  { q: 'What if I get a figure wrong?', a: 'Correct your records. The next update covers the whole year so far, so the correction goes to HMRC with it.' },
  { q: 'Do I send receipts or invoices to HMRC?', a: 'No. HMRC gets totals for each type of income and expense. You keep the records themselves.' },
];

export default function FirstUpdatePage() {
  const { dueQuarter } = getMtdStatus();
  const end = dueQuarter?.periodEnd.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
  return (
    <GuideShell title="Your first MTD quarterly update, step by step" intro={
      <p><strong style={{ color: '#1C1208' }}>With your figures ready, it can take about 20 minutes.</strong> That is how long a new MTD Buddy customer took on 31 December 2026, from opening our home page to HMRC accepting the update. They had one business and a handful of entries, so allow longer if you have more.{dueQuarter && end ? <> The next update covers 6 April to {end} and is due by <strong style={{ color: '#1C1208' }}>{dueQuarter.deadlineLabel}</strong>.</> : null}</p>
    }>
      <h2 className="mt-12 mb-3" style={guideH2}>Have these ready</h2>
      <ul className="space-y-2" style={{ ...guideText, listStyle: 'disc', paddingLeft: '1.25rem' }}>
        <li>Your HMRC online sign-in, the one you use for Self Assessment</li>
        <li>Your National Insurance number</li>
        <li>Your income and expenses since 6 April, as a list, a spreadsheet or a bank statement</li>
      </ul>
      <p className="mt-3" style={guideText}>You also need to be signed up for Making Tax Digital for Income Tax. This is separate from Self Assessment, and software cannot send anything until it is done. <Link href="/how-to-sign-up-for-making-tax-digital" style={guideLink}>See how to sign up</Link>.</p>

      <h2 className="mt-12 mb-4" style={guideH2}>The five steps</h2>
      <GuideTable head={['Step', 'What you do']} rows={[
        ['1. Create an account', 'Choose your software and register. MTD Buddy is free if you file your own tax.'],
        ['2. Connect to HMRC', 'You sign in on HMRC’s own website and allow the software to act for you. Your HMRC password stays with HMRC.'],
        ['3. Add your figures', 'Type in each sale and cost, or upload a CSV file if you are self-employed.'],
        ['4. Check the totals', 'Compare them with your own records before you go on.'],
        ['5. Send', 'HMRC answers straight away. The period then shows as fulfilled.'],
      ]} />

      <h2 className="mt-12 mb-3" style={guideH2}>If HMRC will not let you connect</h2>
      <p style={guideText}>If step 2 works but HMRC then says you are not authorised, check two things: that you have signed up for Making Tax Digital, and that you signed in with the HMRC account you used to sign up. <Link href="/hmrc-mtd-error-messages" style={guideLink}>See what each HMRC error means</Link>.</p>
      <p className="mt-3" style={guideText}>If you have finished for the period, you may not have to wait for it to end. <Link href="/send-mtd-update-early" style={guideLink}>Check when you can send early</Link>.</p>

      <div className="mt-10"><StartFreeCard placement="first_update" /></div>
      <FaqSection faqs={faqs} pageUrl={CANONICAL} heading="Common questions" />
      <p className="mt-10 text-sm" style={{ color: '#6B6256', lineHeight: 1.6 }}>
        Source for the rules: <a href={GOV_UK} target="_blank" rel="noopener noreferrer" style={{ color: '#A04E1C' }}>GOV.UK, Send quarterly updates</a>. General information, not tax advice.
      </p>
    </GuideShell>
  );
}
