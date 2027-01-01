import { SITE_CARD } from '@/lib/og-card';
import type { Metadata } from 'next';
import Link from 'next/link';
import { pageTitle } from '@/lib/seo-meta';
import GuideShell, { GuideTable, guideH2, guideLink, guideText } from '@/components/GuideShell';
import StartFreeCard from '@/components/StartFreeCard';
import FaqSection, { type Faq } from '@/components/FaqSection';

// Fixing a mistake in a quarterly update (E-261229-03). Rules from GOV.UK,
// "Send quarterly updates", checked 2026-12-29. In MTD Buddy a sent record is
// locked and the correction goes in the current quarter (lib/records-lock.ts).

const CANONICAL = 'https://mtdbuddy.com/correct-mtd-quarterly-update';
const UPDATES = 'https://www.gov.uk/guidance/use-making-tax-digital-for-income-tax/send-quarterly-updates';

export const metadata: Metadata = {
  title: pageTitle('How to Correct an MTD Quarterly Update'),
  description: 'Made a mistake in a Making Tax Digital quarterly update? You usually fix your records and the next update corrects it. See what to do, with an example.',
  alternates: { canonical: CANONICAL },
  openGraph: { images: SITE_CARD, type: 'article', url: CANONICAL, title: 'How to correct a mistake in a quarterly update', description: 'Fix your records, and the next update carries the correction.' },
};

const faqs: Faq[] = [
  { q: 'I missed an expense. Is it too late to claim it?', a: 'No. Add it to your records. It counts in your totals for the year from the next update.' },
  { q: 'I missed a deadline. Is there a penalty?', a: 'HMRC is not giving penalty points for late quarterly updates in the 2026 to 2027 tax year. You still have to send them before you can send your tax return.' },
  { q: 'Do I need to adjust my figures for tax before I send an update?', a: 'No. HMRC says you do not need to make any accounting or tax adjustments before a quarterly update. Those come at the end of the year.' },
];

export default function CorrectQuarterlyUpdatePage() {
  return (
    <GuideShell title="How to correct a mistake in a quarterly update" intro={
      <p><strong style={{ color: '#1C1208' }}>Correct your records, then send your next update as normal.</strong> Every update covers the whole tax year so far, so the next one replaces the wrong total with the right one.</p>
    }>
      <h2 className="mt-12 mb-4" style={guideH2}>Example</h2>
      <p className="mb-4" style={guideText}>You earn £10,000 every three months. In your second update you left out a £2,000 invoice.</p>
      <GuideTable head={['Update', 'Covers', 'Income you send']} rows={[
        ['Second, with the mistake', '6 April to 5 October', '£18,000'],
        ['Third, after you add the invoice', '6 April to 5 January', '£30,000'],
      ]} />
      <p className="mt-3" style={guideText}>The third update is correct for the whole year so far. You do not have to go back to the second.</p>

      <h2 className="mt-12 mb-3" style={guideH2}>What if it was the last update of the year?</h2>
      <p style={guideText}>The fourth update covers the full tax year, so there is no later one to carry a correction. Correct it before you send your tax return. HMRC’s guidance already describes this for joint landlords, who send their fourth update again to add expenses they left out during the year.</p>

      <h2 className="mt-12 mb-3" style={guideH2}>How to do it in MTD Buddy</h2>
      <p style={guideText}>Records you have already sent are locked, so your history matches what HMRC received. Add a missing amount as a new record in the current quarter. If a total is too high, change it on the update page before you send, and MTD Buddy saves the difference as an adjustment.</p>
      <p className="mt-3" style={guideText}>Did HMRC refuse the update instead? That is different, because nothing was filed. See <Link href="/hmrc-mtd-error-messages" style={guideLink}>what HMRC’s error messages mean</Link>.</p>

      <div className="mt-10"><StartFreeCard placement="correct_update" /></div>
      <FaqSection faqs={faqs} pageUrl={CANONICAL} heading="Common questions" />
      <p className="mt-10 text-sm" style={{ color: '#6B6256', lineHeight: 1.6 }}>
        Source, checked on 29 December 2026: GOV.UK, <a href={UPDATES} target="_blank" rel="noopener noreferrer" style={{ color: '#A04E1C' }}>Send quarterly updates</a>. General information, not tax advice.
      </p>
    </GuideShell>
  );
}
