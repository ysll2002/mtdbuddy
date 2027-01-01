'use client';
import { useRef, useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { trackClient } from '@/components/PageViewTracker';

type Group = 'now' | 'april2027' | 'april2028';
const GROUPS: { key: Group; label: string }[] = [
  { key: 'now', label: 'Already in MTD (over £50,000 in 2024/25)' },
  { key: 'april2027', label: 'Joining April 2027 (over £30,000 in 2025/26)' },
  { key: 'april2028', label: 'Joining April 2028 (over £20,000 in 2026/27)' },
];

function letter(g: Group, firm: string, sender: string, weFile: boolean, next: { periodEnd: string; deadline: string } | null): { subject: string; body: string } {
  const sign = [sender, firm].filter(Boolean).join('\n') || '[Your name]\n[Your firm]';
  const records = 'Please keep a digital record of each sale and each cost, with the date, the amount and what it was for. A spreadsheet or bookkeeping software is fine as a starting point.';
  const who = weFile
    ? 'We will send the updates to HMRC for you. We need your records, or a bank statement export, soon after each period ends.'
    : 'You will need software that works with Making Tax Digital to send the updates. If you would like us to send them for you, please reply to this message.';
  const start = { now: null, april2027: ['£30,000', '2025/26', '6 April 2027', '7 August 2027'], april2028: ['£20,000', '2026/27', '6 April 2028', '7 August 2028'] }[g];

  const paras = g === 'now'
    ? [
        'Dear [Client name],',
        'Your income from self-employment and property was over £50,000 in 2024/25, so you need to use Making Tax Digital for Income Tax for the 2026/27 tax year. This figure is your income before expenses, not your profit.',
        'You now send HMRC a short summary of your income and expenses four times a year, then a tax return after the year ends.',
        next ? `Your next update covers your income and expenses from 6 April to ${next.periodEnd}. It is due by ${next.deadline}.` : '',
        records, who,
        'You do not pay tax when an update is sent. Your payment dates stay the same.',
      ]
    : [
        'Dear [Client name],',
        `From ${start![2]} you will need to use Making Tax Digital for Income Tax if your income from self-employment and property is over ${start![0]} in the ${start![1]} tax year. This is your income before expenses, not your profit.`,
        'Instead of one tax return a year, you will send HMRC a short summary of your income and expenses four times a year, then a tax return after the year ends.',
        `Your first update will be due by ${start![3]}. Until then, you carry on filing your Self Assessment tax return as you do now.`,
        records, who,
        'You will not pay tax when an update is sent. Your payment dates stay the same.',
      ];
  return {
    subject: g === 'now' ? 'Making Tax Digital: your next update' : `Making Tax Digital starts for you on ${start![2]}`,
    body: [...paras.filter(Boolean), `Kind regards,\n${sign}`].join('\n\n'),
  };
}

// Wording for an engagement letter (E-261231-07). Says who does what; the firm
// adds its fee and checks it against its professional body's own template.
function engagement(firm: string, weFile: boolean): { subject: string; body: string } {
  const us = firm || '[Your firm]';
  return {
    subject: 'Making Tax Digital for Income Tax: what we do and what you do',
    body: [
      weFile
        ? `${us} will send your Making Tax Digital for Income Tax quarterly updates to HMRC, using software that works with Making Tax Digital. There are four updates for each tax year.`
        : `${us} will not send your Making Tax Digital for Income Tax quarterly updates to HMRC. You will send them yourself, using software that works with Making Tax Digital.`,
      weFile
        ? 'You will authorise us with HMRC as your agent. We cannot send anything until you have done this.'
        : 'If you would like us to take this on later, please ask. We will agree the work and the fee with you in writing first.',
      weFile
        ? 'You will keep a digital record of each sale and each cost, with the date, the amount and what it was for. You will send us these records within [number] days of the end of each quarterly period.'
        : 'You will keep a digital record of each sale and each cost, with the date, the amount and what it was for.',
      weFile
        ? 'We prepare each update from the records you give us. We do not check them against invoices or receipts unless we agree this separately. If records reach us late, the update may be late, and any HMRC penalty is yours to pay.'
        : 'You are responsible for sending each update by its deadline, and for any HMRC penalty if one is late.',
      'A quarterly update is a summary of income and expenses. It is not a tax return. Your tax return after the end of the tax year is separate work, covered in [section] of this letter.',
      weFile ? 'Our fee for the quarterly updates is £[amount] plus VAT per [month / quarter].' : '',
    ].filter(Boolean).join('\n\n'),
  };
}

// A reply for a client who forwards HMRC's own letter (E-270101-02). HMRC's
// December 2026 newsletter says it writes in February and March 2027 to
// everyone who must join in April 2027.
function hmrcLetterReply(firm: string, sender: string, weFile: boolean): { subject: string; body: string } {
  return {
    subject: 'The letter HMRC sent you about Making Tax Digital',
    body: [
      'Dear [Client name],',
      'Thank you for sending me the letter from HMRC. It is about Making Tax Digital for Income Tax. It is not a tax bill or a penalty.',
      'HMRC decides who has to join from the income on an earlier tax return. It looks at self-employment and property income before expenses, not profit. I will check your figures and confirm your start date: [6 April 2026 / 6 April 2027 / not yet].',
      weFile
        ? 'You do not need to choose software or sign up yourself. We will sign you up and send the updates for you, once you have authorised us with HMRC for Making Tax Digital.'
        : 'You will need to sign up on GOV.UK and use software that works with Making Tax Digital. If you would like us to do this for you, please reply to this message.',
      'Until your start date, nothing changes. Please keep a record of each sale and each cost, with the date, the amount and what it was for.',
      'If anyone calls, texts or emails you about this and asks for your HMRC password or bank details, do not reply. Send it to me first.',
      `Kind regards,\n${[sender, firm].filter(Boolean).join('\n') || '[Your name]\n[Your firm]'}`,
    ].join('\n\n'),
  };
}

const field = { width: '100%', minHeight: '44px', padding: '0.6rem 0.8rem', borderRadius: '0.6rem', border: '1px solid #A89D90', backgroundColor: '#FFFFFF', color: '#1C1208', fontSize: '1rem' } as const;

export default function ClientLetter({ nextPeriodEnd, nextDeadline }: { nextPeriodEnd: string | null; nextDeadline: string | null }) {
  const [doc, setDoc] = useState<'letter' | 'hmrc_letter' | 'engagement'>('letter');
  const [group, setGroup] = useState<Group>('now');
  const [firm, setFirm] = useState('');
  const [sender, setSender] = useState('');
  const [weFile, setWeFile] = useState(true);
  const [state, setState] = useState<'idle' | 'copied' | 'blocked'>('idle');
  const started = useRef(false);

  const touch = () => { setState('idle'); if (!started.current) { started.current = true; trackClient('tool_started', { tool: 'client_letter' }); } };
  const { subject, body } = doc === 'engagement' ? engagement(firm.trim(), weFile) : doc === 'hmrc_letter' ? hmrcLetterReply(firm.trim(), sender.trim(), weFile) : letter(group, firm.trim(), sender.trim(), weFile, nextPeriodEnd && nextDeadline ? { periodEnd: nextPeriodEnd, deadline: nextDeadline } : null);

  async function copy() {
    trackClient('tool_completed', { tool: 'client_letter', doc, group, weFile });
    try { await navigator.clipboard.writeText(`${subject}\n\n${body}`); setState('copied'); }
    catch { setState('blocked'); }
  }

  return (
    <div className="grid lg:grid-cols-[20rem_1fr] gap-8">
      <form className="space-y-5" onSubmit={e => e.preventDefault()}>
        <fieldset>
          <legend className="text-sm font-semibold mb-2">What do you need?</legend>
          {([['letter', 'A letter to tell the client'], ['hmrc_letter', 'A reply when a client gets HMRC’s letter'], ['engagement', 'Wording for your engagement letter']] as const).map(([k, l]) => (
            <label key={k} className="flex items-start gap-2 py-2 text-sm" style={{ color: '#4A4035' }}>
              <input type="radio" name="doc" checked={doc === k} onChange={() => { touch(); setDoc(k); }} className="mt-1" /> {l}
            </label>
          ))}
        </fieldset>
        {doc === 'letter' && <fieldset>
          <legend className="text-sm font-semibold mb-2">Who is it for?</legend>
          {GROUPS.map(g => (
            <label key={g.key} className="flex items-start gap-2 py-2 text-sm" style={{ color: '#4A4035' }}>
              <input type="radio" name="group" checked={group === g.key} onChange={() => { touch(); setGroup(g.key); }} className="mt-1" /> {g.label}
            </label>
          ))}
        </fieldset>}
        <fieldset>
          <legend className="text-sm font-semibold mb-2">Who sends the updates?</legend>
          {[true, false].map(v => (
            <label key={String(v)} className="flex items-start gap-2 py-2 text-sm" style={{ color: '#4A4035' }}>
              <input type="radio" name="who" checked={weFile === v} onChange={() => { touch(); setWeFile(v); }} className="mt-1" /> {v ? 'We do, for the client' : 'The client does'}
            </label>
          ))}
        </fieldset>
        <label className="block text-sm font-semibold">Your firm
          <input value={firm} maxLength={120} autoComplete="organization" onChange={e => { touch(); setFirm(e.target.value); }} style={{ ...field, marginTop: '0.35rem', fontWeight: 400 }} />
        </label>
        {doc !== 'engagement' && <label className="block text-sm font-semibold">Your name
          <input value={sender} maxLength={120} autoComplete="name" onChange={e => { touch(); setSender(e.target.value); }} style={{ ...field, marginTop: '0.35rem', fontWeight: 400 }} />
        </label>}
      </form>

      <section aria-label={doc === 'engagement' ? 'Your engagement letter wording' : 'Your letter'} className="p-5 sm:p-7 rounded-2xl" style={{ backgroundColor: '#FFFFFF', border: '1px solid #DDD5C8' }}>
        <p className="font-semibold mb-4">{subject}</p>
        <div className="text-sm sm:text-base" style={{ whiteSpace: 'pre-wrap', color: '#4A4035', lineHeight: 1.65, overflowWrap: 'anywhere' }}>{body}</div>
        <button type="button" onClick={copy} className="mt-6 inline-flex items-center gap-2 px-6 rounded-full text-sm font-semibold" style={{ minHeight: '44px', backgroundColor: '#A04E1C', color: '#FDFCF8' }}>
          {state === 'copied' ? <Check size={16} aria-hidden /> : <Copy size={16} aria-hidden />} {state === 'copied' ? 'Copied' : doc === 'engagement' ? 'Copy the wording' : 'Copy the letter'}
        </button>
        <p role="status" className="text-sm mt-2" style={{ color: '#6B6256' }}>{state === 'blocked' ? 'Your browser blocked copying. Select the text above and copy it.' : ''}</p>
      </section>
    </div>
  );
}
