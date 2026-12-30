'use client';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslations } from 'next-intl';
import { fitToSchema } from '@/components/hmrc/SchemaForm';
import { variantFor } from '../EoyWorkspace';
import { useCatalog, useCall, errorText, isNotFound, money, gbp, ui, yearEnded, type CallOut } from './api';

// Capital gains: things sold or given away in the year (UK homes, shares,
// crypto, other property and assets) and losses from earlier years.
//
// Individuals Capital Gains Income 3.0. HMRC keeps one record per tax year for
// homes and one for everything else, and a PUT replaces the whole record. So
// every save starts from what HMRC holds: entries and fields not asked here go
// back unchanged, and nothing is sent if HMRC's record could not be read or
// has changed since it was shown. HMRC takes off losses and the tax-free
// allowance itself, in the final calculation.
//
// Sales of UK homes already reported within 60 days ("PPD") are shown, not
// edited: HMRC adds them to the return. Reliefs other than Private Residence
// Relief, and corrections to 60-day reports, are in the detailed forms.

const EP = {
  homeGet:  'individuals-capital-gains-income-get-retrieve-cgt-residential-property-disposals-non-ppd',
  homePut:  'individuals-capital-gains-income-put-create-and-amend-cgt-residential-property-disposals-non-ppd',
  homeDel:  'individuals-capital-gains-income-delete-delete-cgt-residential-property-disposals-non-ppd',
  ppdGet:   'individuals-capital-gains-income-get-retrieve-report-and-pay-capital-gains-tax-on-residential-property-overrides-ppd',
  otherGet: 'individuals-capital-gains-income-get-retrieve-other-capital-gains-and-disposals',
  otherPut: 'individuals-capital-gains-income-put-create-and-amend-other-capital-gains-and-disposals',
  otherDel: 'individuals-capital-gains-income-delete-delete-other-capital-gains-and-disposals',
};

type Obj = Record<string, unknown>;
type ListKey = 'disposals' | 'otherGains' | 'unlistedShares' | 'cryptoassets';
const OTHER_LISTS: ListKey[] = ['otherGains', 'unlistedShares', 'cryptoassets'];

const KINDS = ['uk-home', 'listed-shares', 'unlisted-shares', 'crypto', 'non-uk-residential-property', 'other-property', 'other-assets'] as const;
type Kind = typeof KINDS[number];
const listOf = (k: Kind): ListKey => k === 'uk-home' ? 'disposals' : k === 'unlisted-shares' ? 'unlistedShares' : k === 'crypto' ? 'cryptoassets' : 'otherGains';
const kindOf = (list: ListKey, e: Obj): Kind =>
  list === 'disposals' ? 'uk-home' : list === 'unlistedShares' ? 'unlisted-shares' : list === 'cryptoassets' ? 'crypto' : (e.assetType as Kind);

// Fields this form asks for or works out. An entry with anything else (another
// relief, tax already paid) can be removed here but is changed in the detailed
// forms, because its other figures may depend on the gain.
const KNOWN = new Set(['numberOfDisposals', 'customerReference', 'disposalDate', 'completionDate', 'disposalProceeds', 'acquisitionDate',
  'acquisitionAmount', 'improvementCosts', 'additionalCosts', 'prfAmount', 'gainsBeforeLosses', 'amountOfNetGain', 'amountOfNetLoss',
  'claimOrElectionCodes', 'assetType', 'assetDescription', 'tokenName', 'companyName', 'companyRegistrationNumber', 'allowableCosts', 'losses']);
const isSimple = (e: Obj) => {
  const codes = (e.claimOrElectionCodes as string[] | undefined) ?? [];
  return Object.keys(e).every(k => KNOWN.has(k)) && (codes.length === 0 || ('prfAmount' in e && codes.length === 1 && (codes[0] === 'PRR' || codes[0] === 'LET')));
};

