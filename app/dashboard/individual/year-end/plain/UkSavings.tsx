'use client';
import { useCallback, useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';
import { useCatalog, useCall, errorText, isNotFound, money, gbp, ui, type CallOut } from './api';

// Interest from UK bank and building society accounts, in plain terms. HMRC
// keeps a list of the customer's savings accounts (not per year) and, for each
// account, the year's interest. Mirrors StateBenefits: the accounts with this
// year's interest, add an account, change an account's interest. HMRC has no
// delete: an amount of 0 removes it.

const EP = {
  list:    'individuals-savings-income-get-list-all-uk-savings-accounts',
  add:     'individuals-savings-income-post-add-a-uk-savings-account',
  rename:  'individuals-savings-income-put-update-a-uk-savings-account-name',
  get:     'individuals-savings-income-get-retrieve-uk-savings-account-annual-summary',
  put:     'individuals-savings-income-put-create-and-amend-a-uk-savings-account-annual-summary',
};

type Account = { id: string; name: string; untaxed?: number; taxed?: number; loaded: boolean };

// HMRC's account name rule.
const NAME_RE = /^[A-Za-z0-9 &'()*,\-./@£]{1,32}$/;

export default function UkSavings({ taxYear, qs }: { taxYear: string; qs: string }) {
  const { cat } = useCatalog(qs);
  const t = useTranslations('yeSavings');
  const call = useCall(qs, taxYear);
  const [list, setList] = useState<Account[] | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [editing, setEditing] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [busy, setBusy] = useState(false);
  const allowed = !!cat?.endpoints.find(e => e.id === EP.put)?.allowed;

  const load = useCallback(async () => {
    const r = await call(EP.list);
    if (!r.ok) { setList([]); if (!isNotFound(r)) setMsg({ ok: false, text: errorText(r) }); return; }
    const accts = ((r.body as { savingsAccounts?: { savingsAccountId: string; accountName?: string }[] } | null)?.savingsAccounts ?? [])
      .map(a => ({ id: a.savingsAccountId, name: a.accountName ?? a.savingsAccountId, loaded: false } as Account));
    setList(accts);
    const withAmounts = await Promise.all(accts.map(async a => {
      const d = await call(EP.get, { savingsId: a.id });
      const b = (d.ok ? d.body : null) as { taxedUkInterest?: number; untaxedUkInterest?: number } | null;
      return { ...a, untaxed: b?.untaxedUkInterest, taxed: b?.taxedUkInterest, loaded: true };
    }));
    setList(withAmounts);
  }, [call]);
  useEffect(() => { setList(null); setMsg(null); setEditing(null); setAdding(false); load(); }, [load]);

  async function act(fn: () => Promise<CallOut>, done: string) {
    setBusy(true); setMsg(null);
    const r = await fn();
    setBusy(false);
    if (!r.ok) { setMsg({ ok: false, text: errorText(r) }); return null; }
    setMsg({ ok: true, text: done });
    await load();
    return r;
  }

  const amounts = (untaxed: number | null, taxed: number | null) => ({
    ...(untaxed !== null ? { untaxedUkInterest: untaxed } : {}),
    ...(taxed !== null ? { taxedUkInterest: taxed } : {}),
  });

  return (
    <div>
      <p className="text-sm mb-3" style={{ color: '#4A4035' }}>{t('intro')}</p>
      {cat && !allowed && <p className="text-sm mb-3 p-3 rounded-lg" style={ui.note}>{t('notOn')}</p>}
      {msg && <p role="status" className="text-sm mb-3 p-3 rounded-lg" style={{ backgroundColor: msg.ok ? '#E2EDE2' : '#FEE2E2', color: msg.ok ? '#2F5232' : '#991B1B' }}>{msg.text}</p>}
      {list === null && <p className="text-sm" style={{ color: '#6B6256' }}>{t('loading')}</p>}
      {list !== null && list.length === 0 && <p className="text-sm mb-3" style={{ color: '#4A4035' }}>{t('none')}</p>}

      <div className="flex flex-col gap-3">
        {list?.map(a => (
          <div key={a.id} style={ui.card}>
            <div className="flex flex-wrap items-start justify-between gap-2">
              <p className="font-semibold text-sm" style={{ color: '#1C1208' }}>{a.name}</p>
              <div className="text-sm text-right" style={{ color: '#1C1208' }}>
                {!a.loaded ? <span style={{ color: '#6B6256' }}>{t('loadingShort')}</span>
                  : a.untaxed === undefined && a.taxed === undefined ? <span style={{ color: '#7A4A1E' }}>{t('noAmount', { year: taxYear })}</span>
                  : <>
                      <div>{t('interest')} <strong>{gbp(a.untaxed ?? 0)}</strong></div>
                      {!!a.taxed && <div>{t('taxedInterest')} <strong>{gbp(a.taxed)}</strong></div>}
                    </>}
              </div>
            </div>
            {allowed && editing !== a.id && (
              <button type="button" className="mt-3" style={ui.secondaryBtn} disabled={busy} onClick={() => { setEditing(a.id); setMsg(null); }}>
                {a.untaxed === undefined && a.taxed === undefined ? t('addAmount') : t('changeAmount')}
              </button>
            )}
            {editing === a.id && (
              <AmountsForm a={a} busy={busy} onCancel={() => setEditing(null)}
                onSave={async (untaxed, taxed, name) => {
                  if (name !== a.name) {
                    const renamed = await act(() => call(EP.rename, { savingsId: a.id }, { accountName: name }), t('saved', { name }));
                    if (!renamed) return;
                  }
                  const ok = await act(() => call(EP.put, { savingsId: a.id }, amounts(untaxed, taxed)), t('saved', { name }));
                  if (ok) setEditing(null);
                }} />
            )}
          </div>
        ))}
      </div>

      {allowed && list !== null && (adding ? (
        <AddForm busy={busy} onCancel={() => setAdding(false)}
          onSave={async (name, untaxed, taxed) => {
            const r = await act(() => call(EP.add, {}, { accountName: name }), t('added', { name }));
            const id = (r?.body as { savingsAccountId?: string } | null)?.savingsAccountId;
            if (r && id && (untaxed !== null || taxed !== null)) {
              await act(() => call(EP.put, { savingsId: id }, amounts(untaxed, taxed)), t('saved', { name }));
            }
            if (r) setAdding(false);
          }} />
      ) : (
        <button type="button" className="mt-4" style={ui.primaryBtn} disabled={busy} onClick={() => { setAdding(true); setMsg(null); }}>
          {t('addBtn')}
        </button>
      ))}
    </div>
  );
}

function parse(untaxed: string, taxed: string): { u: number | null; tx: number | null } | null {
  const u = untaxed.trim() ? money(untaxed) : null, tx = taxed.trim() ? money(taxed) : null;
  if ((untaxed.trim() && (u === null || u < 0)) || (taxed.trim() && (tx === null || tx < 0))) return null;
  return { u, tx };
}

function AmountFields({ id, untaxed, setUntaxed, taxed, setTaxed }: { id: string; untaxed: string; setUntaxed: (v: string) => void; taxed: string; setTaxed: (v: string) => void }) {
  const t = useTranslations('yeSavings');
  return (
    <>
      <div>
        <label htmlFor={`${id}-u`} style={ui.lbl}>{t('untaxedLabel')} (£)</label>
        <input id={`${id}-u`} inputMode="decimal" style={ui.input} value={untaxed} onChange={e => setUntaxed(e.target.value)} />
        <span style={{ ...ui.hint, marginTop: '0.3rem' }}>{t('untaxedHint')}</span>
      </div>
      <div>
        <label htmlFor={`${id}-t`} style={ui.lbl}>{t('taxedLabel')} (£)</label>
        <input id={`${id}-t`} inputMode="decimal" style={ui.input} value={taxed} onChange={e => setTaxed(e.target.value)} />
        <span style={{ ...ui.hint, marginTop: '0.3rem' }}>{t('taxedHint')}</span>
      </div>
    </>
  );
}

function AmountsForm({ a, busy, onSave, onCancel }: { a: Account; busy: boolean; onSave: (u: number | null, tx: number | null, name: string) => void; onCancel: () => void }) {
  const [name, setName] = useState(a.name);
  const [untaxed, setUntaxed] = useState(a.untaxed !== undefined ? String(a.untaxed) : '');
  const [taxed, setTaxed] = useState(a.taxed !== undefined ? String(a.taxed) : '');
  const [err, setErr] = useState('');
  const t = useTranslations('yeSavings');
  return (
    <form className="mt-3 pt-3" style={{ borderTop: '1px solid #E8E2DA' }} onSubmit={ev => {
      ev.preventDefault();
      const p = parse(untaxed, taxed);
      if (!p || (p.u === null && p.tx === null)) { setErr(t('errAmount')); return; }
      if (!NAME_RE.test(name.trim())) { setErr(t('errName')); return; }
      setErr(''); onSave(p.u, p.tx, name.trim());
    }}>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-start">
        <div className="sm:col-span-2">
          <label htmlFor={`${a.id}-n`} style={ui.lbl}>{t('accountName')}</label>
          <input id={`${a.id}-n`} style={ui.input} maxLength={32} value={name} onChange={e => setName(e.target.value)} />
        </div>
        <AmountFields id={a.id} untaxed={untaxed} setUntaxed={setUntaxed} taxed={taxed} setTaxed={setTaxed} />
      </div>
      <p className="text-xs mt-2" style={{ color: '#6B6256' }}>{t('zeroToRemove')}</p>
      {err && <p className="text-sm mt-2" style={{ color: '#991B1B' }}>{err}</p>}
      <div className="flex gap-3 mt-3">
        <button type="submit" style={ui.primaryBtn} disabled={busy}>{busy ? t('saving') : t('save')}</button>
        <button type="button" style={ui.secondaryBtn} onClick={onCancel}>{t('cancel')}</button>
      </div>
    </form>
  );
}

function AddForm({ busy, onSave, onCancel }: { busy: boolean; onSave: (name: string, u: number | null, tx: number | null) => void; onCancel: () => void }) {
  const [name, setName] = useState('');
  const [untaxed, setUntaxed] = useState('');
  const [taxed, setTaxed] = useState('');
  const [err, setErr] = useState('');
  const t = useTranslations('yeSavings');
  return (
    <form className="mt-4" style={ui.card} onSubmit={ev => {
      ev.preventDefault();
      if (!NAME_RE.test(name.trim())) { setErr(t('errName')); return; }
      const p = parse(untaxed, taxed);
      if (!p) { setErr(t('errAmount')); return; }
      setErr(''); onSave(name.trim(), p.u, p.tx);
    }}>
      <p className="font-semibold text-sm mb-3" style={{ color: '#1C1208' }}>{t('addTitle')}</p>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-start">
        <div className="sm:col-span-2">
          <label htmlFor="sav-name" style={ui.lbl}>{t('accountName')}</label>
          <input id="sav-name" style={ui.input} maxLength={32} placeholder={t('namePlaceholder')} value={name} onChange={e => setName(e.target.value)} />
          <span style={{ ...ui.hint, marginTop: '0.3rem' }}>{t('nameHint')}</span>
        </div>
        <AmountFields id="sav-new" untaxed={untaxed} setUntaxed={setUntaxed} taxed={taxed} setTaxed={setTaxed} />
      </div>
      {err && <p className="text-sm mt-2" style={{ color: '#991B1B' }}>{err}</p>}
      <div className="flex gap-3 mt-3">
        <button type="submit" style={ui.primaryBtn} disabled={busy}>{busy ? t('adding') : t('addAccount')}</button>
        <button type="button" style={ui.secondaryBtn} onClick={onCancel}>{t('cancel')}</button>
      </div>
    </form>
  );
}
