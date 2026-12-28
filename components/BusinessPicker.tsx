'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useLocale, useTranslations } from 'next-intl';
import { ChevronRight } from 'lucide-react';
import { hmrcFetch } from '@/lib/hmrc-client';
import { businessLabel, type SelfEmployment } from '@/lib/businesses';
import type { BusinessRecord } from '@/lib/records';

// Everything a page needs when someone has several self-employments. With one
// business (almost everyone) none of this is shown.

/** The person's self-employments. `null` while loading; empty if HMRC could not be asked. */
export function useBusinesses(clientId?: string | null): SelfEmployment[] | null {
  const [list, setList] = useState<SelfEmployment[] | null>(null);
  useEffect(() => {
    let live = true;
    // hmrcFetch: this request reaches HMRC, so it carries the device data.
    hmrcFetch(`/api/hmrc/businesses${clientId ? `?clientId=${encodeURIComponent(clientId)}` : ''}`)
      .then(r => r.ok ? r.json() : { businesses: [] })
      .then(d => { if (live) setList(d.businesses ?? []); })
      .catch(() => { if (live) setList([]); });
    return () => { live = false; };
  }, [clientId]);
  return list;
}

const selectStyle = { width: '100%', minHeight: '44px', padding: '0.55rem 0.75rem', borderRadius: '0.6rem', border: '1px solid #B8AE9F', backgroundColor: '#FDFCF8', fontSize: '0.875rem', color: '#1C1208' } as const;

export function BusinessSelect({ businesses, value, onChange, label, emptyLabel, hideLabel, disabled }: {
  businesses: SelfEmployment[]; value: string; onChange: (id: string) => void;
  label: string; emptyLabel?: string; hideLabel?: boolean; disabled?: boolean;
}) {
  return (
    <label className="block">
      <span className={hideLabel ? 'sr-only' : 'block mb-1 font-semibold'} style={{ fontSize: '0.8rem', color: '#1C1208' }}>{label}</span>
      <select value={value} disabled={disabled} onChange={e => onChange(e.target.value)} style={selectStyle}>
        {emptyLabel !== undefined && <option value="">{emptyLabel}</option>}
        {/* A business the record already has that HMRC no longer lists. */}
        {value && !businesses.some(b => b.businessId === value) && <option value={value}>{value}</option>}
        {businesses.map(b => <option key={b.businessId} value={b.businessId}>{businessLabel(b, businesses)}</option>)}
      </select>
    </label>
  );
}