// HMRC takes letters (Latin alphabet), numbers and a few signs in names; a
// comma or slash in an address would be refused, so those become spaces.
const cleanName = (s: string) => s.replace(/[^0-9a-zA-Z{\u00C0-\u02FF\u2019}\- _&`():.'^]/g, ' ').replace(/\s+/g, ' ').trim();
const CRN_RE = /^(?:\d{8}|[A-Za-z]{2}\d{6})$/;

const round = (n: number) => Math.round(n * 100) / 100;
const hasNet = (e: Obj) => typeof e.amountOfNetLoss === 'number' || typeof e.amountOfNetGain === 'number';
const netOf = (e: Obj) => typeof e.amountOfNetLoss === 'number' ? -e.amountOfNetLoss
  : typeof e.amountOfNetGain === 'number' ? e.amountOfNetGain : round(Number(e.gainsBeforeLosses ?? 0) - Number(e.losses ?? 0));
// HMRC takes the net gain or loss of unlisted shares but does not return it
// (seen in the sandbox, 2026-12-30). Put it back, or the next save would drop it.
const withNet = (e: Obj): Obj => {
  if (hasNet(e) || !isSimple(e)) return e;
  const n = netOf(e);
  return n < 0 ? { ...e, amountOfNetLoss: -n } : { ...e, amountOfNetGain: n };
};
const isObj = (v: unknown): v is Obj => !!v && typeof v === 'object' && !Array.isArray(v);

type Held = { home: Obj[]; other: Obj; ppd: Obj[] };

export default function CapitalGains({ taxYear, qs }: { taxYear: string; qs: string }) {
  const { cat } = useCatalog(qs);
  const t = useTranslations('yeGains');
  const call = useCall(qs, taxYear);
  const [held, setHeld] = useState<Held | null>(null);
  const [failed, setFailed] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [open, setOpen] = useState<string | null>(null); // 'new', 'losses' or '<list>:<index>'
  const [busy, setBusy] = useState(false);
  const allowed = !!cat?.endpoints.find(e => e.id === EP.otherPut)?.allowed;
  const ended = yearEnded(taxYear);

  /** A PUT body for this year from what HMRC holds: only fields its form has. */
  const fit = useCallback((id: string, v: Obj): Obj => {
    const bodies = cat?.endpoints.find(e => e.id === id)?.bodies ?? [];
    const schema = bodies[variantFor(bodies.map(b => b.title), taxYear)]?.schema;
    return schema ? ((fitToSchema(v as never, schema) as Obj | undefined) ?? {}) : {};
  }, [cat, taxYear]);

  const read = useCallback(async (): Promise<{ held: Held } | { error: CallOut }> => {
    const [h, o, p] = await Promise.all([call(EP.homeGet), call(EP.otherGet), call(EP.ppdGet)]);
    for (const r of [h, o, p]) if (!r.ok && !isNotFound(r)) return { error: r };
    const home = h.ok && isObj(h.body) ? fit(EP.homePut, { disposals: (h.body.customerAddedDisposals as Obj | undefined)?.disposals ?? [] }) : {};
    const ppd = p.ok && isObj(p.body) ? [...(p.body.singlePropertyDisposals as Obj[] ?? []), ...(p.body.multiplePropertyDisposals as Obj[] ?? [])] : [];
    const other = o.ok && isObj(o.body) ? fit(EP.otherPut, o.body) : {};
    for (const list of OTHER_LISTS) if (Array.isArray(other[list])) other[list] = (other[list] as Obj[]).map(withNet);
    return { held: { home: (home.disposals as Obj[] | undefined) ?? [], other, ppd } };
  }, [call, fit]);

  const load = useCallback(async () => {
    const r = await read();
    if ('error' in r) { setFailed(true); setHeld(null); setMsg({ ok: false, text: errorText(r.error) }); return; }
    setFailed(false); setHeld(r.held);
  }, [read]);
  useEffect(() => {
    setHeld(null); setMsg(null); setOpen(null); setFailed(false);
    if (cat && allowed) load();
  }, [cat, allowed, load]);

  /** Read again, make the change on that, send it, and show what HMRC now holds. */
  async function save(list: 'home' | 'other', change: (h: Held) => Held, done: string) {
    setBusy(true); setMsg(null);
    const now = await read();
    if ('error' in now) { setBusy(false); setMsg({ ok: false, text: errorText(now.error) }); return; }
    if (JSON.stringify(now.held) !== JSON.stringify(held)) { setBusy(false); setHeld(now.held); setOpen(null); setMsg({ ok: false, text: t('changed') }); return; }
    const next = change(now.held);
    let r: CallOut;
    if (list === 'home') {
      r = next.home.length ? await call(EP.homePut, {}, { disposals: next.home }) : await call(EP.homeDel);
    } else {
      const body = Object.fromEntries(Object.entries(next.other).filter(([, v]) => Array.isArray(v) ? v.length : isObj(v) ? Object.keys(v).length : v !== undefined));
      r = Object.keys(body).length ? await call(EP.otherPut, {}, body) : await call(EP.otherDel);
    }
    if (!r.ok) { setBusy(false); setMsg({ ok: false, text: errorText(r) }); return; }
    // Stay busy until the new record is on screen, so the next change starts from it.
    await load();
    setBusy(false); setOpen(null);
    setMsg({ ok: true, text: done });
  }

  const entries = useMemo(() => !held ? [] : [
    ...held.home.map((e, i) => ({ list: 'disposals' as ListKey, i, e })),
    ...OTHER_LISTS.flatMap(list => ((held.other[list] as Obj[] | undefined) ?? []).map((e, i) => ({ list, i, e }))),
  ], [held]);

  const withList = (h: Held, list: ListKey, f: (l: Obj[]) => Obj[]): Held => list === 'disposals'
    ? { ...h, home: f(h.home) }
    : { ...h, other: { ...h.other, [list]: f((h.other[list] as Obj[] | undefined) ?? []) } };
  const nameOf = (e: Obj, kind: Kind) => String(e.customerReference ?? e.assetDescription ?? t(`kind.${kind}`));
  const amount = (n: number) => n < 0 ? t('lossOf', { amount: gbp(-n) }) : t('gainOf', { amount: gbp(n) });

  const losses = (held?.other.losses as Obj | undefined) ?? {};
  const canEdit = allowed && ended && !!held && !failed;

  return (
    <div>
      <p className="text-sm mb-3" style={{ color: '#4A4035', lineHeight: 1.6 }}>{t('intro')}</p>
      {cat && !allowed && <p className="text-sm mb-3 p-3 rounded-lg" style={ui.note}>{t('notOn')}</p>}
      {msg && <p role="status" className="text-sm mb-3 p-3 rounded-lg" style={{ backgroundColor: msg.ok ? '#E2EDE2' : '#FEE2E2', color: msg.ok ? '#2F5232' : '#991B1B' }}>{msg.text}</p>}
      {failed && <button type="button" style={ui.secondaryBtn} onClick={() => { setMsg(null); load(); }}>{t('retry')}</button>}
      {allowed && !held && !failed && <p className="text-sm" style={{ color: '#6B6256' }}>{t('loading')}</p>}
      {held && entries.length === 0 && <p className="text-sm mb-3" style={{ color: '#4A4035' }}>{t('none', { year: taxYear })}</p>}

      <div className="flex flex-col gap-3">
        {entries.map(({ list, i, e }) => {
          const key = `${list}:${i}`, kind = kindOf(list, e), name = nameOf(e, kind);
          return (
            <div key={key} style={ui.card}>
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="font-semibold text-sm" style={{ color: '#1C1208' }}>{name}</p>
                  <p className="text-xs" style={{ color: '#6B6256' }}>{t(`kind.${kind}`)} · {t('soldOn', { date: String(e.disposalDate ?? '') })}</p>
                </div>
                <p className="text-sm font-semibold" style={{ color: '#1C1208' }}>{hasNet(e) ? amount(netOf(e)) : ''}</p>
              </div>
              {canEdit && open !== key && (
                <div className="flex flex-wrap gap-3 mt-3">
                  {isSimple(e) && <button type="button" style={ui.secondaryBtn} disabled={busy} onClick={() => { setOpen(key); setMsg(null); }}>{t('change')}</button>}
                  <button type="button" style={ui.linkBtn} disabled={busy}
                    onClick={() => save(list === 'disposals' ? 'home' : 'other', h => withList(h, list, l => l.filter((_, j) => j !== i)), t('removed', { name }))}>{t('remove')}</button>
                </div>
              )}
              {canEdit && !isSimple(e) && <p className="text-xs mt-2" style={{ color: '#6B6256' }}>{t('detailedOnly')}</p>}
              {open === key && (
                <DisposalForm taxYear={taxYear} kind={kind} existing={e} busy={busy} onCancel={() => setOpen(null)}
                  onSave={(_, n) => save(list === 'disposals' ? 'home' : 'other', h => withList(h, list, l => l.map((x, j) => j === i ? n : x)), t('saved', { name: nameOf(n, kind) }))} />
              )}
            </div>
          );
        })}
      </div>

      {held && held.ppd.length > 0 && (
        <div className="mt-4" style={ui.card}>
          <p className="font-semibold text-sm" style={{ color: '#1C1208' }}>{t('ppdTitle')}</p>
          <p className="text-xs mt-1 mb-2" style={{ color: '#4A4035', lineHeight: 1.5 }}>{t('ppdBody')}</p>
          <ul className="text-sm" style={{ color: '#1C1208' }}>
            {held.ppd.map((p, i) => <li key={i}>{String(p.ppdSubmissionId ?? '')} · {t('completedOn', { date: String(p.completionDate ?? '') })} · {amount(netOf(p))}</li>)}
          </ul>
        </div>
      )}

      {allowed && held && !ended && <p className="text-sm mt-3 p-3 rounded-lg" style={ui.note}>{t('afterYearEnd', { date: `6 April ${Number(taxYear.slice(0, 4)) + 1}` })}</p>}

      {canEdit && (open === 'new' ? (
        <div className="mt-4" style={ui.card}>
          <p className="font-semibold text-sm mb-3" style={{ color: '#1C1208' }}>{t('addTitle')}</p>
          <DisposalForm taxYear={taxYear} existing={null} busy={busy} onCancel={() => setOpen(null)}
            onSave={(k, n) => save(k === 'uk-home' ? 'home' : 'other', h => withList(h, listOf(k), l => [...l, n]), t('saved', { name: nameOf(n, k) }))} />
        </div>
      ) : (
        <button type="button" className="mt-4" style={ui.primaryBtn} disabled={busy} onClick={() => { setOpen('new'); setMsg(null); }}>{t('addBtn')}</button>
      ))}

      {canEdit && (
        <div className="mt-4" style={ui.card}>
          <p className="font-semibold text-sm" style={{ color: '#1C1208' }}>{t('lossesTitle')}</p>
          <LossesForm key={JSON.stringify(losses)} losses={losses} busy={busy}
            onSave={l => save('other', h => ({ ...h, other: { ...h.other, losses: l } }), t('lossesSaved'))} />
        </div>
      )}
      {canEdit && <p className="text-xs mt-3" style={{ color: '#6B6256', lineHeight: 1.55 }}>{t('reliefsNote')}</p>}
    </div>
  );
}

function LossesForm({ losses, busy, onSave }: { losses: Obj; busy: boolean; onSave: (l: Obj) => void }) {
  const t = useTranslations('yeGains');
  const start = (k: string) => typeof losses[k] === 'number' ? String(losses[k]) : '';
  const [used, setUsed] = useState(start('broughtForwardLossesUsedInCurrentYear'));
  const [carry, setCarry] = useState(start('lossesToCarryForward'));
  const [err, setErr] = useState('');
  return (
    <form noValidate onSubmit={ev => {
      ev.preventDefault();
      const next: Obj = { ...losses };
      for (const [k, v] of [['broughtForwardLossesUsedInCurrentYear', used], ['lossesToCarryForward', carry]] as const) {
        const n = money(v);
        if (v.trim() && (n === null || n < 0)) { setErr(t('errAmount')); return; }
        if (n === null) delete next[k]; else next[k] = n;
      }
      setErr(''); onSave(next);
    }}>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-start mt-2">
        <div>
          <label htmlFor="cg-used" style={ui.lbl}>{t('lossesUsed')} (£)</label>
          <input id="cg-used" inputMode="decimal" style={ui.input} value={used} onChange={e => setUsed(e.target.value)} />
          <span style={{ ...ui.hint, marginTop: '0.3rem' }}>{t('lossesUsedHint')}</span>
        </div>
        <div>
          <label htmlFor="cg-carry" style={ui.lbl}>{t('lossesCarry')} (£)</label>
          <input id="cg-carry" inputMode="decimal" style={ui.input} value={carry} onChange={e => setCarry(e.target.value)} />
          <span style={{ ...ui.hint, marginTop: '0.3rem' }}>{t('lossesCarryHint')}</span>
        </div>
      </div>
      {err && <p role="alert" className="text-sm mt-2" style={{ color: '#991B1B' }}>{err}</p>}
      <button type="submit" className="mt-2" style={ui.secondaryBtn} disabled={busy}>{busy ? t('saving') : t('saveLosses')}</button>
    </form>
  );
}

function DisposalForm({ taxYear, kind: fixedKind, existing, busy, onSave, onCancel }: {
  taxYear: string; kind?: Kind; existing: Obj | null; busy: boolean;
  onSave: (kind: Kind, entry: Obj) => void; onCancel: () => void;
}) {
  const t = useTranslations('yeGains');
  const s = (k: string) => { const v = existing?.[k]; return typeof v === 'string' || typeof v === 'number' ? String(v) : ''; };
  const [kind, setKind] = useState<Kind | ''>(fixedKind ?? '');
  const [f, setF] = useState<Record<string, string>>({
    name: s('customerReference') || s('assetDescription'), company: s('companyName'), crn: s('companyRegistrationNumber'), token: s('tokenName'),
    count: s('numberOfDisposals') || '1', bought: s('acquisitionDate'), sold: s('disposalDate'), completed: s('completionDate'),
    proceeds: s('disposalProceeds'), cost: s('acquisitionAmount') || s('allowableCosts'), improve: s('improvementCosts'), fees: s('additionalCosts'), prr: s('prfAmount'),
  });
  const [letting, setLetting] = useState(((existing?.claimOrElectionCodes as string[] | undefined) ?? []).includes('LET'));
  const [err, setErr] = useState('');
  const set = (k: string, v: string) => setF(x => ({ ...x, [k]: v }));
  const home = kind === 'uk-home';
  const company = kind === 'listed-shares' || kind === 'unlisted-shares';
  const opt = (v: string) => v.trim() ? money(v) : 0;

  const proceeds = money(f.proceeds), cost = money(f.cost);
  const improve = home ? opt(f.improve) : 0, fees = home ? opt(f.fees) : 0, prr = home ? opt(f.prr) : 0;
  const ready = proceeds !== null && cost !== null && improve !== null && fees !== null && prr !== null;
  const beforeRelief = ready ? round(proceeds - cost - improve - fees) : 0;
  const net = ready ? round(beforeRelief - prr) : 0;

  function submit(ev: React.FormEvent) {
    ev.preventDefault();
    if (!kind) return;
    const name = cleanName(f.name), token = cleanName(f.token), co = f.company.trim(), crn = f.crn.trim().toUpperCase(), count = Number(f.count);
    const y = Number(taxYear.slice(0, 4)), from = `${y}-04-06`, to = `${y + 1}-04-05`;
    const fail = (k: string) => setErr(t(k, { from, to }));
    if (!name || name.length > 90) return fail('errName');
    if (company && (!co || co.length > 160)) return fail('errCompany');
    if (company && crn && !CRN_RE.test(crn)) return fail('errCrn');
    if (kind === 'crypto' && (!token || token.length > 90)) return fail('errToken');
    if (!Number.isInteger(count) || count < 1 || count > 9999) return fail('errCount');
    if (!f.bought || !f.sold || f.bought > f.sold) return fail('errBought');
    if (f.sold < from || f.sold > to) return fail('errSold');
    if (home && (!f.completed || f.completed < f.sold || f.completed > to)) return fail('errCompleted');
    if (!ready || [proceeds, cost, improve, fees, prr].some(n => n < 0)) return fail('errAmount');
    if (prr > 0 && prr > beforeRelief) return fail('errRelief');

    const result = net >= 0 ? { gainsBeforeLosses: net, amountOfNetGain: net } : { gainsBeforeLosses: 0, amountOfNetLoss: -net };
    const base = { numberOfDisposals: count, acquisitionDate: f.bought, disposalDate: f.sold, disposalProceeds: proceeds, ...result };
    const entry: Obj = home ? {
      ...base, customerReference: name, completionDate: f.completed, acquisitionAmount: cost,
      ...(improve ? { improvementCosts: improve } : {}), ...(fees ? { additionalCosts: fees } : {}),
      ...(prr ? { prfAmount: prr, claimOrElectionCodes: [letting ? 'LET' : 'PRR'] } : {}),
    } : {
      ...base, assetDescription: name, allowableCosts: cost, ...(net < 0 ? { losses: -net } : {}),
      ...(kind === 'crypto' ? { tokenName: token } : {}),
      ...(company ? { companyName: co, ...(crn ? { companyRegistrationNumber: crn } : {}) } : {}),
      ...(listOf(kind) === 'otherGains' ? { assetType: kind } : {}),
    };
    setErr(''); onSave(kind, entry);
  }

  const field = (k: string, label: string, o: { hint?: string; type?: string; inputMode?: 'decimal' | 'numeric'; max?: number } = {}) => (
    <div>
      <label htmlFor={`cg-${k}`} style={ui.lbl}>{label}</label>
      <input id={`cg-${k}`} type={o.type ?? 'text'} inputMode={o.inputMode} maxLength={o.max} style={ui.input} value={f[k]} onChange={e => set(k, e.target.value)}
        aria-describedby={o.hint ? `cg-${k}-h` : undefined} />
      {o.hint && <span id={`cg-${k}-h`} style={{ ...ui.hint, marginTop: '0.3rem' }}>{o.hint}</span>}
    </div>
  );
  const pounds = (k: string, label: string, hint?: string) => field(k, `${label} (£)`, { inputMode: 'decimal', hint });

  return (
    <form className={existing ? 'mt-3 pt-3' : ''} style={existing ? { borderTop: '1px solid #E8E2DA' } : undefined} onSubmit={submit} noValidate>
      {!fixedKind && (
        <div className="mb-3">
          <label htmlFor="cg-kind" style={ui.lbl}>{t('what')}</label>
          <select id="cg-kind" style={ui.input} value={kind} onChange={e => { setKind(e.target.value as Kind | ''); setErr(''); }}>
            <option value="">{t('choose')}</option>
            {KINDS.map(k => <option key={k} value={k}>{t(`kind.${k}`)}</option>)}
          </select>
        </div>
      )}
      {kind && (
        <>
          {home && <p className="text-sm mb-3 p-3 rounded-lg" style={ui.note}>{t('homeNote')}</p>}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-start">
            {field('name', t(home ? 'nameHome' : 'name'), { max: 90, hint: t(home ? 'nameHomeHint' : 'nameHint') })}
            {field('count', t('count'), { inputMode: 'numeric', max: 4, hint: t('countHint') })}
            {company && field('company', t('company'), { max: 160 })}
            {company && field('crn', t('crn'), { max: 8 })}
            {kind === 'crypto' && field('token', t('token'), { max: 90 })}
            {field('bought', t('bought'), { type: 'date' })}
            {field('sold', t(home ? 'soldHome' : 'sold'), { type: 'date' })}
            {home && field('completed', t('completed'), { type: 'date' })}
            {pounds('proceeds', t('proceeds'), t('proceedsHint'))}
            {home ? pounds('cost', t('costHome')) : pounds('cost', t('costs'), t(company || kind === 'crypto' ? 'costsPoolHint' : 'costsHint'))}
            {home && pounds('fees', t('fees'), t('feesHint'))}
            {home && pounds('improve', t('improve'), t('improveHint'))}
            {home && pounds('prr', t('prr'), t('prrHint'))}
          </div>
          {home && !!prr && (
            <label className="flex items-start gap-2 text-sm mt-3" style={{ color: '#1C1208' }}>
              <input type="checkbox" className="mt-1" checked={letting} onChange={e => setLetting(e.target.checked)} />{t('letting')}
            </label>
          )}
          {ready && <p className="text-sm font-semibold mt-3" aria-live="polite" style={{ color: '#1C1208' }}>{net < 0 ? t('lossOf', { amount: gbp(-net) }) : t('gainOf', { amount: gbp(net) })}</p>}
        </>
      )}
      {err && <p role="alert" className="text-sm mt-2" style={{ color: '#991B1B' }}>{err}</p>}
      <div className="flex gap-3 mt-3">
        {kind && <button type="submit" style={ui.primaryBtn} disabled={busy}>{busy ? t('saving') : t('save')}</button>}
        <button type="button" style={ui.secondaryBtn} onClick={onCancel}>{t('cancel')}</button>
      </div>
    </form>
  );
}
