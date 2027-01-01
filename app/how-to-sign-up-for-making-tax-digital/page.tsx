import { SITE_CARD } from '@/lib/og-card';
import type { Metadata } from 'next';
import Link from 'next/link';
import { pageTitle } from '@/lib/seo-meta';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';
import StartFreeCard from '@/components/StartFreeCard';
import FaqSection, { type Faq } from '@/components/FaqSection';
import { getMtdStatus } from '@/lib/mtd-status';

// How to sign up for Making Tax Digital for Income Tax (E-261226-03). Written
// from GOV.UK "Sign up for Making Tax Digital for Income Tax", 2026-12-26.
// Signing up happens on GOV.UK; it is the step our users miss before the app
// can read their HMRC periods (error CLIENT_OR_AGENT_NOT_AUTHORISED).

export const revalidate = 3600;

const CANONICAL = 'https://mtdbuddy.com/how-to-sign-up-for-making-tax-digital';
const SIGN_UP = 'https://www.gov.uk/guidance/sign-up-for-making-tax-digital-for-income-tax';
const link = { color: '#A04E1C' } as const;
const h2 = { fontFamily: 'var(--font-display), Playfair Display, Georgia, serif', fontSize: '1.5rem', fontWeight: 700 } as const;
const p = { color: '#4A4035', lineHeight: 1.7 } as const;
const list = { ...p, paddingLeft: '1.25rem' } as const;

export const metadata: Metadata = {
  title: pageTitle('How to Sign Up for Making Tax Digital'),
  description: 'Sign up for Making Tax Digital for Income Tax on GOV.UK: who should do it now, what to have ready, and what to do straight after.',
  alternates: { canonical: CANONICAL },
  openGraph: { images: SITE_CARD, type: 'article', url: CANONICAL, title: 'How to sign up for Making Tax Digital for Income Tax', description: 'What to have ready, the steps, and what to do next.' },
};

const faqs: Faq[] = [
  { q: 'Do I sign up with HMRC or with my software?', a: 'Both, and they are separate. You sign up for Making Tax Digital on GOV.UK. Then you create an account with your software and give it permission to talk to HMRC.' },
  { q: 'HMRC wrote to say it has signed me up. Do I do it again?', a: 'No. Check that your income sources are right in the HMRC service, then connect your software.' },
  { q: 'I am late. Is there a penalty for signing up now?', a: 'There are no penalty points for late quarterly updates in your first tax year if you had to start in April 2026 or April 2027. You still need to send the updates you missed. Penalties for a late tax return or late payment still apply.' },
  { q: 'Can my accountant sign me up?', a: 'Yes. If you use an agent, they can sign you up instead.' },
  { q: 'Can I sign up before I have to?', a: 'Yes. You can volunteer for the current tax year or the next one. If you join partway through a year, you send the updates you have missed for that year.' },
  { q: 'Do I still send a Self Assessment return?', a: 'Yes, for the tax year before you start. If you started in April 2026, your 2025/26 return is still due by 31 January 2027.' },
];

export default function SignUpGuidePage() {
  const { dueQuarter } = getMtdStatus();
  return (
    <div className="flex flex-col min-h-screen" style={{ backgroundColor: '#FDFCF8', color: '#1C1208', fontFamily: 'var(--font-body), DM Sans, system-ui, sans-serif' }}>
      <SiteHeader />
      <main id="main-content" className="flex-grow w-full max-w-3xl mx-auto px-4 sm:px-6 py-10 sm:py-16">
        <h1 style={{ ...h2, fontSize: 'clamp(1.75rem, 5vw, 2.6rem)', lineHeight: 1.15, letterSpacing: '-0.02em', marginBottom: '1rem' }}>How to sign up for Making Tax Digital for Income Tax</h1>
        <p className="text-base sm:text-lg" style={p}>
          You sign up on GOV.UK with your Self Assessment sign-in, then connect software.
          {dueQuarter && <> If you had to start in April 2026, your next update is due by <strong style={{ color: '#1C1208' }}>{dueQuarter.deadlineLabel}</strong>.</>}
        </p>
        <p className="mt-6">
          <a href={SIGN_UP} target="_blank" rel="noopener noreferrer" className="inline-flex items-center px-6 py-3 rounded-full text-sm font-semibold" style={{ border: '1.5px solid #1C1208', color: '#1C1208', minHeight: '44px' }}>Go to the sign-up page on GOV.UK</a>
        </p>

        <h2 className="mt-12 mb-3" style={h2}>Who should sign up now</h2>
        <ul className="space-y-2" style={{ ...list, listStyle: 'disc' }}>
          <li><strong style={{ color: '#1C1208' }}>Over £50,000 in 2024/25:</strong> sign up now, unless HMRC has already signed you up.</li>
          <li><strong style={{ color: '#1C1208' }}>Over £30,000 in 2025/26:</strong> sign up before 6 April 2027.</li>
          <li><strong style={{ color: '#1C1208' }}>Over £20,000 in 2026/27:</strong> you start on 6 April 2028. You can join earlier if you want to.</li>
        </ul>
        <p className="mt-3" style={p}>These are your self-employed and rental income added together, before expenses. <Link href="/mtd-exemption-checker" style={link}>Check whether you are exempt</Link> first.</p>

        <h2 className="mt-12 mb-3" style={h2}>What to have ready</h2>
        <ul className="space-y-2" style={{ ...list, listStyle: 'disc' }}>
          <li>The user ID and password you use for Self Assessment</li>
          <li>Your business name, address and trade, if you are a sole trader</li>
          <li>The date you started trading or renting out property, if that was within the last 2 tax years</li>
          <li>The tax year you want to start from</li>
          <li>Your passport or driving licence and a mobile phone, in case HMRC asks you to prove who you are</li>
        </ul>
        <p className="mt-3" style={p}>You must be registered for Self Assessment and have sent a tax return in the last 2 years.</p>

        <h2 className="mt-12 mb-3" style={h2}>The steps</h2>
        <ol className="space-y-2" style={{ ...list, listStyle: 'decimal' }}>
          <li>Open the GOV.UK sign-up page and sign in.</li>
          <li>Prove your identity if you are asked to.</li>
          <li>Check every business and property HMRC lists. Add any that are missing, including ones that have stopped since your last return.</li>
          <li>Confirm the tax year you are starting from.</li>
          <li>Create an account with your software and give it permission on GOV.UK.</li>
          <li>Send any updates you have missed for the year so far.</li>
        </ol>

        <h2 className="mt-12 mb-3" style={h2}>If your software says you are not authorised</h2>
        <p style={p}>This often means the GOV.UK sign-up is not finished, or you signed in with a different Government Gateway user ID. Check that you signed up with the same National Insurance number and sign-in, then try again.</p>
        <div className="mt-10"><StartFreeCard placement="signup_guide" /></div>

        <FaqSection faqs={faqs} pageUrl={CANONICAL} heading="Common questions" />
        <p className="mt-10 text-sm" style={{ color: '#6B6256', lineHeight: 1.6 }}>
          Source: <a href={SIGN_UP} target="_blank" rel="noopener noreferrer" style={link}>GOV.UK, Sign up for Making Tax Digital for Income Tax</a>. General information, not tax advice. MTD Buddy is not part of HMRC.
        </p>
      </main>
      <SiteFooter />
    </div>
  );
}
