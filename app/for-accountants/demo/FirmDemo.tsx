'use client';
import { useState } from 'react';
import { trackClient } from '@/components/PageViewTracker';
import { FIRM_FREE_CLIENTS } from '@/lib/pricing';

// A look at the firm dashboard with made-up clients (E-261225-07). Mirrors
// app/dashboard/agent/AgentHome.tsx: same columns, statuses and next steps.
// Keep it to things the real dashboard does. Nothing here calls an API.

type Status = 'Authorised' | 'Waiting for client' | 'Not requested';
type Client = { name: string; id: string; itsa: Status | null; vat: Status | null; next: string; hint: string; about: string; figures?: [string, string][] };

const CLIENTS: Client[] = [
  {
    name: 'Example client A, plumber', id: 'QQ123456C', itsa: 'Authorised', vat: null, next: 'File updates', hint: 'See what is due and what is done',
    about: 'Their records are in. Check the totals since 6 April, change anything that is wrong, then send the update to HMRC.',
    figures: [['Turnover', '£41,280.00'], ['Total expenses', '£12,415.50'], ['Net profit', '£28,864.50']],
  },
  {
    name: 'Example client B, design studio', id: 'QQ123457C · VRN 123456789', itsa: 'Authorised', vat: 'Authorised', next: 'File updates', hint: 'See what is due and what is done',
    about: 'You act for this client for both Income Tax and VAT. Their open periods and deadlines come straight from HMRC.',
  },
  {
    name: 'Example client C, courier', id: 'QQ123458C', itsa: 'Waiting for client', vat: null, next: 'Send link to client', hint: 'Your client approves you on HMRC',
    about: 'HMRC has created the request. Copy the link and send it to your client. They sign in on GOV.UK and approve you once.',
  },
  {
    name: 'Example client D Ltd', id: 'VRN 987654321', itsa: null, vat: 'Not requested', next: 'Request authorisation', hint: 'Ask HMRC to send a request',
    about: 'Companies are added with their VAT number and VAT registration date. Ask HMRC for authorisation, then send your client the link.',
  },
];

const COLORS: Record<Status, { color: string; backgroundColor: string }> = {
  Authorised: { color: '#2F5232', backgroundColor: '#E2EDE2' },
  'Waiting for client': { color: '#7A4A1E', backgroundColor: '#F5EDDC' },
  'Not requested': { color: '#4A4035', backgroundColor: '#F0EBE1' },
};
const Badge = ({ s }: { s: Status | null }) => s
  ? <span style={{ ...COLORS[s], display: 'inline-block', padding: '0.15rem 0.6rem', borderRadius: '1rem', fontSize: '0.75rem', fontWeight: 600, whiteSpace: 'nowrap' }}>{s}</span>
  : <>—</>;

export default function FirmDemo({ due }: { due: string | null }) {
  const [open, setOpen] = useState(0);
  const c = CLIENTS[open];
  const show = (i: number) => { setOpen(i); trackClient('activation_cta_click', { placement: 'firms_demo_client', client: i }); };
  const authorised = CLIENTS.filter(x => x.itsa === 'Authorised' || x.vat === 'Authorised').length;
  const cell = { padding: '0.7rem 0.5rem' } as const;

  return (
    <div className="p-4 sm:p-7 rounded-2xl" style={{ backgroundColor: '#FFFFFF', border: '1px solid #DDD5C8' }}>
      <p className="text-xs font-semibold mb-3" style={{ color: '#7A4A1E' }}>Example data. These clients are made up.</p>
      <h2 className="font-semibold text-lg mb-3">Your clients ({CLIENTS.length})</h2>
      <p className="text-sm mb-4 p-3 rounded-xl" style={{ backgroundColor: '#F7F2E9', color: '#4A4035' }}>
        <strong style={{ color: '#1C1208' }}>{authorised} of {FIRM_FREE_CLIENTS} free clients used.</strong> Only clients who have authorised you count.
      </p>
      <div className="overflow-x-auto">
        <table className="w-full text-sm" style={{ borderCollapse: 'collapse', minWidth: '600px' }}>
          <thead><tr style={{ textAlign: 'left', borderBottom: '1px solid #DDD5C8' }}>{['Client', 'Income Tax', 'VAT', 'Next step'].map(h => <th key={h} scope="col" style={{ padding: '0.5rem' }}>{h}</th>)}</tr></thead>
          <tbody>
            {CLIENTS.map((x, i) => (
              <tr key={x.name} style={{ borderBottom: '1px solid #F0EBE1', backgroundColor: i === open ? '#F7F2E9' : undefined }}>
                <td style={cell}><button type="button" aria-pressed={i === open} onClick={() => show(i)} className="font-semibold text-left" style={{ color: '#A04E1C', minHeight: '32px', textDecoration: 'underline', textUnderlineOffset: '3px' }}>{x.name}</button><div className="text-xs" style={{ color: '#4A4035' }}>{x.id}</div></td>
                <td style={cell}><Badge s={x.itsa} /></td>
                <td style={cell}><Badge s={x.vat} /></td>
                <td style={cell}>
                  <button type="button" aria-pressed={i === open} onClick={() => show(i)}
                    className="rounded-full font-semibold" style={{ minHeight: '40px', padding: '0.4rem 0.95rem', fontSize: '0.8rem', whiteSpace: 'nowrap', backgroundColor: '#A04E1C', color: '#FDFCF8' }}>{x.next}</button>
                  <div className="text-xs mt-1" style={{ color: '#4A4035' }}>{x.hint}</div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <section aria-live="polite" className="mt-6 p-4 sm:p-5 rounded-xl" style={{ backgroundColor: '#F7F2E9' }}>
        <h3 className="font-semibold mb-1">{c.name}</h3>
        <p className="text-sm" style={{ color: '#4A4035', lineHeight: 1.6 }}>{c.about}</p>
        {c.itsa === 'Authorised' && due && <p className="text-sm mt-2" style={{ color: '#4A4035' }}>Next quarterly update: due by <strong style={{ color: '#1C1208' }}>{due}</strong>.</p>}
        {c.figures && (
          <dl className="text-sm mt-3 max-w-sm">
            {c.figures.map(([k, v]) => <div key={k} className="flex justify-between gap-4 py-1.5" style={{ borderTop: '1px solid #E8E2DA' }}><dt>{k}</dt><dd className="font-semibold" style={{ margin: 0 }}>{v}</dd></div>)}
          </dl>
        )}
      </section>
    </div>
  );
}
