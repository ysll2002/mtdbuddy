'use client';
import { useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { recordsUrl } from '@/lib/records-client';
import { intlLocale } from '@/lib/intl';
import type { SelfEmployment } from '@/lib/self-employments';

export type UnassignedRecord = { id: string; date: string; description: string; amount: number };

const SHOWN = 50;      // rows listed one by one; the rest are placed together
const PER_CALL = 200;  // the records API's limit

/**
 * Shown when HMRC lists several businesses and some records do not say which
 * one they are for. The customer decides; nothing is chosen in advance,
 * because a wrong guess would go to HMRC under the wrong business.
 */
export default function UnassignedRecords({ records, businesses, clientId, onSaved }: {
  records: UnassignedRecord[]; businesses: SelfEmployment[]; clientId: string | null; onSaved: () => Promise<unknown>;
}) {
  const t = useTranslations('quarter');
  const locale = useLocale();
  const [chosen, setChosen] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const picked = records.filter(r => chosen[r.id]);

  async function save() {
    setSaving(true); setError('');
    try {
      for (const b of businesses) {
        const ids = picked.filter(r => chosen[r.id] === b.businessId).map(r => r.id);
        for (let i = 0; i < ids.length; i += PER_CALL) {
          const res = await fetch(recordsUrl(clientId), {
            method: 'PATCH', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ ids: ids.slice(i, i + PER_CALL), businessId: b.businessId }),
          });
          if (!res.ok) throw new Error();
        }
      }
      setChosen({});
    } catch {
      setError(t('assignFailed'));
    } finally {
      // Some may have been saved even if a later one failed.
      await onSaved();
      setSaving(false);
    }
  }

  return (
    <section aria-labelledby="assign-heading" className="mb-6 p-5 rounded-2xl" style={{ backgroundColor: '#FEF3C7', border: '1.5px solid #FDE68A', color: '#1C1208' }}>
      <h2 id="assign-heading" className="font-bold text-base mb-1">{t('assignTitle', { n: records.length })}</h2>
      <p className="text-sm mb-4" style={{ color: '#4A4035', lineHeight: 1.55 }}>{t('assignBody')}</p>
      {records.length > 1 && (
        <div className="flex flex-wrap items-center gap-2 mb-4">
          {businesses.map(b => (
            <button key={b.businessId} type="button" disabled={saving}
              onClick={() => setChosen(Object.fromEntries(records.map(r => [r.id, b.businessId])))}
              className="text-sm font-semibold px-4 py-2 rounded-full"
              style={{ backgroundColor: '#FFFFFF', color: '#1C1208', border: '1.5px solid #1C1208', cursor: 'pointer', minHeight: '44px' }}>
              {t('assignAll', { name: b.name })}
            </button>
          ))}
        </div>
      )}
      <ul className="space-y-2 mb-4" style={{ listStyle: 'none', padding: 0 }}>
        {records.slice(0, SHOWN).map(r => (
          <li key={r.id} className="flex flex-col sm:flex-row sm:items-center gap-2 p-3 rounded-xl text-sm" style={{ backgroundColor: '#FFFFFF' }}>
            <span className="flex-1 min-w-0" style={{ overflowWrap: 'anywhere' }}>
              {new Date(r.date).toLocaleDateString(intlLocale(locale), { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })} · {r.description}
            </span>
            <span style={{ fontWeight: 600, whiteSpace: 'nowrap' }}>
              {r.amount < 0 ? '−' : '+'}£{Math.abs(r.amount).toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </span>
            <select value={chosen[r.id] ?? ''} disabled={saving} aria-label={t('assignFor', { record: r.description })}
              onChange={e => { const v = e.target.value; setChosen(c => ({ ...c, [r.id]: v })); }}
              className="px-3 py-2 rounded-xl text-sm w-full sm:w-56"
              style={{ border: '1.5px solid #DDD5C8', backgroundColor: '#FFFFFF', color: '#1C1208', minHeight: '44px' }}>
              <option value="">{t('assignPick')}</option>
              {businesses.map(b => <option key={b.businessId} value={b.businessId}>{b.name}</option>)}
            </select>
          </li>
        ))}
      </ul>
      {records.length > SHOWN && <p className="text-sm mb-4" style={{ color: '#4A4035' }}>{t('assignMore', { shown: SHOWN, total: records.length })}</p>}
      {error && <p role="alert" className="text-sm mb-3" style={{ color: '#991B1B', fontWeight: 600 }}>{error}</p>}
      <button type="button" onClick={save} disabled={saving || picked.length === 0}
        className="text-sm font-semibold px-5 py-2.5 rounded-full"
        style={{ backgroundColor: '#1C1208', color: '#FDFCF8', border: 'none', minHeight: '44px', opacity: saving || picked.length === 0 ? 0.5 : 1, cursor: saving || picked.length === 0 ? 'not-allowed' : 'pointer' }}>
        {saving ? t('savingChanges') : t('assignSave', { n: picked.length })}
      </button>
    </section>
  );
}