/** Quarterly update opened without saying which business: ask, never guess. */
export function ChooseBusiness({ businesses, hrefFor }: { businesses: SelfEmployment[]; hrefFor: (id: string) => string }) {
  const t = useTranslations('quarter');
  return (
    <section aria-labelledby="choose-business" className="p-4 sm:p-6 rounded-2xl" style={{ border: '1.5px solid #DDD5C8', backgroundColor: '#FDFCF8', maxWidth: '40rem' }}>
      <h2 id="choose-business" className="font-bold mb-1" style={{ color: '#1C1208' }}>{t('chooseBusinessTitle')}</h2>
      <p className="text-sm mb-4" style={{ color: '#4A4035', lineHeight: 1.55 }}>{t('chooseBusinessBody', { n: businesses.length })}</p>
      <ul className="space-y-2" style={{ listStyle: 'none', padding: 0 }}>
        {businesses.map(b => (
          <li key={b.businessId}>
            <Link href={hrefFor(b.businessId)} className="flex items-center gap-3 p-4 rounded-xl"
              style={{ border: '1.5px solid #E8E2DA', backgroundColor: '#FFFFFF', textDecoration: 'none', minHeight: '44px' }}>
              <span className="flex-1 min-w-0">
                <span className="block text-sm font-semibold" style={{ color: '#1C1208', overflowWrap: 'anywhere' }}>{b.tradingName ?? t('unnamedBusiness')}</span>
                <span className="block text-xs" style={{ color: '#6B6256' }}>{t('businessId', { id: b.businessId })}</span>
              </span>
              <ChevronRight size={16} color="#6B6256" className="flex-shrink-0" aria-hidden />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

const ID_CHUNK = 200; // the records API's limit per call

/** Income and expenses that still need a business, each with a choice, and one button per business for all of them. */
export function AssignRecords({ url, businesses, records, onSaved }: {
  url: string; businesses: SelfEmployment[]; records: BusinessRecord[]; onSaved: () => void | Promise<unknown>;
}) {
  const t = useTranslations('quarter');
  const tl = useTranslations('recordLabels');
  const locale = useLocale();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  if (records.length === 0) return null;

  async function assign(ids: string[], businessId: string) {
    if (!businessId) return;
    setSaving(true); setError('');
    try {
      for (let i = 0; i < ids.length; i += ID_CHUNK) {
        const res = await fetch(url, {
          method: 'PATCH', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ids: ids.slice(i, i + ID_CHUNK), businessId }),
        });
        if (!res.ok) throw new Error(res.status === 409 ? 'locked' : 'failed');
      }
    } catch (err) {
      setError((err as Error).message === 'locked' ? t('assignLocked') : t('assignFailed'));
    } finally {
      await onSaved();
      setSaving(false);
    }
  }

  return (
    <section aria-labelledby="assign-heading" aria-busy={saving} className="p-4 sm:p-5 rounded-2xl mb-6" style={{ backgroundColor: '#FEF3C7', border: '1px solid #FDE68A' }}>
      <h2 id="assign-heading" className="text-sm font-bold mb-1" style={{ color: '#1C1208' }}>{t('assignTitle', { n: records.length })}</h2>
      <p className="text-sm mb-3" style={{ color: '#4A4035', lineHeight: 1.55 }}>{t('assignBody')}</p>
      {error && <p role="alert" className="text-sm mb-3 font-semibold" style={{ color: '#991B1B' }}>{error}</p>}
      {records.length > 1 && (
        <div className="flex flex-wrap gap-2 mb-3">
          {businesses.map(b => (
            <button key={b.businessId} type="button" disabled={saving} onClick={() => assign(records.map(r => r.id), b.businessId)}
              className="px-4 text-sm font-semibold rounded-full"
              style={{ minHeight: '44px', backgroundColor: '#FFFFFF', color: '#1C1208', border: '1.5px solid #1C1208', cursor: saving ? 'wait' : 'pointer', opacity: saving ? 0.6 : 1, overflowWrap: 'anywhere' }}>
              {t('assignAll', { business: businessLabel(b, businesses) })}
            </button>
          ))}
        </div>
      )}
      <ul className="space-y-2" style={{ listStyle: 'none', padding: 0, maxHeight: '24rem', overflowY: 'auto' }}>
        {records.slice(0, 100).map(r => (
          <li key={r.id} className="flex flex-col sm:flex-row sm:items-center gap-2 p-3 rounded-xl" style={{ backgroundColor: '#FFFFFF' }}>
            <div className="flex-1 min-w-0 text-sm" style={{ color: '#1C1208' }}>
              <p style={{ overflowWrap: 'anywhere', fontWeight: 500 }}>{r.description}</p>
              <p className="text-xs" style={{ color: '#6B6256' }}>
                {new Date(r.txn_date + 'T00:00:00').toLocaleDateString(locale === 'en' ? 'en-GB' : locale, { day: 'numeric', month: 'short', year: 'numeric' })}
                {' · '}{tl(`cat.${r.category}`)}{' · '}
                {r.amount < 0 ? '−' : ''}£{Math.abs(r.amount).toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </p>
            </div>
            <div className="w-full sm:w-56 flex-shrink-0">
              <BusinessSelect businesses={businesses} value="" disabled={saving} hideLabel emptyLabel={t('assignChoose')}
                label={t('assignFor', { description: r.description })} onChange={id => assign([r.id], id)} />
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
