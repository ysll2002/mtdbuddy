import { SITE_CARD } from '@/lib/og-card';
import type { Metadata } from 'next';
import Link from 'next/link';
import { pageTitle } from '@/lib/seo-meta';
import GuideShell, { GuideTable, guideH2, guideLink, guideText } from '@/components/GuideShell';
import StartFreeCard from '@/components/StartFreeCard';
import FaqSection, { type Faq } from '@/components/FaqSection';

// Changing a tax return you already sent (E-270102-01). Two articles on this
// subject get the most search visits, and neither gives the 2024 to 2025 date.
// Rules from GOV.UK, "If you need to change your return", checked 2027-01-02.

const CANONICAL = 'https://mtdbuddy.com/amend-self-assessment-return';
const SOURCE = 'https://www.gov.uk/self-assessment-tax-returns/corrections';

export const metadata: Metadata = {
  title: pageTitle('Amend a Tax Return: 31 January 2027 Deadline'),
  description: 'You can usually change your 2024 to 2025 Self Assessment tax return until 31 January 2027. See the steps, and what to do about earlier years.',
  alternates: { canonical: CANONICAL },
  openGraph: { images: SITE_CARD, type: 'article', url: CANONICAL, title: 'How to change a tax return you already sent', description: 'The 2024 to 2025 return can usually be changed until 31 January 2027.' },
};

const faqs: Faq[] = [
  { q: 'I only just sent my return. Can I change it today?', a: 'You have to wait 3 days (72 hours) after filing before you can change it online.' },
  { q: 'I used commercial software to file. Where do I change it?', a: 'Ask the company that makes the software. If the software cannot make corrections, contact HMRC.' },
  { q: 'Can my accountant sign an overpayment relief claim for me?', a: 'No. HMRC says you have to sign the declaration yourself. A tax agent cannot sign it for you.' },
  { q: 'Can I change an old return in MTD Buddy?', a: 'No. MTD Buddy does not change returns for years before you joined Making Tax Digital. Use your HMRC online account, or the software you filed with.' },
];

export default function AmendReturnPage() {
  return (
    <GuideShell title="How to change a tax return you already sent" intro={
      <p><strong style={{ color: '#1C1208' }}>You can usually change your 2024 to 2025 return until 31 January 2027.</strong> That is the same day the 2025 to 2026 return is due. After that, you have to write to HMRC instead.</p>
    }>
      <h2 className="mt-12 mb-4" style={guideH2}>Which year do you want to change?</h2>
      <GuideTable head={['Tax year', 'Change it yourself until', 'Claim back overpaid tax until']} rows={[
        ['2025 to 2026', '31 January 2028', '5 April 2030'],
        ['2024 to 2025', '31 January 2027', '5 April 2029'],
        ['2023 to 2024', 'Closed. Write to HMRC', '5 April 2028'],
        ['2022 to 2023', 'Closed. Write to HMRC', '5 April 2027'],
      ]} />
      <p className="mt-3 text-sm" style={guideText}>You have 12 months from the Self Assessment deadline to change a return, and 4 years from the end of the tax year to claim back tax you overpaid. Your own date can differ if HMRC asked you for the return late.</p>

      <h2 className="mt-12 mb-3" style={guideH2}>Change it online</h2>
      <ol className="list-decimal pl-5 space-y-2" style={guideText}>
        <li>Sign in to your HMRC online account.</li>
        <li>Choose “Self Assessment account”, then “More Self Assessment details”.</li>
        <li>Choose “At a glance”, then “Tax return options”.</li>
        <li>Choose the tax year, correct the return and file it again.</li>
      </ol>
      <p className="mt-3" style={guideText}>You see your new bill straight away. If you sent a paper return, send the corrected pages again with “amendment” written on each one.</p>

      <h2 className="mt-12 mb-3" style={guideH2}>If the date has passed</h2>
      <p style={guideText}><strong style={{ color: '#1C1208' }}>You paid too little.</strong> Write to HMRC with the tax year, why you think you paid too little and how much you think you owe. Sign the letter.</p>
      <p className="mt-3" style={guideText}><strong style={{ color: '#1C1208' }}>You paid too much.</strong> Write to claim overpayment relief. HMRC rejects claims with parts missing, so use the list on the <a href={SOURCE} target="_blank" rel="noopener noreferrer" style={guideLink}>GOV.UK page</a>.</p>

      <h2 className="mt-12 mb-3" style={guideH2}>If you use Making Tax Digital</h2>
      <p style={guideText}>A mistake in a quarterly update is much simpler. You correct your records and the next update carries the right total. See <Link href="/correct-mtd-quarterly-update" style={guideLink}>how to correct a quarterly update</Link>. Not sure if you have to use Making Tax Digital? <Link href="/mtd-deadline-checker" style={guideLink}>Check your start date</Link>.</p>

      <div className="mt-10"><StartFreeCard placement="amend_return" /></div>
      <FaqSection faqs={faqs} pageUrl={CANONICAL} heading="Common questions" />
      <p className="mt-10 text-sm" style={{ color: '#6B6256', lineHeight: 1.6 }}>
        Source, checked on 2 January 2027: GOV.UK, <a href={SOURCE} target="_blank" rel="noopener noreferrer" style={{ color: '#A04E1C' }}>If you need to change your return</a>. General information, not tax advice.
      </p>
    </GuideShell>
  );
}
