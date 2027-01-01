import { SITE_CARD } from '@/lib/og-card';
import type { Metadata } from 'next';
import Link from 'next/link';
import { pageTitle } from '@/lib/seo-meta';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';
import StartFreeCard from '@/components/StartFreeCard';
import FaqSection, { type Faq } from '@/components/FaqSection';
import ExemptionChecker from './ExemptionChecker';

// "Am I exempt from Making Tax Digital?" (E-261226-02).

const CANONICAL = 'https://mtdbuddy.com/mtd-exemption-checker';
const SOURCE = 'https://www.gov.uk/guidance/find-out-if-you-can-get-an-exemption-from-making-tax-digital-for-income-tax';
const link = { color: '#A04E1C' } as const;
const h2 = { fontFamily: 'var(--font-display), Playfair Display, Georgia, serif', fontSize: '1.5rem', fontWeight: 700 } as const;
const p = { color: '#4A4035', lineHeight: 1.7 } as const;

export const metadata: Metadata = {
  title: pageTitle('Am I Exempt from Making Tax Digital?'),
  description: 'Check if you are exempt from Making Tax Digital for Income Tax, including the changes announced at Autumn Budget 2026. Free, no signup.',
  alternates: { canonical: CANONICAL },
  openGraph: { images: SITE_CARD, type: 'website', url: CANONICAL, title: 'Am I exempt from Making Tax Digital?', description: 'One question, with the rules from GOV.UK.' },
};

const faqs: Faq[] = [
  { q: 'Do exempt people still send a tax return?', a: 'Yes. If you are exempt from Making Tax Digital, you carry on reporting your income in a Self Assessment tax return.' },
  { q: 'Can I be exempt because I am not good with computers?', a: 'Not for that reason alone. HMRC will not accept an application just because you do not know accounting software, used to file on paper or have few records. It may accept one if your age, health or disability stops you from using a computer, tablet or smartphone.' },
  { q: 'How do I apply for an exemption?', a: 'Call or write to HMRC. You need your National Insurance number, name, address and the reasons you should be exempt. If you are digitally excluded, also say how you send your tax return now.' },
  { q: 'I have already signed up. What do I do while I wait?', a: 'Keep using Making Tax Digital until HMRC replies.' },
  { q: 'My income has dropped below the limit. Can I stop?', a: 'Once you are using Making Tax Digital, you can choose to leave when your income has been below the limit for 3 tax years in a row.' },
];

export default function ExemptionPage() {
  return (
    <div className="flex flex-col min-h-screen" style={{ backgroundColor: '#FDFCF8', color: '#1C1208', fontFamily: 'var(--font-body), DM Sans, system-ui, sans-serif' }}>
      <SiteHeader />
      <main id="main-content" className="flex-grow w-full max-w-3xl mx-auto px-4 sm:px-6 py-10 sm:py-16">
        <h1 style={{ ...h2, fontSize: 'clamp(1.75rem, 5vw, 2.6rem)', lineHeight: 1.15, letterSpacing: '-0.02em', marginBottom: '1rem' }}>Am I exempt from Making Tax Digital?</h1>
        <p className="text-base sm:text-lg mb-8" style={p}>Some people are exempt from Making Tax Digital for Income Tax automatically. Others have to ask HMRC. Pick the line that fits you.</p>
        <ExemptionChecker />

        <h2 className="mt-12 mb-3" style={h2}>What changed at Autumn Budget 2026</h2>
        <p style={p}>The government said these people are now exempt until further notice:</p>
        <ul className="space-y-2 mt-3" style={{ ...p, listStyle: 'disc', paddingLeft: '1.25rem' }}>
          <li>People eligible for qualifying care relief, such as foster carers</li>
          <li>Foreign entertainers and sportspeople who are not UK residents</li>
          <li>People HMRC cannot offer a digital service to, for example because they are insolvent and blocked from signing up</li>
        </ul>
        <p className="mt-3" style={p}>If you move abroad in 2026/27, or expect to be a non-resident in 2027/28, you are also exempt until your residence status is confirmed.</p>
        <p className="mt-3" style={p}>Not exempt? Here is <Link href="/how-to-sign-up-for-making-tax-digital" style={{ ...link, fontWeight: 600 }}>how to sign up</Link>.</p>
        <div className="mt-10"><StartFreeCard placement="exemption" /></div>

        <FaqSection faqs={faqs} pageUrl={CANONICAL} heading="Common questions" />
        <p className="mt-10 text-sm" style={{ color: '#6B6256', lineHeight: 1.6 }}>
          Source: <a href={SOURCE} target="_blank" rel="noopener noreferrer" style={link}>GOV.UK, exemptions from Making Tax Digital for Income Tax</a>, as updated on 10 December 2026. General information, not tax advice. HMRC decides who is exempt.
        </p>
      </main>
      <SiteFooter />
    </div>
  );
}
