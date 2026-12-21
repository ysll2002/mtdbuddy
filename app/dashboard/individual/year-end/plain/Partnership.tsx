'use client';
import { useCallback, useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';
import { useCatalog, useCall, errorText, isNotFound, money, gbp, ui, type CallOut } from './api';

// Income from a partnership you are a partner in: your share of the
// partnership's profit, as the partnership's own tax return shows it (the
// "partnership statement" the nominated partner gives each partner). One
// submission per partnership, keyed by the partnership's UTR.
//
// Individuals Partner Income 1.0: list, retrieve, create or amend (PUT with
// the UTR in the body) and delete. Only the common SA104 boxes are asked
// here; on a change, everything else HMRC already holds for that partnership
// is sent back unchanged, so nothing entered elsewhere is lost.

const EP = {
  list: 'individuals-partner-income-get-list-all-partner-income-submissions',
  get:  'individuals-partner-income-get-retrieve-partner-income',
  put:  'individuals-partner-income-put-create-or-amend-partner-income',
  del:  'individuals-partner-income-delete-delete-partner-income',
};

type Obj = Record<string, unknown>;
type Partnership = { utr: string; name: string; data: Obj | null };

// HMRC's patterns (Individuals Partner Income 1.0 request).
const UTR_RE = /^[0-9]{10}$/;
const NAME_RE = /^.{1,105}$/;
const TRADE_RE = /^.{1,30}$/;

// The plain questions: where each answer goes in HMRC's body. Trade fields
// go into the first trade (partnershipTrades[0]).
type Q = { key: string; path: string[]; trade?: boolean; negative?: boolean };
const MONEY: Q[] = [
  { key: 'profit',       path: ['tradingOrProfessionalProfits', 'shareOfProfitOrLoss'], trade: true, negative: true },
  { key: 'adjusted',     path: ['tradingOrProfessionalProfits', 'adjustedProfit'], trade: true },
  { key: 'taxable',      path: ['tradingOrProfessionalProfits', 'shareOfTaxableProfit'], trade: true },
  { key: 'loss',         path: ['tradingOrProfessionalLosses', 'adjustedLoss'], trade: true },
  { key: 'cis',          path: ['taxPaidAndDeductions', 'shareOfCisDeductionsByContractors'] },
  { key: 'taxOff',       path: ['taxPaidAndDeductions', 'shareOfTaxTakenOffTradingIncome'] },
  { key: 'savings',      path: ['untaxedSavingsIncome', 'shareOfUkUntaxedSavingsIncome'] },
  { key: 'dividends',    path: ['taxedIncomeAndDividendIncome', 'shareOfDividendIncome'] },
  { key: 'property',     path: ['ukPropertyIncome', 'shareOfProfitOrLoss'], negative: true },
];

const isObj = (v: unknown): v is Obj => !!v && typeof v === 'object' && !Array.isArray(v);

function getIn(o: Obj | undefined, path: string[]): unknown {
  let cur: unknown = o;
  for (const p of path) cur = isObj(cur) ? cur[p] : undefined;
  return cur;
}

/** Set (or, with undefined, remove) a value, dropping objects left empty. */
function setIn(o: Obj, path: string[], v: unknown) {
  const [head, ...rest] = path;
  if (!rest.length) { if (v === undefined) delete o[head]; else o[head] = v; return; }
  const child = isObj(o[head]) ? { ...(o[head] as Obj) } : {};
  setIn(child, rest, v);
  if (Object.keys(child).length) o[head] = child; else delete o[head];
}

export default function Partnership({ taxYear, qs }: { taxYear: string; qs: string }) {
  const { cat } = useCatalog(qs);
  const t = useTranslations('yePartner');
  const call = useCall(qs, taxYear);
  const [list, setList] = useState<Partnership[] | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [editing, setEditing] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [busy, setBusy] = useState(false);
  const allowed = !!cat?.endpoints.find(e => e.id === EP.put)?.allowed;

  const load = useCallback(async () => {
    const r = await call(EP.list);
    if (!r.ok) { setList([]); if (!isNotFound(r)) setMsg({ ok: false, text: errorText(r) }); return; }
    const subs = ((r.body as { partnerIncomeSubmissions?: { partnershipUtr: string; partnershipName?: string }[] } | null)?.partnerIncomeSubmissions ?? [])
      .map(s => ({ utr: s.partnershipUtr, name: s.partnershipName ?? s.partnershipUtr, data: null } as Partnership));
    setList(subs);
    setList(await Promise.all(subs.map(async s => {
      const d = await call(EP.get, { partnershipUtr: s.utr });
      return { ...s, data: d.ok && isObj(d.body) ? d.body : {} };
    })));
  }, [call]);
  useEffect(() => { setList(null); setMsg(null); setEditing(null); setAdding(false); load(); }, [load]);

  async function act(fn: () => Promise<CallOut>, done: string) {
    setBusy(true); setMsg(null);
    const r = await fn();
    setBusy(false);
    if (!r.ok) { setMsg({ ok: false, text: errorText(r) }); return false; }
    setMsg({ ok: true, text: done });
    await load();
    return true;
  }

  const save = (body: Obj, name: string) => act(() => call(EP.put, {}, body), t('saved', { name }));

  return (
    <div>
      <p className="text-sm mb-3" style={{ color: '#4A4035' }}>{t('intro')}</p>
      {cat && !allowed && <p className="text-sm mb-3 p-3 rounded-lg" style={ui.note}>{t('notOn')}</p>}
      {msg && <p role="status" className="text-sm mb-3 p-3 rounded-lg" style={{ backgroundColor: msg.ok ? '#E2EDE2' : '#FEE2E2', color: msg.ok ? '#2F5232' : '#991B1B' }}>{msg.text}</p>}
      {list === null && <p className="text-sm" style={{ color: '#6B6256' }}>{t('loading')}</p>}
      {list !== null && list.length === 0 && msg?.ok !== false && <p className="text-sm mb-3" style={{ color: '#4A4035' }}>{t('none', { year: taxYear })}</p>}

      <div className="flex flex-col gap-3">
        {list?.map(p => {
          const trade = (p.data?.partnershipTrades as Obj[] | undefined)?.[0];
          const taxable = getIn(trade, ['tradingOrProfessionalProfits', 'shareOfTaxableProfit']);
          return (
            <div key={p.utr} style={ui.card}>
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="font-semibold text-sm" style={{ color: '#1C1208' }}>{p.name}</p>
                  <p className="text-xs" style={{ color: '#6B6256' }}>{t('utr')} {p.utr}</p>
                </div>
                <p className="text-sm" style={{ color: '#1C1208' }}>
                  {p.data === null ? <span style={{ color: '#6B6256' }}>{t('loadingShort')}</span>
                    : typeof taxable === 'number' ? <>{t('q.taxable')} <strong>{gbp(taxable)}</strong></> : null}
                </p>
              </div>
              {allowed && p.data !== null && editing !== p.utr && (
                <div className="flex flex-wrap gap-3 mt-3">
                  <button type="button" style={ui.secondaryBtn} disabled={busy} onClick={() => { setEditing(p.utr); setMsg(null); }}>{t('change')}</button>
                  <button type="button" style={ui.linkBtn} disabled={busy}
                    onClick={() => act(() => call(EP.del, { partnershipUtr: p.utr }), t('removed', { name: p.name }))}>{t('remove')}</button>
                </div>
              )}
              {editing === p.utr && p.data && (
                <PartnerForm existing={p.data} busy={busy} onCancel={() => setEditing(null)}
                  onSave={async (body, name) => { if (await save(body, name)) setEditing(null); }} />
              )}
            </div>
          );
        })}
      </div>

      {allowed && list !== null && (adding ? (
        <div className="mt-4" style={ui.card}>
          <p className="font-semibold text-sm mb-3" style={{ color: '#1C1208' }}>{t('addTitle')}</p>
          <PartnerForm existing={null} busy={busy} onCancel={() => setAdding(false)}
            onSave={async (body, name) => { if (await save(body, name)) setAdding(false); }} />
        </div>
      ) : (
        <button type="button" className="mt-4" style={ui.primaryBtn} disabled={busy} onClick={() => { setAdding(true); setMsg(null); }}>
          {t('addBtn')}
        </button>
      ))}
    </div>
  );
}

function PartnerForm({ existing, busy, onSave, onCancel }: {
  existing: Obj | null; busy: boolean; onSave: (body: Obj, name: string) => void; onCancel: () => void;
}) {
  const t = useTranslations('yePartner');
  const trade0 = (existing?.partnershipTrades as Obj[] | undefined)?.[0];
  const str = (v: unknown) => (typeof v === 'number' || typeof v === 'string' ? String(v) : '');
  const [name, setName] = useState(str(existing?.partnershipName));
  const [utr, setUtr] = useState(str(existing?.partnershipUtr));
  const [trade, setTrade] = useState(str(trade0?.tradeDescription));
  const [start, setStart] = useState(str(existing?.startDate));
  const [end, setEnd] = useState(str(existing?.endDate));
  const [cash, setCash] = useState(existing?.cashBasis === true);
  const [class4, setClass4] = useState(getIn(existing ?? undefined, ['nationalInsuranceContributions', 'class4Exemption']) === true);
  const [vals, setVals] = useState<Record<string, string>>(() =>
    Object.fromEntries(MONEY.map(q => [q.key, str(getIn(q.trade ? trade0 : existing ?? undefined, q.path))])));
  const [err, setErr] = useState('');
  const uid = existing ? str(existing.partnershipUtr) : 'new';

  function submit(ev: React.FormEvent) {
    ev.preventDefault();
    const n = name.trim(), u = utr.replace(/\s/g, ''), td = trade.trim();
    if (!NAME_RE.test(n)) { setErr(t('errName')); return; }
    if (!UTR_RE.test(u)) { setErr(t('errUtr')); return; }
    const nums: Record<string, number | undefined> = {};
    for (const q of MONEY) {
      const raw = vals[q.key].trim();
      if (!raw) { nums[q.key] = undefined; continue; }
      const v = money(raw);
      if (v === null || (!q.negative && v < 0)) { setErr(t('errAmount', { field: t(`q.${q.key}`) })); return; }
      nums[q.key] = v;
    }
    // HMRC takes the trading profit as a set: all three figures, or none.
    const trio = ['profit', 'adjusted', 'taxable'];
    if (trio.some(k => nums[k] !== undefined) && !trio.every(k => nums[k] !== undefined)) { setErr(t('errProfitSet')); return; }
    const tradeHas = MONEY.some(q => q.trade && nums[q.key] !== undefined);
    if ((tradeHas || td) && !TRADE_RE.test(td)) { setErr(t('errTrade')); return; }
    if (start && end && start > end) { setErr(t('errDates')); return; }

    // Start from what HMRC holds, so boxes not asked here are kept.
    const body: Obj = JSON.parse(JSON.stringify(existing ?? {}));
    delete body.submittedOn;
    body.partnershipUtr = u;
    body.partnershipName = n;
    setIn(body, ['startDate'], start || undefined);
    setIn(body, ['endDate'], end || undefined);
    setIn(body, ['cashBasis'], cash || existing?.cashBasis !== undefined ? cash : undefined);
    const nic = isObj(body.nationalInsuranceContributions) ? body.nationalInsuranceContributions : {};
    setIn(body, ['nationalInsuranceContributions', 'class4Exemption'], class4 || nic.class4Exemption !== undefined ? class4 : undefined);

    const trades = Array.isArray(body.partnershipTrades) ? [...(body.partnershipTrades as Obj[])] : [];
    const first: Obj = trades[0] ? { ...trades[0] } : {};
    for (const q of MONEY) {
      if (q.trade) setIn(first, q.path, nums[q.key]);
      else setIn(body, q.path, nums[q.key]);
    }
    if (td) first.tradeDescription = td;
    const firstHasFigures = Object.keys(first).some(k => k !== 'tradeDescription');
    if (td && (firstHasFigures || trades.length)) trades[0] = first; else if (!td) trades.shift();
    if (trades.length) body.partnershipTrades = trades; else delete body.partnershipTrades;

    setErr(''); onSave(body, n);
  }

  return (
    <form className={existing ? 'mt-3 pt-3' : ''} style={existing ? { borderTop: '1px solid #E8E2DA' } : undefined} onSubmit={submit} noValidate>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-start">
        <div>
          <label htmlFor={`pt-${uid}-name`} style={ui.lbl}>{t('name')}</label>
          <input id={`pt-${uid}-name`} style={ui.input} maxLength={105} value={name} onChange={e => setName(e.target.value)} />
        </div>
        <div>
          <label htmlFor={`pt-${uid}-utr`} style={ui.lbl}>{t('utrLabel')}</label>
          <input id={`pt-${uid}-utr`} style={ui.input} inputMode="numeric" maxLength={13} value={utr} disabled={!!existing} onChange={e => setUtr(e.target.value)} />
          <span style={{ ...ui.hint, marginTop: '0.3rem' }}>{t('utrHint')}</span>
        </div>
        <div className="sm:col-span-2">
          <label htmlFor={`pt-${uid}-trade`} style={ui.lbl}>{t('trade')}</label>
          <input id={`pt-${uid}-trade`} style={ui.input} maxLength={30} placeholder={t('tradePlaceholder')} value={trade} onChange={e => setTrade(e.target.value)} />
        </div>
        {MONEY.map(q => (
          <div key={q.key}>
            <label htmlFor={`pt-${uid}-${q.key}`} style={ui.lbl}>{t(`q.${q.key}`)} (£)</label>
            <input id={`pt-${uid}-${q.key}`} inputMode="decimal" style={ui.input} value={vals[q.key]}
              onChange={e => setVals(v => ({ ...v, [q.key]: e.target.value }))} />
            <span style={{ ...ui.hint, marginTop: '0.3rem' }}>{t(`h.${q.key}`)}</span>
          </div>
        ))}
        <div>
          <label htmlFor={`pt-${uid}-start`} style={ui.lbl}>{t('start')}</label>
          <input id={`pt-${uid}-start`} type="date" style={ui.input} value={start} onChange={e => setStart(e.target.value)} />
        </div>
        <div>
          <label htmlFor={`pt-${uid}-end`} style={ui.lbl}>{t('end')}</label>
          <input id={`pt-${uid}-end`} type="date" style={ui.input} value={end} onChange={e => setEnd(e.target.value)} />
        </div>
      </div>
      <label className="flex items-start gap-2 text-sm mt-3" style={{ color: '#1C1208' }}>
        <input type="checkbox" className="mt-1" checked={cash} onChange={e => setCash(e.target.checked)} />{t('cash')}
      </label>
      <label className="flex items-start gap-2 text-sm mt-2" style={{ color: '#1C1208' }}>
        <input type="checkbox" className="mt-1" checked={class4} onChange={e => setClass4(e.target.checked)} />{t('class4')}
      </label>
      <p className="text-xs mt-2" style={{ color: '#6B6256' }}>{t('statementHint')}</p>
      {err && <p className="text-sm mt-2" style={{ color: '#991B1B' }}>{err}</p>}
      <div className="flex gap-3 mt-3">
        <button type="submit" style={ui.primaryBtn} disabled={busy}>{busy ? t('saving') : existing ? t('save') : t('addPartnership')}</button>
        <button type="button" style={ui.secondaryBtn} onClick={onCancel}>{t('cancel')}</button>
      </div>
    </form>
  );
}
