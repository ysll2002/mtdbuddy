import type { Metadata } from 'next';
import Link from 'next/link';
import SiteFooter from '@/components/SiteFooter';

export const metadata: Metadata = {
  title: 'Terms of Service',
  description: 'Terms of Service for MTD Buddy — the Self Assessment and Making Tax Digital filing platform by Finance Panda Limited.',
  alternates: { canonical: 'https://mtdbuddy.com/terms' },
  robots: { index: false },
};

export default function Terms() {
  return (
    <div className="min-h-screen flex flex-col" style={{ backgroundColor: '#FDFCF8', fontFamily: 'var(--font-body), DM Sans, system-ui, sans-serif' }}>

      {/* Nav */}
      <nav style={{ borderBottom: '1px solid #E8E2DA', backgroundColor: '#FDFCF8' }}>
        <div className="max-w-4xl mx-auto px-6 py-5 flex justify-between items-center">
          <Link href="/" style={{ fontFamily: 'var(--font-display), Playfair Display, Georgia, serif', fontSize: '1.25rem', fontWeight: 700, color: '#A04E1C', textDecoration: 'none' }}>
            MTD Buddy
          </Link>
          <Link href="/" style={{ fontSize: '0.875rem', color: '#6B6256', textDecoration: 'none' }}>← Back to Home</Link>
        </div>
      </nav>

      <main id="main-content" className="flex-grow max-w-4xl mx-auto px-6 py-16 w-full">

        <h1 style={{ fontFamily: 'var(--font-display), Playfair Display, Georgia, serif', fontSize: '2.5rem', fontWeight: 700, color: '#1C1208', marginBottom: '0.5rem' }}>
          Terms of Service
        </h1>
        <p style={{ color: '#6B6256', fontSize: '0.875rem', marginBottom: '3rem' }}>
          Last updated: 30 December 2026
        </p>

        <div style={{ color: '#4A4035', lineHeight: 1.8 }} className="space-y-10">

          <Callout type="warning">
            <strong>You are responsible for your own tax.</strong> Any problem with your tax or with what you file is your responsibility, not the responsibility of MTD Buddy or Finance Panda Limited. Sections 5 and 11 explain this in full. Please read them before you file.
          </Callout>
          <P>
            If you created your account before 30 December 2026, the changes to sections 5 and 11 apply to you 14 days after we email you about them. If you create an account on or after that date, they apply from the start.
          </P>

          {/* 1 */}
          <section>
            <H2>1. About These Terms</H2>
            <P>
              These Terms of Service ("Terms") form a legally binding agreement between you and <strong>Finance Panda Limited</strong>, a company registered in England and Wales, trading as MTD Buddy ("MTD Buddy", "we", "us", "our"). By creating an account or using our platform at mtdbuddy.com, you agree to these Terms in full.
            </P>
            <P>
              If you do not agree, please do not use the Service. We recommend you read these Terms carefully before proceeding.
            </P>
          </section>

          {/* 2 */}
          <section>
            <H2>2. The Service</H2>
            <P>
              MTD Buddy is a software platform that helps UK-based sole traders, freelancers, and contractors to:
            </P>
            <ul style={{ paddingLeft: '1.5rem', marginBottom: '0.75rem' }} className="list-disc space-y-1">
              <li>Keep income and expense records, entered by hand or imported from CSV statements downloaded from their bank</li>
              <li>Categorise expenses using AI-assisted tools</li>
              <li>Connect to HMRC via Government Gateway OAuth</li>
              <li>Prepare and submit Making Tax Digital quarterly updates and VAT returns directly to HMRC</li>
              <li>View their HMRC obligations, calculations, and VAT returns</li>
            </ul>
            <Callout>
              <strong>Not financial advice.</strong> MTD Buddy is a tax filing tool, not a regulated financial adviser or chartered accountant. We help you file the return — the accuracy of the underlying data is your responsibility. For complex tax situations, please consult a qualified accountant.
            </Callout>
          </section>

          {/* 3 */}
          <section>
            <H2>3. Eligibility</H2>
            <P>To use MTD Buddy you must:</P>
            <ul style={{ paddingLeft: '1.5rem', marginBottom: '0.75rem' }} className="list-disc space-y-1">
              <li>Be at least 16 years old</li>
              <li>Be a UK resident or have UK tax obligations</li>
              <li>Be registered for Self Assessment with HMRC</li>
              <li>Have a valid Government Gateway account</li>
            </ul>
          </section>

          {/* 4 */}
          <section>
            <H2>4. Your Account</H2>
            <P>
              You are responsible for maintaining the confidentiality of your login credentials and for all activity that occurs under your account. Notify us immediately at <a href="mailto:support@mtdbuddy.com" style={{ color: '#A04E1C' }}>support@mtdbuddy.com</a> if you suspect unauthorised access.
            </P>
            <P>
              You must provide accurate information when registering. We may suspend or terminate your account if we have reason to believe information you have provided is false or misleading.
            </P>
          </section>

          {/* 5 */}
          <section>
            <H2>5. Your Tax Is Your Responsibility</H2>
            <P>
              MTD Buddy is software. You use it to file your own tax. We do not prepare, check or approve your figures, and we are not your accountant, tax adviser or tax agent. Your tax affairs are between you and HMRC. Finance Panda Limited and MTD Buddy are not a party to them.
            </P>
            <P>You agree that you are solely responsible for:</P>
            <ul style={{ paddingLeft: '1.5rem', marginBottom: '0.75rem' }} className="list-disc space-y-1">
              <li>The accuracy and completeness of all financial data you provide or that is imported on your behalf</li>
              <li>Checking every quarterly update, tax return and VAT return before you send it to HMRC</li>
              <li>Ensuring you meet all HMRC filing deadlines and payment obligations</li>
              <li>Maintaining appropriate records in accordance with HMRC requirements (generally 6 years)</li>
              <li>Paying your tax, and any penalties, interest or surcharges HMRC charges you</li>
              <li>Correcting anything you sent to HMRC that turns out to be wrong</li>
            </ul>
            <P>
              <strong>Any problem with your tax filing is your responsibility. MTD Buddy and Finance Panda Limited accept no responsibility or liability for it.</strong> This includes:
            </P>
            <ul style={{ paddingLeft: '1.5rem', marginBottom: '0.75rem' }} className="list-disc space-y-1">
              <li>Figures that are wrong, missing or in the wrong category, including categories suggested by our AI tools that you accepted</li>
              <li>Updates, returns or payments that are late, missed, sent twice or sent for the wrong period</li>
              <li>Income, gains, reliefs or allowances that you did not report or claimed by mistake</li>
              <li>HMRC rejecting a submission, opening an enquiry, changing your tax bill or charging you</li>
              <li>Decisions you make based on our calculators, articles, reminders or tools used through an AI assistant</li>
            </ul>
            <P>
              If you file for clients as an agent, you are responsible to your clients and to HMRC for everything you send for them, on the same terms.
            </P>
            <P>
              This section applies as far as the law allows. It does not take away any legal right you have as a consumer that cannot be excluded, for example where a fault in our software causes you a loss.
            </P>
            <Callout type="warning">
              When you confirm a submission, it is your submission to HMRC, not ours. Make sure every figure is correct first. If you are not sure, ask a qualified accountant before you send it.
            </Callout>
          </section>

          {/* 6 */}
          <section>
            <H2>6. HMRC Connection and Data Access</H2>
            <P>
              By connecting your Government Gateway account via our OAuth integration, you authorise MTD Buddy to access your HMRC Self Assessment data and submit returns on your behalf. This authorisation can be revoked at any time from your dashboard or directly via your HMRC online account.
            </P>
            <P>
              We act strictly on your instruction. We will never submit a return to HMRC without your explicit confirmation.
            </P>
          </section>

          {/* 7 */}
          <section>
            <H2>7. Business Records and Bank Statements</H2>
            <P>
              You can enter income and expense records by hand or import CSV statements that you download from your bank yourself. MTD Buddy does not connect to your bank account, never asks for your bank login, and cannot initiate payments or move money.
            </P>
            <P>
              You are responsible for checking that your records are complete and correctly categorised before you submit anything to HMRC.
            </P>
          </section>

          {/* 8 */}
          <section>
            <H2>8. Fees and Payment</H2>
            <P>
              MTD Buddy is <strong>free to use</strong>. There is no subscription charge and no fee for
              submitting a return to HMRC. We do not ask for card or other payment details, and we do
              not take payments.
            </P>
            <div style={{ marginTop: '1rem' }} className="space-y-3">
              {[
                ['No charge for any filing', 'Every submission type the Service supports — MTD ITSA quarterly updates, Self Assessment and VAT returns — is included at no cost. There is no paid tier and no usage limit.'],
                ['If this ever changes', 'We may introduce charges in future. If we do, we will give you at least 30 days’ notice by email to the address on your account, and no charge will ever apply to a submission you made before that notice.'],
                ['Failed submissions', 'If HMRC rejects your return because of errors in the data you provided, we will help you correct and resubmit it. As there is no fee, nothing is charged or refunded either way.'],
              ].map(([title, desc]) => (
                <div key={title} style={{ padding: '0.875rem 1rem', backgroundColor: '#F5EDDC', borderRadius: '0.75rem', borderLeft: '3px solid #C9963D' }}>
                  <p style={{ fontWeight: 600, color: '#1C1208', marginBottom: '0.25rem', fontSize: '0.9rem' }}>{title}</p>
                  <p style={{ color: '#4A4035', fontSize: '0.875rem' }}>{desc}</p>
                </div>
              ))}
            </div>
          </section>

          {/* 9 */}
          <section>
            <H2>9. Acceptable Use</H2>
            <P>You agree not to:</P>
            <ul style={{ paddingLeft: '1.5rem', marginBottom: '0.75rem' }} className="list-disc space-y-1">
              <li>Use the Service for any unlawful purpose, including tax fraud or money laundering</li>
              <li>Attempt to gain unauthorised access to any part of the Service or another user's account</li>
              <li>Submit knowingly false or misleading information to HMRC via our platform</li>
              <li>Reverse engineer, decompile, or otherwise attempt to extract the source code of our software</li>
              <li>Use the Service in a way that could damage, disable, or impair our systems</li>
            </ul>
            <P>
              We reserve the right to suspend or terminate your account immediately if we believe you are in breach of this section.
            </P>
          </section>

          {/* 10 */}
          <section>
            <H2>10. Intellectual Property</H2>
            <P>
              All content, software, trademarks, and design elements of MTD Buddy are owned by Finance Panda Limited or our licensors. You may not reproduce, distribute, or create derivative works without our express written permission.
            </P>
            <P>
              You retain ownership of all data you submit through the Service. You grant us a limited licence to process that data solely to provide the Service to you.
            </P>
          </section>

          {/* 11 */}
          <section>
            <H2>11. Limitation of Liability</H2>
            <P>
              To the fullest extent permitted by UK law:
            </P>
            <ul style={{ paddingLeft: '1.5rem', marginBottom: '0.75rem' }} className="list-disc space-y-1">
              <li>The Service is provided "as is" without warranties of any kind, express or implied</li>
              <li>MTD Buddy and Finance Panda Limited are not liable for any tax, penalties, interest, surcharges, enquiry or other problem arising from your tax affairs or anything you file, as set out in section 5</li>
              <li>We are not liable for any indirect, incidental, or consequential loss</li>
              <li>Our total aggregate liability to you shall not exceed £100. The Service is supplied free of charge, so a cap set at "the fees you have paid" would be a cap of nil; this is a stated figure instead</li>
            </ul>
            <P>
              Nothing in these Terms excludes liability for death or personal injury caused by negligence, for fraud, or any other liability that cannot be excluded under English law, including your rights under the Consumer Rights Act 2015.
            </P>
          </section>

          {/* 12 */}
          <section>
            <H2>12. Service Availability</H2>
            <P>
              We aim to maintain high availability but do not guarantee uninterrupted access. We will endeavour to schedule maintenance outside of peak filing periods (January). We are not liable for losses arising from downtime.
            </P>
            <P>
              We may modify or discontinue features of the Service with reasonable notice. We will provide at least 30 days' notice before any material reduction in functionality.
            </P>
          </section>

          {/* 13 */}
          <section>
            <H2>13. Termination</H2>
            <P>
              You may close your account at any time by contacting <a href="mailto:support@mtdbuddy.com" style={{ color: '#A04E1C' }}>support@mtdbuddy.com</a>. Upon termination, your right to use the Service ceases immediately.
            </P>
            <P>
              We may suspend or terminate your account if you breach these Terms, or if we are required to do so by law. We will give you reasonable notice unless the breach requires immediate action.
            </P>
            <P>
              Following termination, we will retain your data in accordance with our <Link href="/privacy" style={{ color: '#A04E1C' }}>Privacy Policy</Link> and applicable legal obligations.
            </P>
          </section>

          {/* 14 */}
          <section>
            <H2>14. Changes to These Terms</H2>
            <P>
              We may update these Terms from time to time. We will notify you of material changes by email at least 14 days before they take effect. Continued use of the Service after that date constitutes acceptance of the revised Terms.
            </P>
          </section>

          {/* 15 */}
          <section>
            <H2>15. Governing Law and Disputes</H2>
            <P>
              These Terms are governed by the laws of England and Wales. Any disputes arising under these Terms shall be subject to the exclusive jurisdiction of the courts of England and Wales.
            </P>
            <P>
              Before pursuing legal action, we encourage you to contact us at <a href="mailto:support@mtdbuddy.com" style={{ color: '#A04E1C' }}>support@mtdbuddy.com</a> so we can attempt to resolve the matter informally.
            </P>
          </section>

          {/* 16 */}
          <section>
            <H2>16. Contact Us</H2>
            <P><strong>Email:</strong> <a href="mailto:support@mtdbuddy.com" style={{ color: '#A04E1C' }}>support@mtdbuddy.com</a></P>
            <P><strong>Privacy:</strong> <a href="mailto:privacy@mtdbuddy.com" style={{ color: '#A04E1C' }}>privacy@mtdbuddy.com</a></P>
            <P>Finance Panda Limited, London, United Kingdom.</P>
          </section>

        </div>
      </main>

      <SiteFooter />
    </div>
  );
}

function H2({ children }: { children: React.ReactNode }) {
  return (
    <h2 style={{ fontFamily: 'var(--font-display), Playfair Display, Georgia, serif', fontSize: '1.4rem', fontWeight: 700, color: '#1C1208', marginBottom: '0.75rem', paddingBottom: '0.5rem', borderBottom: '1px solid #E8E2DA' }}>
      {children}
    </h2>
  );
}

function P({ children }: { children: React.ReactNode }) {
  return <p style={{ color: '#4A4035', marginBottom: '0.75rem' }}>{children}</p>;
}

function Callout({ children, type = 'info' }: { children: React.ReactNode; type?: 'info' | 'warning' }) {
  const styles = {
    info:    { bg: '#F0EBE1', border: '#C9963D', text: '#4A4035' },
    warning: { bg: '#FEF3F2', border: '#F87171', text: '#4A4035' },
  };
  const s = styles[type];
  return (
    <div style={{ padding: '0.875rem 1rem', backgroundColor: s.bg, borderLeft: `3px solid ${s.border}`, borderRadius: '0 0.5rem 0.5rem 0', margin: '1rem 0', color: s.text, fontSize: '0.9rem', lineHeight: 1.7 }}>
      {children}
    </div>
  );
}
