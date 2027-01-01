import { SITE_CARD } from '@/lib/og-card';
import type { Metadata } from 'next';
import Link from 'next/link';
import { pageTitle } from '@/lib/seo-meta';
import GuideShell, { GuideTable, guideH2, guideLink, guideText } from '@/components/GuideShell';
import StartFreeCard from '@/components/StartFreeCard';
import FaqSection, { type Faq } from '@/components/FaqSection';

// Making Tax Digital from April 2027, the £30,000 group (E-261227-03).
// Rules from GOV.UK, checked 2026-12-27: "Check when to sign up", "Work out
// your qualifying income" and "Penalties for Making Tax Digital".

const CANONICAL = 'https://mtdbuddy.com/mtd-april-2027';
const WHEN = 'https://www.gov.uk/guidance/check-when-to-sign-up-for-making-tax-digital-for-income-tax';
const INCOME = 'https://www.gov.uk/guidance/work-out-your-qualifying-income-for-making-tax-digital-for-income-tax';

export const metadata: Metadata = {
  title: pageTitle('MTD from April 2027: The £30,000 Limit'),
  description: 'Sole traders and landlords with 2025/26 income over £30,000 start Making Tax Digital on 6 April 2027. How to work out your income, and what to do before then.',
  alternates: { canonical: CANONICAL },
  openGraph: { images: SITE_CARD, type: 'article', url: CANONICAL, title: 'Making Tax Digital from April 2027: are you over £30,000?', description: 'How the limit is worked out, with examples, and what to do before April.' },
};

const faqs: Faq[] = [
  { q: 'Is the £30,000 my profit?', a: 'No. It is your total income from self-employment and property before any expenses. A sole trader with £34,000 of sales and £15,000 of costs is over the limit.' },
  { q: 'I have a job as well. Do my wages count?', a: 'No. Wages, pensions, dividends and savings interest do not count towards the limit. They still go on your tax return.' },
  { q: 'What if I do not get a letter from HMRC?', a: 'You still have to check for yourself. HMRC says it is your responsibility to work out if you need to join, even without a letter.' },
  { q: 'Will I get a penalty for a late quarterly update in my first year?', a: 'No. HMRC says there are no penalty points for late quarterly updates in your first tax year if you have to join on 6 April 2027. You still have to send them all before you can submit your tax return.' },
  { q: 'Can I start before April 2027?', a: 'Yes, you may be able to sign up voluntarily. It gives you time to practise, but you then follow the rules for volunteers, so read those on GOV.UK first.' },
  { q: 'My income will be lower next year. Do I still have to join?', a: 'Yes, if your 2025/26 return shows more than £30,000. If all your self-employment and property income has stopped, tell HMRC before the tax year starts.' },
];

export default function April2027Page() {
  return (
    <GuideShell title="Making Tax Digital from April 2027: are you over £30,000?" intro={
      <p>You start on <strong style={{ color: '#1C1208' }}>6 April 2027</strong> if your income from self-employment and property was over £30,000 in 2025/26. HMRC checks this on the tax return you send by 31 January 2027, so you can find out now.</p>
    }>
      <h2 className="mt-12 mb-4" style={guideH2}>Which year counts</h2>
      <GuideTable head={['Tax return', 'Income over', 'You start on']} rows={[
        ['2024/25', '£50,000', '6 April 2026'],
        ['2025/26', '£30,000', '6 April 2027'],
        ['2026/27', '£20,000', '6 April 2028'],
      ]} />

      <h2 className="mt-12 mb-3" style={guideH2}>How to work out your income</h2>
      <p style={guideText}>Add up everything you were paid from self-employment and rent, before taking off expenses. Use your own share if you own a property jointly.</p>
      <div className="mt-4"><GuideTable head={['Example', 'Income that counts', 'Start in April 2027?']} rows={[
        ['Decorator with £38,000 of sales and £12,000 of costs', '£38,000', 'Yes'],
        ['Employee on £45,000 with £9,000 of freelance work', '£9,000', 'No'],
        ['Tutor earning £19,000, with £13,000 of rent', '£32,000', 'Yes'],
        ['Couple sharing £50,000 of rent equally', '£25,000 each', 'No'],
      ]} /></div>
      <p className="mt-3" style={guideText}>If a letting agent or co-owner only tells you your share after expenses, HMRC uses that figure. See <Link href="/mtd-jointly-owned-property" style={guideLink}>joint property</Link>, or <Link href="/mtd-employed-and-self-employed" style={guideLink}>a job and a side business</Link>. Some people are <Link href="/mtd-exemption-checker" style={guideLink}>exempt</Link>, whatever their income.</p>

      <h2 className="mt-12 mb-3" style={guideH2}>What changes for you</h2>
      <ul className="space-y-2" style={{ ...guideText, listStyle: 'disc', paddingLeft: '1.25rem' }}>
        <li>You keep your income and expenses in software or a linked spreadsheet.</li>
        <li>You send HMRC a summary four times a year. The first one, for 6 April to 5 July 2027, is due by 7 August 2027.</li>
        <li>You still send one tax return a year and pay on the same dates as now.</li>
        <li>Your 2026/27 return, due by 31 January 2028, is done the way you do it today.</li>
      </ul>

      <p className="mt-3" style={guideText}>HMRC plans to write to people in this group in February and March 2027. <Link href="/hmrc-mtd-letter" style={guideLink}>See what its letters mean</Link>.</p>

      <h2 className="mt-12 mb-3" style={guideH2}>What to do before April</h2>
      <ol className="space-y-2" style={{ ...guideText, listStyle: 'decimal', paddingLeft: '1.25rem' }}>
        <li>Send your 2025/26 return by 31 January 2027 and note your income before expenses.</li>
        <li>If it is over £30,000, choose software. HMRC does not provide any itself, but there are free options.</li>
        <li><Link href="/how-to-sign-up-for-making-tax-digital" style={guideLink}>Sign up on GOV.UK</Link>. Choosing software does not sign you up.</li>
        <li>Keep your records in the software from 6 April 2027.</li>
      </ol>

      <div className="mt-10"><StartFreeCard placement="april_2027" /></div>
      <FaqSection faqs={faqs} pageUrl={CANONICAL} heading="Common questions" />
      <p className="mt-10 text-sm" style={{ color: '#6B6256', lineHeight: 1.6 }}>
        Sources, checked on 27 December 2026: GOV.UK, <a href={WHEN} target="_blank" rel="noopener noreferrer" style={{ color: '#A04E1C' }}>Check when to sign up</a> and <a href={INCOME} target="_blank" rel="noopener noreferrer" style={{ color: '#A04E1C' }}>Work out your qualifying income</a>. General information, not tax advice.
      </p>
    </GuideShell>
  );
}
