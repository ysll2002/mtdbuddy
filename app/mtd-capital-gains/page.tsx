import { SITE_CARD } from '@/lib/og-card';
import type { Metadata } from 'next';
import Link from 'next/link';
import { pageTitle } from '@/lib/seo-meta';
import GuideShell, { GuideTable, guideH2, guideLink, guideText } from '@/components/GuideShell';
import StartFreeCard from '@/components/StartFreeCard';
import FaqSection, { type Faq } from '@/components/FaqSection';

// Capital gains under Making Tax Digital (E-261230-02), a question from the
// first customer to file. Rules from GOV.UK, checked 2026-12-30. MTD Buddy
// does not send capital gains to HMRC: change this page when it does.

const CANONICAL = 'https://mtdbuddy.com/mtd-capital-gains';
const RETURN = 'https://www.gov.uk/guidance/use-making-tax-digital-for-income-tax/submit-your-tax-return';
const CGT = 'https://www.gov.uk/capital-gains-tax';
const REPORT = 'https://www.gov.uk/report-and-pay-your-capital-gains-tax';

export const metadata: Metadata = {
  title: pageTitle('Capital Gains and Making Tax Digital'),
  description: 'Capital gains do not go in your Making Tax Digital quarterly updates. See where they do go, when to report a property sale, and what to keep.',
  alternates: { canonical: CANONICAL },
  openGraph: { images: SITE_CARD, type: 'article', url: CANONICAL, title: 'Capital gains and Making Tax Digital', description: 'Not in your quarterly updates. They go in your tax return after the year ends.' },
};

const faqs: Faq[] = [
  { q: 'Does selling shares or a property push me over the Making Tax Digital limit?', a: 'No. The limit looks at your income from self-employment and property, before expenses. A gain from selling something is not part of it. Rent you receive is.' },
  { q: 'Do I have to report a small gain?', a: 'The tax-free allowance for 2026 to 2027 is £3,000. If you are registered for Self Assessment, you also report your gains when you sold the assets for more than £50,000 in total, even if there is no tax to pay.' },
  { q: 'What rate would I pay?', a: 'For gains made from 6 April 2026, 18% on the part that falls within your basic rate band and 24% on the rest.' },
];

export default function CapitalGainsPage() {
  return (
    <GuideShell title="Capital gains and Making Tax Digital" intro={
      <p><strong style={{ color: '#1C1208' }}>Capital gains do not go in your quarterly updates.</strong> Those cover self-employment and property income only. Gains go in your tax return, after the tax year ends on 5 April.</p>
    }>
      <h2 className="mt-12 mb-4" style={guideH2}>When to report a gain</h2>
      <GuideTable head={['What you sold', 'When you report it', 'In your tax return too?']} rows={[
        ['A UK home that is not your main home, with tax to pay', 'Within 60 days of completing the sale', 'Yes. HMRC says it adds these for you, so check they are there'],
        ['Shares, crypto or other assets', 'After the tax year, or sooner with HMRC’s “real time” service', 'Yes, you add them yourself'],
      ]} />
      <p className="mt-3" style={guideText}>These rules are for people who live in the UK. If you do not, you must report every sale of UK property or land.</p>

      <h2 className="mt-12 mb-3" style={guideH2}>What MTD Buddy does today</h2>
      <p style={guideText}>MTD Buddy sends your quarterly updates, and gains do not affect those. It cannot send capital gains to HMRC yet. If you have gains to report for 2026 to 2027, you will need software that covers them for your tax return, which is due by 31 January 2028.</p>
      <p className="mt-3" style={guideText}>Would it help if we worked the gains out for you? <Link href="/pricing#addons-h" style={guideLink}>Tell us on the pricing page</Link>.</p>

      <h2 className="mt-12 mb-3" style={guideH2}>What to keep now</h2>
      <ul className="space-y-2" style={{ ...guideText, listStyle: 'disc', paddingLeft: '1.25rem' }}>
        <li>What you paid, and the date you bought it</li>
        <li>What you sold it for, and the date of the sale</li>
        <li>Costs of buying, selling and improving it, such as fees</li>
        <li>Any losses, because you may be able to set them against gains</li>
      </ul>

      <div className="mt-10"><StartFreeCard placement="capital_gains" /></div>
      <FaqSection faqs={faqs} pageUrl={CANONICAL} heading="Common questions" />
      <p className="mt-10 text-sm" style={{ color: '#6B6256', lineHeight: 1.6 }}>
        Sources, checked on 30 December 2026: GOV.UK, <a href={RETURN} target="_blank" rel="noopener noreferrer" style={{ color: '#A04E1C' }}>Submit your tax return</a>, <a href={CGT} target="_blank" rel="noopener noreferrer" style={{ color: '#A04E1C' }}>Capital Gains Tax</a> and <a href={REPORT} target="_blank" rel="noopener noreferrer" style={{ color: '#A04E1C' }}>Report and pay your Capital Gains Tax</a>. General information, not tax advice.
      </p>
    </GuideShell>
  );
}
