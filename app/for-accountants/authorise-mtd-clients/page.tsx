import { SITE_CARD } from '@/lib/og-card';
import type { Metadata } from 'next';
import { ArrowRight } from 'lucide-react';
import { pageTitle } from '@/lib/seo-meta';
import GuideShell, { GuideTable, guideH2, guideText } from '@/components/GuideShell';
import TrackedCta from '@/components/TrackedCta';
import FaqSection, { type Faq } from '@/components/FaqSection';
import { FIRM_FREE_CLIENTS, FIRM_PRICE_PER_CLIENT } from '@/lib/pricing';

// How a firm gets its clients into its agent services account (E-261228-06).
// Rules from GOV.UK, checked 2026-12-28: "Add your client authorisations" and
// "Choose agents for Making Tax Digital for Income Tax".

const CANONICAL = 'https://mtdbuddy.com/for-accountants/authorise-mtd-clients';
const ADD = 'https://www.gov.uk/guidance/add-your-client-authorisations-for-making-tax-digital-for-income-tax';
const ROLES = 'https://www.gov.uk/guidance/choose-agents-for-making-tax-digital-for-income-tax';
const REGISTER = '/agent/register?utm_source=authorise-guide&utm_medium=site&utm_campaign=exp-e-261228-06';

export const metadata: Metadata = {
  title: pageTitle('Add MTD Clients to Your Agent Account'),
  description: 'How accountants and bookkeepers get authorised for Making Tax Digital for Income Tax: move existing Self Assessment clients across, or ask new ones.',
  alternates: { canonical: CANONICAL },
  openGraph: { images: SITE_CARD, type: 'article', url: CANONICAL, title: 'Get authorised for your Making Tax Digital clients', description: 'Move existing Self Assessment clients across, or ask new ones.' },
};

const faqs: Faq[] = [
  { q: 'Does adding authorisations sign my clients up for Making Tax Digital?', a: 'No. Signing up is a separate step for each client. You can do it for them, or they can do it themselves.' },
  { q: 'Will I lose access in my old HMRC online services account?', a: 'No. You keep it, and you still use it for Self Assessment and for clients who are not in Making Tax Digital.' },
  { q: 'Can a client have both an accountant and a bookkeeper?', a: 'Yes. A client can have one main agent and any number of supporting agents. A supporting agent can send quarterly updates, but cannot submit the tax return.' },
  { q: 'What happens if I stop acting for a client?', a: 'Remove the authorisation in both accounts: your HMRC online services account and your agent services account.' },
];

const list = { ...guideText, listStyle: 'decimal', paddingLeft: '1.25rem' } as const;

export default function AuthoriseClientsPage() {
  return (
    <GuideShell title="Get authorised for your Making Tax Digital clients" intro={
      <p>You need an HMRC <strong style={{ color: '#1C1208' }}>agent services account</strong>, and each client’s authorisation has to be in it. If you already act for a client’s Self Assessment, you can move that across without asking them again.</p>
    }>
      <h2 className="mt-12 mb-3" style={guideH2}>Clients you already act for</h2>
      <ol className="space-y-2" style={list}>
        <li>Sign in to your agent services account.</li>
        <li>Select ‘Add existing Self Assessment authorisations to your agent services account’.</li>
        <li>Check the list of agent codes. If your code is there, its clients are already covered.</li>
        <li>If it is missing, follow the steps to add it. You sign in with your HMRC online services account.</li>
        <li>Repeat for each Self Assessment agent code you have.</li>
      </ol>
      <p className="mt-3" style={guideText}>This moves every client under that code at once and makes you their main agent.</p>

      <h2 className="mt-12 mb-3" style={guideH2}>New clients</h2>
      <ol className="space-y-2" style={list}>
        <li>In your agent services account, or in software that supports it, ask the client to authorise you.</li>
        <li>Choose main agent or supporting agent.</li>
        <li>Send the client the link. They sign in with their own Government Gateway and approve it.</li>
      </ol>

      <h2 className="mt-12 mb-4" style={guideH2}>Main or supporting agent?</h2>
      <GuideTable head={['Task', 'Main agent', 'Supporting agent']} rows={[
        ['Sign a client up for Making Tax Digital', 'Yes', 'Yes'],
        ['Keep records and send quarterly updates', 'Yes', 'Yes'],
        ['See all of the client’s income', 'Yes', 'No'],
        ['See the tax calculation', 'Yes', 'No'],
        ['Submit the tax return', 'Yes', 'No'],
      ]} />

      <section className="mt-12 p-5 sm:p-6 rounded-2xl" style={{ backgroundColor: '#F0EBE1' }}>
        <h2 className="font-semibold mb-1">Then file for them in MTD Buddy</h2>
        <p className="text-sm" style={guideText}>See each client’s deadlines and send their self-employment quarterly updates and VAT returns. Your first {FIRM_FREE_CLIENTS} clients are free, then it is £{FIRM_PRICE_PER_CLIENT} per client per month plus VAT.</p>
        <div className="mt-4 flex flex-wrap gap-3">
          <TrackedCta href={REGISTER} placement="authorise_guide_register" className="inline-flex items-center gap-2 px-6 py-3 rounded-full text-sm font-semibold" style={{ backgroundColor: '#A04E1C', color: '#FDFCF8', minHeight: '44px' }}>
            Register your firm <ArrowRight size={16} aria-hidden />
          </TrackedCta>
          <TrackedCta href="/for-accountants/demo" placement="authorise_guide_demo" className="inline-flex items-center px-6 py-3 rounded-full text-sm font-medium" style={{ border: '1.5px solid #1C1208', color: '#1C1208', minHeight: '44px' }}>
            See the dashboard
          </TrackedCta>
        </div>
      </section>

      <FaqSection faqs={faqs} pageUrl={CANONICAL} heading="Common questions" />
      <p className="mt-10 text-sm" style={{ color: '#6B6256', lineHeight: 1.6 }}>
        Sources, checked on 28 December 2026: GOV.UK, <a href={ADD} target="_blank" rel="noopener noreferrer" style={{ color: '#A04E1C' }}>Add your client authorisations</a> and <a href={ROLES} target="_blank" rel="noopener noreferrer" style={{ color: '#A04E1C' }}>Choose agents</a>. General information, not tax advice.
      </p>
    </GuideShell>
  );
}
