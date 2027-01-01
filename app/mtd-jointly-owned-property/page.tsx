import { SITE_CARD } from '@/lib/og-card';
import type { Metadata } from 'next';
import Link from 'next/link';
import { pageTitle } from '@/lib/seo-meta';
import GuideShell, { GuideTable, guideH2, guideLink, guideText } from '@/components/GuideShell';
import StartFreeCard from '@/components/StartFreeCard';
import FaqSection, { type Faq } from '@/components/FaqSection';

// Making Tax Digital for joint owners (E-261228-02). Rules checked 2026-12-28
// on GOV.UK: "Work out your qualifying income", "Send quarterly updates" and
// section 1 of the digital record-keeping direction.

const CANONICAL = 'https://mtdbuddy.com/mtd-jointly-owned-property';
const INCOME = 'https://www.gov.uk/guidance/work-out-your-qualifying-income-for-making-tax-digital-for-income-tax';
const UPDATES = 'https://www.gov.uk/guidance/use-making-tax-digital-for-income-tax/send-quarterly-updates';
const DIRECTION = 'https://www.gov.uk/government/publications/digital-record-keeping-notice-for-making-tax-digital-for-income-tax/making-tax-digital-for-income-tax-digital-record-keeping-notice';

export const metadata: Metadata = {
  title: pageTitle('MTD for Jointly Owned Rental Property'),
  description: 'Own a rental property with someone else? How your share counts towards the Making Tax Digital limit, what each owner sends, and two rules that save you work.',
  alternates: { canonical: CANONICAL },
  openGraph: { images: SITE_CARD, type: 'article', url: CANONICAL, title: 'Making Tax Digital when you own a property jointly', description: 'Whose income counts, who sends what, and two rules that save you work.' },
};

const faqs: Faq[] = [
  { q: 'Can one of us send the updates for both owners?', a: 'No. Each owner who is in Making Tax Digital sends their own update for their own share. You can share the same spreadsheet or letting agent statement to work from.' },
  { q: 'My wife is over the limit and I am not. Do we both join?', a: 'No. HMRC looks at each person separately. Only the one over the limit has to join, and only for their own share.' },
  { q: 'Our letting agent only tells us the rent after fees. What do I use?', a: 'If you are only told your share after expenses, HMRC uses that figure to check whether you are over the limit.' },
  { q: 'Do my records have to be linked to the other owner’s?', a: 'No. HMRC says joint landlords do not need to link their digital records to each other’s.' },
  { q: 'What if I also own a property on my own?', a: 'The two simpler rules only cover the joint property. For a property you own alone, record each item and include income and expenses in every update. All of your UK property goes in one update.' },
];

export default function JointPropertyPage() {
  return (
    <GuideShell title="Making Tax Digital when you own a property jointly" intro={
      <p>Only <strong style={{ color: '#1C1208' }}>your own share</strong> of the rent counts. Each owner is checked separately, and each owner who is over the limit sends their own updates.</p>
    }>
      <h2 className="mt-12 mb-3" style={guideH2}>Are you over the limit?</h2>
      <p style={guideText}>Add your share of the rent, before expenses, to any other rent and self-employment income you have. Wages and pensions do not count.</p>
      <div className="mt-4"><GuideTable head={['Example', 'Income that counts', 'When you start']} rows={[
        ['Two owners share £50,000 of rent equally, no other income', '£25,000 each', 'April 2028, if 2026/27 is also over £20,000'],
        ['You get £18,000 of joint rent and £16,000 from self-employment', '£34,000', 'April 2027, if this was 2025/26'],
        ['You get £12,000 of joint rent and a £60,000 salary', '£12,000', 'Not on these figures'],
      ]} /></div>
      <p className="mt-3" style={guideText}>The limits are £50,000 from April 2026, £30,000 from April 2027 and £20,000 from April 2028. <Link href="/mtd-april-2027" style={guideLink}>See which tax return counts</Link>.</p>

      <h2 className="mt-12 mb-3" style={guideH2}>Two rules that save you work</h2>
      <ul className="space-y-3" style={{ ...guideText, listStyle: 'disc', paddingLeft: '1.25rem' }}>
        <li><strong style={{ color: '#1C1208' }}>You can leave expenses until the end of the year.</strong> Your quarterly updates can show only the income from the joint property. You then add your share of the expenses after the tax year ends, by sending the fourth update again before your tax return.</li>
        <li><strong style={{ color: '#1C1208' }}>You can record totals instead of every payment.</strong> If you leave expenses out, one entry for each type of income in the quarter is enough, and one entry for each type of expense for the whole year.</li>
      </ul>
      <p className="mt-3" style={guideText}>Both are optional, and each owner can choose for themselves.</p>

      <h2 className="mt-12 mb-3" style={guideH2}>What to do each quarter</h2>
      <ol className="space-y-2" style={{ ...guideText, listStyle: 'decimal', paddingLeft: '1.25rem' }}>
        <li>Get the rent figures for the period from your letting agent or the other owner.</li>
        <li>Work out your share.</li>
        <li>Enter your share in your own software, with any other UK property you have.</li>
        <li>Send the update. The next one is due by 7 February 2027.</li>
      </ol>
      <p className="mt-3" style={guideText}>In MTD Buddy you enter your own share. It does not split the rent between owners for you.</p>

      <div className="mt-10"><StartFreeCard placement="joint_property" /></div>
      <FaqSection faqs={faqs} pageUrl={CANONICAL} heading="Common questions" />
      <p className="mt-10 text-sm" style={{ color: '#6B6256', lineHeight: 1.6 }}>
        Sources, checked on 28 December 2026: GOV.UK, <a href={INCOME} target="_blank" rel="noopener noreferrer" style={{ color: '#A04E1C' }}>Work out your qualifying income</a>, <a href={UPDATES} target="_blank" rel="noopener noreferrer" style={{ color: '#A04E1C' }}>Send quarterly updates</a> and the <a href={DIRECTION} target="_blank" rel="noopener noreferrer" style={{ color: '#A04E1C' }}>digital record-keeping direction</a>. General information, not tax advice.
      </p>
    </GuideShell>
  );
}
