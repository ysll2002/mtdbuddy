'use client';
import { useEffect, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { api, primaryBtn, secondaryBtn } from './ui';
import { intlLocale } from '@/lib/intl';

type Status = { enabled: boolean; live?: boolean; status?: string | null; used?: number; quantity?: number | null; canSetUp?: boolean; periodEnd?: string | null; ending?: boolean };

/** Nothing is drawn until billing is configured and there is something to do:
 *  a firm inside the free tier never sees a payment control. */
export default function BillingPanel({ justReturned, sessionId, refresh }: { justReturned: boolean; sessionId: string | null; refresh: boolean }) {
  const t = useTranslations('agentHome.billing');
  const locale = useLocale();
  const [s, setS] = useState<Status | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => { api<Status>(`/api/billing/status${sessionId ? `?session_id=${encodeURIComponent(sessionId)}` : refresh ? '?refresh=1' : ''}`).then(setS).catch(() => setS(null)); }, [sessionId, refresh]);

  async function go(path: 'checkout' | 'portal') {
    setBusy(true); setError('');
    try {
      const { url } = await api<{ url: string }>(`/api/billing/${path}`, { method: 'POST' });
      window.location.assign(url);
    } catch { setError(t('failed')); setBusy(false); }
  }

  if (!s?.enabled || (!s.live && !s.canSetUp)) return null;
  const date = s.periodEnd
    ? new Date(s.periodEnd).toLocaleDateString(intlLocale(locale), { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/London' })
    : null;
  const waiting = justReturned && !s.live;

  return (
    <section aria-labelledby="billing-h" className="mb-4 p-4 rounded-xl flex flex-wrap items-center gap-3" style={{ backgroundColor: '#FFFFFF', border: '1px solid #DDD5C8' }}>
      <div className="flex-1" style={{ minWidth: '14rem' }}>
        <h3 id="billing-h" className="text-sm font-semibold mb-0.5" style={{ color: '#1C1208' }}>{t('title')}</h3>
        <p className="text-sm" role={waiting ? 'status' : undefined} style={{ color: s.status === 'past_due' || s.status === 'unpaid' ? '#991B1B' : '#4A4035' }}>
          {waiting ? t('returned')
            : !s.live ? t('offer', { used: s.used ?? 0 })
            : s.status === 'past_due' || s.status === 'unpaid' ? t('pastDue')
            : s.ending && date ? t('ending', { date })
            : `${t('active', { used: s.quantity ?? 0 })}${s.status === 'trialing' && date ? ` ${t('firstPayment', { date })}` : ''}`}
        </p>
        {error && <p role="alert" className="text-sm mt-1" style={{ color: '#991B1B' }}>{error}</p>}
      </div>
      {!waiting && (s.live
        ? <button type="button" disabled={busy} onClick={() => go('portal')} style={secondaryBtn}>{t('manage')}</button>
        : <button type="button" disabled={busy} onClick={() => go('checkout')} style={primaryBtn}>{t('setUp')}</button>)}
    </section>
  );
}
