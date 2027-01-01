import { SITE_CARD } from '@/lib/og-card';
import type { Metadata } from 'next';
import Link from 'next/link';
import { pageTitle } from '@/lib/seo-meta';
import GuideShell, { guideH2, guideLink, guideText } from '@/components/GuideShell';
import StartFreeCard from '@/components/StartFreeCard';
import FaqSection, { type Faq } from '@/components/FaqSection';

// What HMRC's Making Tax Digital errors mean for the person who sees them
// (E-261227-02). Codes are HMRC's own, from its published API documentation.
// The causes are the ones we have handled; where one is a guess, say so.

const CANONICAL = 'https://mtdbuddy.com/hmrc-mtd-error-messages';

export const metadata: Metadata = {
  title: pageTitle('HMRC MTD Error Messages and What to Do'),
  description: 'Your software says HMRC rejected your Making Tax Digital update? What the common Income Tax error codes mean in plain English, and how to fix each one.',
  alternates: { canonical: CANONICAL },
  openGraph: { images: SITE_CARD, type: 'article', url: CANONICAL, title: 'HMRC rejected my MTD update: what the error means', description: 'Common Making Tax Digital error codes in plain English.' },
};

const errors: { id: string; title: string; code: string; means: string; fix: string[] }[] = [
  { id: 'not-authorised', title: 'Client or agent not authorised', code: 'CLIENT_OR_AGENT_NOT_AUTHORISED',
    means: 'HMRC will not let this sign-in see Making Tax Digital records for this National Insurance number. Most often you have a Self Assessment account but have not signed up for Making Tax Digital for Income Tax, which is a separate step.',
    fix: ['Sign up on GOV.UK if you have not done it yet.', 'If you signed up in the last few days, wait up to 72 hours and try again.', 'Check the National Insurance number for typing mistakes.', 'Make sure you signed in with your own Government Gateway account, not a company or an agent one.'] },
  { id: 'too-early', title: 'Cannot submit data more than 10 days before end of Period', code: 'RULE_EARLY_DATA_SUBMISSION_NOT_ACCEPTED',
    means: 'You tried to send a quarterly update before HMRC would take it. You can send one up to 10 days before the period ends, if you expect no more income or expenses. HMRC does not say how it counts the 10 days, so allow an extra day. On 30 December 2026, 6 days before the end, HMRC accepted one.',
    fix: ['Try again the next day, or wait until the period has ended.', 'Keep your figures as they are. Nothing was filed, and there is no penalty for trying.'] },
  { id: 'no-obligations', title: 'No obligations found', code: 'NO_OBLIGATIONS_FOUND',
    means: 'HMRC has no update periods for the type of business your software asked about. A landlord with no self-employment gets this when the software asks about self-employment, and the other way round.',
    fix: ['Check that your software is set to the right type of income: self-employment or UK property.', 'Sign in to your HMRC online account and check that the business is listed under Making Tax Digital for Income Tax.', 'If it is missing, contact HMRC and ask them to add it.'] },
  { id: 'year-not-ended', title: 'Tax year not ended', code: 'RULE_TAX_YEAR_NOT_ENDED',
    means: 'The step you chose belongs to the end of the year, such as claiming a loss or making the final adjustments. HMRC takes these after 5 April.',
    fix: ['Leave it until 6 April or later.', 'If a quarterly update is what you meant to send, go back and choose that instead.'] },
  { id: 'obligations-not-met', title: 'Obligations not met', code: 'RULE_OBLIGATIONS_NOT_MET',
    means: 'HMRC is still waiting for something that has to come first, usually one or more quarterly updates for the same tax year.',
    fix: ['Send every quarterly update for the year, including any with no income.', 'Then try the year-end step again.'] },
  { id: 'not-found', title: 'Matching resource not found', code: 'MATCHING_RESOURCE_NOT_FOUND',
    means: 'HMRC has nothing on record for what was asked. When software looks up your balance, it can simply mean there is no balance to show yet. It does not mean an update was lost.',
    fix: ['If you have not filed anything yet, you can usually ignore it.', 'If you expected to see figures, check them in your HMRC online account.'] },
  { id: 'hmrc-down', title: 'Internal server error or service unavailable', code: '500 or 503',
    means: 'The problem is at HMRC’s end, not in your figures.',
    fix: ['Wait an hour and try again.', 'Before you send twice, check your task list or HMRC account to see whether the first attempt went through.'] },
];

