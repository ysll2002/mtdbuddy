import { SITE_CARD } from '@/lib/og-card';
import type { Metadata } from 'next';
import Link from 'next/link';
import { pageTitle } from '@/lib/seo-meta';
import GuideShell, { GuideTable, guideH2, guideLink, guideText } from '@/components/GuideShell';
import FaqSection, { type Faq } from '@/components/FaqSection';

// How to use the MCP server at /mcp (E-261230-11). Setup steps are from the
// Claude and ChatGPT help pages, checked 2026-12-30. Listed in the Claude
// directory since 2026-12-31. Update this page when ChatGPT lists us too.

const CANONICAL = 'https://mtdbuddy.com/ai-assistants';
const ENDPOINT = 'https://mtdbuddy.com/mcp';
const CLAUDE_LISTING = 'https://claude.ai/directory/mtd-buddy';

export const metadata: Metadata = {
  title: pageTitle('UK Tax Tools for Claude and ChatGPT'),
  description: 'Add free UK tax tools to your AI assistant: Making Tax Digital dates, late filing penalties, payments on account and mileage. No sign-in needed.',
  alternates: { canonical: CANONICAL },
  openGraph: { images: SITE_CARD, type: 'website', url: CANONICAL, title: 'UK tax tools for Claude and ChatGPT', description: 'Making Tax Digital dates, penalties, payments on account and mileage, inside your AI assistant.' },
};

const faqs: Faq[] = [
  { q: 'Can the assistant see my MTD Buddy account or file my tax?', a: 'No. The tools only do calculations and look up dates. They cannot open your account, contact HMRC or send anything.' },
  { q: 'What do you store?', a: 'We record which tool was used, when, and by which assistant. We do not store the figures. Your assistant’s own provider keeps your chat under its own privacy policy.' },
  { q: 'Should I give it my National Insurance number?', a: 'No. None of the tools need it, or your Unique Taxpayer Reference.' },
  { q: 'Can I rely on the answer?', a: 'The calculations are the same ones used on this website, and each answer links to the GOV.UK rule. The assistant may still misread your question or the result, so check anything important. You are responsible for your own tax.' },
];

export default function AiAssistantsPage() {
  return (
    <GuideShell title="Use our tax tools in Claude or ChatGPT" intro={
      <p>Ask your AI assistant a UK tax question and let it use our calculators for the answer. It is free and there is no sign-in.</p>
    }>
      <div className="mt-8 p-5 rounded-2xl" style={{ backgroundColor: '#FFFFFF', border: '1px solid #DDD5C8' }}>
        <p className="text-sm font-semibold" style={{ color: '#6B6256' }}>Server address</p>
        <p className="mt-1 text-lg font-semibold" style={{ overflowWrap: 'anywhere' }}><code>{ENDPOINT}</code></p>
      </div>

      <h2 className="mt-12 mb-3" style={guideH2}>Add it to Claude</h2>
      <p style={guideText}>
        MTD Buddy is in the Claude directory. <a href={CLAUDE_LISTING} target="_blank" rel="noopener noreferrer" style={guideLink}>Open MTD Buddy in Claude</a> and add it. Then ask your question in a chat.
      </p>
      <p className="mt-3 mb-3" style={guideText}>If that page does not open for you, add it by hand:</p>
      <ol className="list-decimal pl-5 space-y-2" style={guideText}>
        <li>Open <a href="https://claude.ai/customize/connectors" target="_blank" rel="noopener noreferrer" style={guideLink}>Connectors in Claude</a>.</li>
        <li>Choose Add, then Add custom connector.</li>
        <li>Paste the server address and continue.</li>
        <li>For the sign-in method, choose No sign-in, then Add.</li>
        <li>In a chat, press the plus button, open Connectors and turn it on.</li>
      </ol>
      <p className="mt-3" style={guideText}>On a Team or Enterprise plan, an owner has to add it first.</p>

      <h2 className="mt-12 mb-3" style={guideH2}>Add it to ChatGPT</h2>
      <p style={guideText}>For now this needs a ChatGPT Business, Enterprise or Edu workspace, on the web. Who can add it depends on your workspace, and on Business it is an admin or owner.</p>
      <ol className="mt-3 list-decimal pl-5 space-y-2" style={guideText}>
        <li>Open <a href="https://chatgpt.com/plugins" target="_blank" rel="noopener noreferrer" style={guideLink}>Plugins in ChatGPT</a>.</li>
        <li>Press the plus button and choose Add custom MCP server.</li>
        <li>Enter a name, paste the server address and choose no authentication.</li>
        <li>Confirm, then choose Create as a plugin.</li>
      </ol>

      <h2 className="mt-12 mb-4" style={guideH2}>What you can ask</h2>
      <GuideTable head={['Tool', 'Try asking']} rows={[
        ['When you need to start', 'My rent and sales came to £34,000 in 2025/26. When do I have to use Making Tax Digital?'],
        ['Deadlines', 'When is my next Making Tax Digital quarterly update due, and what if I miss it?'],
        ['Late tax return', 'I will send my 2025/26 return on 10 May 2027 and I owe £2,000. What are the penalties?'],
        ['January and July payments', 'My 2025/26 tax bill is £4,200. What do I pay in January and July?'],
        ['Mileage', 'I drove 12,000 business miles in my van in 2026/27. What can I claim?'],
      ]} />

      <FaqSection faqs={faqs} pageUrl={CANONICAL} heading="Common questions" />
      <p className="mt-10 text-sm" style={{ color: '#6B6256', lineHeight: 1.6 }}>
        Prefer to do it yourself? Use the <Link href="/tools" style={guideLink}>calculators on this site</Link>. See our <Link href="/privacy" style={guideLink}>privacy policy</Link> and <Link href="/terms" style={guideLink}>terms</Link>. General information, not tax advice.
      </p>
    </GuideShell>
  );
}
