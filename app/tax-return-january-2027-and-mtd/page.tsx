import { SITE_CARD } from '@/lib/og-card';
import type { Metadata } from 'next';
import Link from 'next/link';
import { pageTitle } from '@/lib/seo-meta';
import GuideShell, { GuideTable, guideH2, guideLink, guideText } from '@/components/GuideShell';
import StartFreeCard from '@/components/StartFreeCard';
import FaqSection, { type Faq } from '@/components/FaqSection';

// "I am in Making Tax Digital. Do I still file by 31 January 2027?" (E-261227-01)
// Rules from GOV.UK, checked 2026-12-27: "Submit your tax return" and
// "Penalties for Making Tax Digital for Income Tax". MTD Buddy does not file
// the 2025/26 Self Assessment return, and the page says so.

const CANONICAL = 'https://mtdbuddy.com/tax-return-january-2027-and-mtd';
const RETURN = 'https://www.gov.uk/guidance/use-making-tax-digital-for-income-tax/finalise-your-income-tax-position';
const PENALTIES = 'https://www.gov.uk/guidance/penalties-for-making-tax-digital-for-income-tax';

export const metadata: Metadata = {
  title: pageTitle('In MTD? You Still File by 31 January 2027'),
  description: 'If you joined Making Tax Digital in April 2026, you still send a Self Assessment return for 2025/26 by 31 January 2027. What is due when, and which penalties apply.',
  alternates: { canonical: CANONICAL },
  openGraph: { images: SITE_CARD, type: 'article', url: CANONICAL, title: 'In Making Tax Digital? You still file a tax return by 31 January 2027', description: 'What is due in January and February 2027, and where to send it.' },
};

const faqs: Faq[] = [
  { q: 'Do my quarterly updates replace the January return?', a: 'No. Your quarterly updates since April 2026 are for the 2026/27 tax year. The return due on 31 January 2027 is for 2025/26, the year before you joined.' },
  { q: 'Can I file my 2025/26 return with MTD Buddy?', a: 'No. Use HMRC’s own online service, which is free, or other Self Assessment software. MTD Buddy sends your 2026/27 quarterly updates, and your 2026/27 tax return after the tax year ends.' },
  { q: 'What if I volunteered for Making Tax Digital in 2025/26?', a: 'Then your 2025/26 return goes through Making Tax Digital software instead. It has the same deadline, 31 January 2027. Check with your software provider that it covers that year.' },
  { q: 'Which penalties apply if the January return is late?', a: 'The current ones, starting with £100 when you miss the deadline. The new points system starts with your 2026/27 return, which is due by 31 January 2028.' },
  { q: 'Is there a penalty if my quarterly update is late in February?', a: 'Not in your first tax year, if you had to join in April 2026. You still have to send every update before you can submit your 2026/27 tax return.' },
];

export default function JanuaryReturnPage() {
  return (
    <GuideShell title="In Making Tax Digital? You still file a tax return by 31 January 2027" intro={
      <p>If you joined Making Tax Digital in April 2026, <strong style={{ color: '#1C1208' }}>you still send a Self Assessment tax return for 2025/26 in the usual way</strong>. It is due by 31 January 2027. Your next quarterly update is a separate job, due a week later.</p>
    }>
      <h2 className="mt-12 mb-4" style={guideH2}>What is due, and when</h2>
      <GuideTable head={['Due by', 'What', 'Covers', 'Where you send it']} rows={[
        ['31 January 2027', 'Self Assessment tax return', '6 April 2025 to 5 April 2026', 'HMRC online, or Self Assessment software'],
        ['31 January 2027 (payment)', 'Tax you owe for 2025/26, plus any first payment on account', '2025/26 and 2026/27', 'Pay HMRC'],
        ['7 February 2027', 'Quarterly update', '6 April 2026 to 5 January 2027', 'Making Tax Digital software'],
        ['7 May 2027', 'Quarterly update', '6 April 2026 to 5 April 2027', 'Making Tax Digital software'],
        ['31 January 2028', 'Tax return for 2026/27', '6 April 2026 to 5 April 2027', 'Making Tax Digital software'],
      ]} />
      <p className="mt-3 text-sm" style={{ color: '#6B6256', lineHeight: 1.6 }}>Quarterly periods are the standard ones. If you chose calendar quarters, yours end on 31 December and 31 March, with the same deadlines.</p>

      <h2 className="mt-12 mb-3" style={guideH2}>Why there are two systems this year</h2>
      <p style={guideText}>Making Tax Digital starts from a tax year, not from a date on your return. Joining in April 2026 means 2026/27 is your first year. The year before is finished off the old way, so this January you do both: the last ordinary return, then an update for the new year.</p>
      <p className="mt-3" style={guideText}>From the next return on, everything goes through your software. You will not fill in the HMRC online form for 2026/27.</p>

      <h2 className="mt-12 mb-3" style={guideH2}>A sensible order for January</h2>
      <ol className="space-y-2" style={{ ...guideText, listStyle: 'decimal', paddingLeft: '1.25rem' }}>
        <li>Finish the 2025/26 return first. It has the earlier deadline, and it is the one with a £100 penalty for being late.</li>
        <li>Check whether you need to make <Link href="/payments-on-account-calculator" style={guideLink}>payments on account</Link>, so the bill is not a surprise.</li>
        <li>Add your income and expenses since 6 April 2026 to your Making Tax Digital software.</li>
        <li>From 6 January, send the quarterly update. It covers the whole tax year so far, up to 5 January.</li>
      </ol>
      <p className="mt-3" style={guideText}>Use the right rates for each year. For example, the flat rate for business miles was 45p in 2025/26 and is <Link href="/mileage-allowance-calculator" style={guideLink}>55p in 2026/27</Link>.</p>

      <h2 className="mt-12 mb-3" style={guideH2}>This return also decides who joins next</h2>
      <p style={guideText}>HMRC looks at your 2025/26 return to see if your income from self-employment and property was over £30,000. If it was, and you are not in Making Tax Digital yet, you <Link href="/mtd-april-2027" style={guideLink}>start in April 2027</Link>.</p>

      <div className="mt-10"><StartFreeCard placement="january_return" /></div>
      <FaqSection faqs={faqs} pageUrl={CANONICAL} heading="Common questions" />
      <p className="mt-10 text-sm" style={{ color: '#6B6256', lineHeight: 1.6 }}>
        Sources, checked on 27 December 2026: GOV.UK, <a href={RETURN} target="_blank" rel="noopener noreferrer" style={{ color: '#A04E1C' }}>Submit your tax return</a> and <a href={PENALTIES} target="_blank" rel="noopener noreferrer" style={{ color: '#A04E1C' }}>Penalties for Making Tax Digital for Income Tax</a>. General information, not tax advice.
      </p>
    </GuideShell>
  );
}