const faqs: Faq[] = [
  { q: 'If HMRC rejects my update, has anything been filed?', a: 'No. A rejected update is not saved by HMRC. Fix the cause and send it again.' },
  { q: 'Will I get a penalty because my update was rejected?', a: 'Not for the rejection itself. What matters is whether an accepted update reaches HMRC by the deadline. If you had to join in April 2026 or April 2027, late quarterly updates in your first tax year do not earn penalty points.' },
  { q: 'Who should I contact: HMRC or my software company?', a: 'Start with the software company. HMRC cannot see how your software works. Give them the error code, the time you tried and the reference, often called a correlation ID.' },
];

export default function ErrorMessagesPage() {
  return (
    <GuideShell title="HMRC rejected my MTD update: what the error means" intro={
      <p>When HMRC turns down a Making Tax Digital update, software often shows HMRC&rsquo;s own code. Here is what the common Income Tax ones mean and what to do next. <strong style={{ color: '#1C1208' }}>A rejected update has not been filed</strong>, so you can fix it and send it again.</p>
    }>
      <nav aria-label="Errors on this page" className="mt-8 p-5 rounded-2xl" style={{ backgroundColor: '#F7F2E9' }}>
        <ul className="space-y-1" style={{ listStyle: 'none', padding: 0 }}>
          {errors.map(e => <li key={e.id}><a href={`#${e.id}`} className="block py-1.5" style={guideLink}>{e.title}</a></li>)}
        </ul>
      </nav>
      {errors.map(e => (
        <section key={e.id} id={e.id} className="mt-10" style={{ scrollMarginTop: '6rem' }}>
          <h2 style={guideH2}>{e.title}</h2>
          <p className="mt-1 mb-3 text-sm"><code style={{ color: '#6B6256', overflowWrap: 'anywhere' }}>{e.code}</code></p>
          <p style={guideText}>{e.means}</p>
          <ul className="space-y-1.5 mt-3" style={{ ...guideText, listStyle: 'disc', paddingLeft: '1.25rem' }}>
            {e.fix.map(f => <li key={f}>{f}</li>)}
          </ul>
        </section>
      ))}
      <p className="mt-10" style={guideText}>More help: <Link href="/how-to-sign-up-for-making-tax-digital" style={guideLink}>how to sign up on GOV.UK</Link>, <Link href="/send-mtd-update-early" style={guideLink}>when you can send early</Link> and <Link href="/mtd-quarterly-update-deadlines" style={guideLink}>every deadline</Link>.</p>
      <p className="mt-6" style={guideText}>Did HMRC accept an update that turned out to be wrong? See <Link href="/correct-mtd-quarterly-update" style={guideLink}>how to correct it</Link>.</p>

      <div className="mt-10"><StartFreeCard placement="errors" /></div>
      <FaqSection faqs={faqs} pageUrl={CANONICAL} heading="Common questions" />
      <p className="mt-10 text-sm" style={{ color: '#6B6256', lineHeight: 1.6 }}>
        Codes are from HMRC&rsquo;s <a href="https://developer.service.hmrc.gov.uk/api-documentation" target="_blank" rel="noopener noreferrer" style={{ color: '#A04E1C' }}>published API documentation</a>. The causes are the ones we have come across running MTD Buddy, so yours may differ. General information, not tax advice.
      </p>
    </GuideShell>
  );
}
