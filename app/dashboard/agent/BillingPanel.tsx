'use client';
import { useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';
import { api, primaryBtn, secondaryBtn } from './ui';

type Status = { enabled: boolean; live?: boolean; status?: string | null; used?: number; quantity?: number | null; canSetUp?: boolean };

/** Nothing is drawn until billing is configured and there is something to do:
 *  a firm inside the free tier never sees a payment control. */
export default function BillingPanel({ justReturned, sessionId }: { justReturned: boolean; sessionId: string | null }) {
  const t = useTranslations('agentHome.billing');
  const [s, setS] = useState<Status | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => { api<Status>(`/api/billing/status${sessionId ? `?session_id=${encodeURIComponent(sessionId)}` : ''}`).then(setS).catch(() => setS(null)); }, [sessionId]);

  async function go(path: 'checkout' | 'portal') {
    setBusy(true); setError('');
    try {
      const { url } = await api<{ url: string }>(`/api/billing/${path}`, { method: 'POST' });
      window.location.assign(url);
    } catch { setError(t('failed')); setBusy(false); }
  }

  if (!s?.enabled || (!s.live && !s.canSetUp)) return null;
  const waiting = justReturned && !s.live;

  return (
    <section aria-labelledby="billing-h" className="mb-4 p-4 rounded-xl flex flex-wrap items-center gap-3" style={{ backgroundColor: '#FFFFFF', border: '1px solid #DDD5C8' }}>
      <div className="flex-1" style={{ minWidth: '14rem' }}>
        <h3 id="billing-h" className="text-sm font-semibold mb-0.5" style={{ color: '#1C1208' }}>{t('title')}</h3>
        <p className="text-sm" role={waiting ? 'status' : undefined} style={{ color: s.status === 'past_due' || s.status === 'unpaid' ? '#991B1B' : '#4A4035' }}>
          {waiting ? t('returned')
            : !s.live ? t('offer', { used: s.used ?? 0 })
            : s.status === 'past_due' || s.status === 'unpaid' ? t('pastDue')
            : t('active', { used: s.quantity ?? 0 })}
        </p>
        {error && <p role="alert" className="text-sm mt-1" style={{ color: '#991B1B' }}>{error}</p>}
      </div>
      {!waiting && (s.live
        ? <button type="button" disabled={busy} onClick={() => go('portal')} style={secondaryBtn}>{t('manage')}</button>
        : <button type="button" disabled={busy} onClick={() => go('checkout')} style={primaryBtn}>{t('setUp')}</button>)}
    </section>
  );
}
