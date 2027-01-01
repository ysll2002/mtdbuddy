import { SITE_CARD } from '@/lib/og-card';
import type { Metadata } from 'next';
import Link from 'next/link';
import { pageTitle } from '@/lib/seo-meta';
import GuideShell, { GuideTable, guideH2, guideLink, guideText } from '@/components/GuideShell';
import StartFreeCard from '@/components/StartFreeCard';
import FaqSection, { type Faq } from '@/components/FaqSection';

// "I have a letter from HMRC about Making Tax Digital. Which one is it, and
// what do I do?" (E-270101-01). The mailing dates are from HMRC's software
// developer newsletter, edition 10, published 31 December 2026.

const CANONICAL = 'https://mtdbuddy.com/hmrc-mtd-letter';
const NEWSLETTER = 'https://www.gov.uk/government/publications/edition-10-making-tax-digital-for-income-tax-software-developer-newsletter/edition-10-making-tax-digital-for-income-tax-software-developer-newsletter';
const WHEN = 'https://www.gov.uk/guidance/check-when-to-sign-up-for-making-tax-digital-for-income-tax';

export const metadata: Metadata = {
  title: pageTitle('HMRC Letter About Making Tax Digital'),
  description: 'Had a letter from HMRC about Making Tax Digital for Income Tax? See which letter it is, when you have to start, and what to do next.',
  alternates: { canonical: CANONICAL },
  openGraph: { images: SITE_CARD, type: 'article', url: CANONICAL, title: 'HMRC letter about Making Tax Digital: what to do', description: 'Which letter you have, when you start, and what to do next.' },
};

const faqs: Faq[] = [
  { q: 'Is the letter a bill or a penalty?', a: 'No. It tells you about a change in how you report your income. Your tax bill and payment dates stay the same.' },
  { q: 'I have not had a letter. Am I safe to ignore this?', a: 'No. HMRC says it is up to you to check whether you have to join, even if it has not written to you.' },
  { q: 'The letter says I need software. Does HMRC provide it?', a: 'No. You choose it yourself. Some software is free. MTD Buddy is free if you file your own tax.' },
  { q: 'I have an accountant. Do I need to do anything?', a: 'Send them a copy of the letter. They can sign you up and send the updates for you, once you have authorised them for Making Tax Digital.' },
  { q: 'How do I know the letter is real?', a: 'Do not use links or phone numbers from a message you are unsure about. Go to GOV.UK yourself, or sign in to your HMRC online account. HMRC will not ask for your password by phone, text or email.' },
];

export default function HmrcMtdLetterPage() {
  return (
    <GuideShell title="HMRC letter about Making Tax Digital: what to do" intro={
      <p><strong style={{ color: '#1C1208' }}>The letter is not a bill.</strong> It means HMRC thinks you have to use Making Tax Digital for Income Tax, now or from April 2027. Check your start date first, then choose software and sign up.</p>
    }>
      <h2 className="mt-12 mb-4" style={guideH2}>Which letter do you have?</h2>
      <GuideTable head={['When it was sent', 'Who gets it', 'When you start']} rows={[
        ['From September 2026', 'People HMRC has signed up itself, because their 2024/25 income was over £50,000', 'You have already started'],
        ['Late December 2026', 'People without an accountant, picked from their 2024/25 tax return. It helps you prepare and choose software', '6 April 2027, if your 2025/26 income is over £30,000'],
        ['February to March 2027', 'Everyone who has to join next, based on their 2025/26 tax return', '6 April 2027'],
        ['After March 2027', 'People who sent their tax return late', 'The date in the letter'],
      ]} />
      <p className="mt-3" style={guideText}>If HMRC says it has already signed you up, <Link href="/hmrc-signed-me-up-for-mtd" style={guideLink}>read what that means</Link>.</p>

      <h2 className="mt-12 mb-3" style={guideH2}>Check that it applies to you</h2>
      <p style={guideText}>Add up your income from self-employment and rent, before taking off expenses. Wages and pensions do not count. You start in April 2027 if the total on your 2025/26 return is over £30,000. If your 2024/25 total was over £50,000, you should have started in April 2026.</p>
      <p className="mt-3" style={guideText}>You can <Link href="/mtd-deadline-checker" style={guideLink}>check your start date</Link> in under a minute. Some people are <Link href="/mtd-exemption-checker" style={guideLink}>exempt</Link>, whatever their income.</p>

      <h2 className="mt-12 mb-3" style={guideH2}>What to do next</h2>
      <ol className="space-y-2" style={{ ...guideText, listStyle: 'decimal', paddingLeft: '1.25rem' }}>
        <li>Choose software that works with Making Tax Digital for Income Tax.</li>
        <li><Link href="/how-to-sign-up-for-making-tax-digital" style={guideLink}>Sign up on GOV.UK</Link>, unless HMRC has already done it. Choosing software does not sign you up.</li>
        <li>Keep a digital record of each sale and cost from your start date.</li>
        <li>Send HMRC a summary four times a year. <Link href="/mtd-quarterly-update-deadlines" style={guideLink}>See the deadlines</Link>.</li>
      </ol>

      <h2 className="mt-12 mb-3" style={guideH2}>Penalties in the first year</h2>
      <p style={guideText}>If you have to join on 6 April 2027, you get no penalty points for late quarterly updates in 2027/28. You still have to send them all before your tax return, and a late tax return still counts.</p>

      <div className="mt-10"><StartFreeCard placement="hmrc_letter" /></div>
      <FaqSection faqs={faqs} pageUrl={CANONICAL} heading="Common questions" />
      <p className="mt-10 text-sm" style={{ color: '#6B6256', lineHeight: 1.6 }}>
        Sources, checked on 1 January 2027: GOV.UK, <a href={NEWSLETTER} target="_blank" rel="noopener noreferrer" style={{ color: '#A04E1C' }}>HMRC’s December 2026 newsletter for software developers</a> and <a href={WHEN} target="_blank" rel="noopener noreferrer" style={{ color: '#A04E1C' }}>Check when to sign up</a>. General information, not tax advice.
      </p>
    </GuideShell>
  );
}
