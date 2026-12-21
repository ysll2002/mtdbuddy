'use client';
import { useCallback, useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';
import { useCatalog, useCall, errorText, isNotFound, money, gbp, ui, yearEnded, type CallOut } from './api';

// Construction Industry Scheme (CIS) deductions, for a subcontractor. Each
// month a contractor pays you, they take tax off and should report it to HMRC.
// HMRC shows what contractors reported; here you can add deductions a
// contractor did not report (or reported wrongly), month by month, so the
// tax already taken off counts towards your bill.
//
// CIS Deductions 3.0: retrieve current position (source all), create (POST,
// one contractor per submission, only once the tax year has ended), amend
// (PUT the months of your own submission) and delete. Contractor-reported
// months are shown but can't be changed.

const EP = {
  get:    'cis-deductions-get-retrieve-cis-deductions-for-subcontractor',
  create: 'cis-deductions-post-create-cis-deductions-for-subcontractor',
  amend:  'cis-deductions-put-amend-cis-deductions-for-subcontractor',
  del:    'cis-deductions-delete-delete-cis-deductions-for-subcontractor',
};

type Month = { from: string; to: string; deduction: number; materials?: number; gross?: number; source: string; submissionId?: string };
type Contractor = { name: string; ref: string; months: Month[] };

// HMRC's patterns (CIS Deductions 3.0 create request).
const NAME_RE = /^.{1,105}$/;
const REF_RE = /^[0-9]{3}\/[^ ].{0,9}$/;

/** The 12 tax months of a tax year: 6th of one month to 5th of the next. */
function taxMonths(taxYear: string): { from: string; to: string }[] {
  const y = Number(taxYear.slice(0, 4));
  return Array.from({ length: 12 }, (_, i) => {
    const m = 4 + i; // April = 4
    const fy = y + Math.floor((m - 1) / 12), fm = ((m - 1) % 12) + 1;
    const ty = y + Math.floor(m / 12), tm = (m % 12) + 1;
    const p = (n: number) => String(n).padStart(2, '0');
    return { from: `${fy}-${p(fm)}-06`, to: `${ty}-${p(tm)}-05` };
  });
}

export default function Cis({ taxYear, qs }: { taxYear: string; qs: string }) {
  const { cat } = useCatalog(qs);
  const t = useTranslations('yeCis');
  const call = useCall(qs, taxYear);
  const [list, setList] = useState<Contractor[] | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [editing, setEditing] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [busy, setBusy] = useState(false);
  const allowed = !!cat?.endpoints.find(e => e.id === EP.create)?.allowed;
  // HMRC only takes your own additions once the tax year has ended.
  const ended = yearEnded(taxYear);

  const load = useCallback(async () => {
    const r = await call(EP.get, { source: 'all' });
    if (!r.ok) { setList([]); if (!isNotFound(r)) setMsg({ ok: false, text: errorText(r) }); return; }
    type Raw = { contractorName?: string; employerRef?: string; periodData?: { deductionFromDate: string; deductionToDate: string; deductionAmount?: number; costOfMaterials?: number; grossAmountPaid?: number; source?: string; submissionId?: string }[] };
    const raw = ((r.body as { cisDeductions?: Raw[] } | null)?.cisDeductions ?? []);
    setList(raw.map(c => ({
      name: c.contractorName ?? '', ref: c.employerRef ?? '',
      months: (c.periodData ?? []).map(p => ({
        from: p.deductionFromDate, to: p.deductionToDate, deduction: p.deductionAmount ?? 0,
        materials: p.costOfMaterials, gross: p.grossAmountPaid, source: p.source ?? '', submissionId: p.submissionId,
      })).sort((a, b) => a.from.localeCompare(b.from)),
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

  const toPeriod = (rows: Row[]) => rows.map(r => ({
    deductionFromDate: r.from, deductionToDate: r.to, deductionAmount: r.deduction,
    ...(r.materials !== null ? { costOfMaterials: r.materials } : {}),
    ...(r.gross !== null ? { grossAmountPaid: r.gross } : {}),
  }));
  const months = taxMonths(taxYear);

  return (
    <div>
      <p className="text-sm mb-3" style={{ color: '#4A4035' }}>{t('intro')}</p>
      {cat && !allowed && <p className="text-sm mb-3 p-3 rounded-lg" style={ui.note}>{t('notOn')}</p>}
      {msg && <p role="status" className="text-sm mb-3 p-3 rounded-lg" style={{ backgroundColor: msg.ok ? '#E2EDE2' : '#FEE2E2', color: msg.ok ? '#2F5232' : '#991B1B' }}>{msg.text}</p>}
      {list === null && <p className="text-sm" style={{ color: '#6B6256' }}>{t('loading')}</p>}
      {list !== null && list.length === 0 && msg?.ok !== false && <p className="text-sm mb-3" style={{ color: '#4A4035' }}>{t('none', { year: taxYear })}</p>}

      <div className="flex flex-col gap-3">
        {list?.map(c => {
          const key = `${c.ref}|${c.name}`;
          const mine = c.months.filter(m => m.source === 'customer');
          const submissionId = mine.find(m => m.submissionId)?.submissionId;
          const total = c.months.reduce((s, m) => s + m.deduction, 0);
          return (
            <div key={key} style={ui.card}>
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="font-semibold text-sm" style={{ color: '#1C1208' }}>{c.name}</p>
                  <p className="text-xs" style={{ color: '#6B6256' }}>{t('ref')} {c.ref}</p>
                </div>
                <p className="text-sm" style={{ color: '#1C1208' }}>{t('taken')} <strong>{gbp(total)}</strong></p>
              </div>
              <table className="w-full text-xs mt-3" style={{ color: '#4A4035' }}>
                <thead><tr className="text-left">
                  <th className="font-semibold pb-1">{t('month')}</th><th className="font-semibold pb-1">{t('gross')}</th>
                  <th className="font-semibold pb-1">{t('materials')}</th><th className="font-semibold pb-1">{t('deduction')}</th><th className="font-semibold pb-1">{t('who')}</th>
                </tr></thead>
                <tbody>
                  {c.months.map(m => (
                    <tr key={`${m.from}-${m.source}`}>
                      <td>{m.from} – {m.to}</td><td>{m.gross !== undefined ? gbp(m.gross) : '—'}</td>
                      <td>{m.materials !== undefined ? gbp(m.materials) : '—'}</td><td>{gbp(m.deduction)}</td>
                      <td>{m.source === 'customer' ? t('byYou') : t('byContractor')}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {allowed && submissionId && editing !== key && (
                <div className="flex flex-wrap gap-3 mt-3">
                  <button type="button" style={ui.secondaryBtn} disabled={busy} onClick={() => { setEditing(key); setMsg(null); }}>{t('change')}</button>
                  <button type="button" style={ui.linkBtn} disabled={busy}
                    onClick={() => act(() => call(EP.del, { submissionId }), t('removed', { name: c.name }))}>{t('remove')}</button>
                </div>
              )}
              {editing === key && submissionId && (
                <MonthsForm months={months} initial={mine} busy={busy} submitLabel={t('save')} onCancel={() => setEditing(null)}
                  onSave={async rows => {
                    if (await act(() => call(EP.amend, { submissionId }, { periodData: toPeriod(rows) }), t('saved', { name: c.name }))) setEditing(null);
                  }} />
              )}
            </div>
          );
        })}
      </div>

      {allowed && list !== null && !ended && <p className="text-sm mt-3 p-3 rounded-lg" style={ui.note}>{t('afterYearEnd', { date: `6 April ${Number(taxYear.slice(0, 4)) + 1}` })}</p>}
      {allowed && ended && list !== null && (adding ? (
        <AddForm months={months} busy={busy} onCancel={() => setAdding(false)}
          onSave={async (name, ref, rows) => {
            const y = Number(taxYear.slice(0, 4));
            const ok = await act(() => call(EP.create, {}, {
              fromDate: `${y}-04-06`, toDate: `${y + 1}-04-05`, contractorName: name, employerRef: ref, periodData: toPeriod(rows),
            }), t('added', { name }));
            if (ok) setAdding(false);
          }} />
      ) : (
        <button type="button" className="mt-4" style={ui.primaryBtn} disabled={busy} onClick={() => { setAdding(true); setMsg(null); }}>
          {t('addBtn')}
        </button>
      ))}
    </div>
  );
}

type Row = { from: string; to: string; deduction: number; materials: number | null; gross: number | null };
type Draft = { from: string; deduction: string; materials: string; gross: string };

function MonthsForm({ months: taxYearMonths, initial, busy, submitLabel, onSave, onCancel, children }: {
  months: { from: string; to: string }[]; initial: Month[]; busy: boolean; submitLabel: string;
  onSave: (rows: Row[]) => void; onCancel: () => void; children?: React.ReactNode;
}) {
  const t = useTranslations('yeCis');
  // Months HMRC already holds stay selectable even if they fall outside this
  // tax year's list, so changing one amount never moves it to another month.
  const months = [...taxYearMonths, ...initial.filter(i => !taxYearMonths.some(m => m.from === i.from)).map(i => ({ from: i.from, to: i.to }))];
  const blank = (): Draft => ({ from: months.find(m => !initial.some(i => i.from === m.from))?.from ?? months[0].from, deduction: '', materials: '', gross: '' });
  const [rows, setRows] = useState<Draft[]>(initial.length
    ? initial.map(m => ({ from: m.from, deduction: String(m.deduction), materials: m.materials !== undefined ? String(m.materials) : '', gross: m.gross !== undefined ? String(m.gross) : '' }))
    : [blank()]);
  const [err, setErr] = useState('');
  const set = (i: number, k: keyof Draft, v: string) => setRows(rs => rs.map((r, j) => j === i ? { ...r, [k]: v } : r));

  return (
    <form className="mt-3 pt-3" style={{ borderTop: '1px solid #E8E2DA' }} onSubmit={ev => {
      ev.preventDefault();
      const seen = new Set<string>();
      const out: Row[] = [];
      for (const r of rows) {
        const d = money(r.deduction), mat = r.materials.trim() ? money(r.materials) : null, g = r.gross.trim() ? money(r.gross) : null;
        if (d === null || d < 0 || (r.materials.trim() && (mat === null || mat < 0)) || (r.gross.trim() && (g === null || g < 0))) { setErr(t('errAmount')); return; }
        if (seen.has(r.from)) { setErr(t('errMonthTwice')); return; }
        seen.add(r.from);
        out.push({ from: r.from, to: months.find(m => m.from === r.from)!.to, deduction: d, materials: mat, gross: g });
      }
      if (!out.length) { setErr(t('errAmount')); return; }
      setErr(''); onSave(out.sort((a, b) => a.from.localeCompare(b.from)));
    }}>
      {children}
      {rows.map((r, i) => (
        <div key={i} className="grid grid-cols-2 sm:grid-cols-5 gap-2 items-end mb-2">
          <div className="col-span-2 sm:col-span-2">
            <label htmlFor={`cis-m-${i}`} style={ui.lbl}>{t('month')}</label>
            <select id={`cis-m-${i}`} style={ui.input} value={r.from} onChange={e => set(i, 'from', e.target.value)}>
              {months.map(m => <option key={m.from} value={m.from}>{m.from} – {m.to}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor={`cis-g-${i}`} style={ui.lbl}>{t('gross')} (£)</label>
            <input id={`cis-g-${i}`} inputMode="decimal" style={ui.input} value={r.gross} onChange={e => set(i, 'gross', e.target.value)} />
          </div>
          <div>
            <label htmlFor={`cis-mat-${i}`} style={ui.lbl}>{t('materials')} (£)</label>
            <input id={`cis-mat-${i}`} inputMode="decimal" style={ui.input} value={r.materials} onChange={e => set(i, 'materials', e.target.value)} />
          </div>
          <div>
            <label htmlFor={`cis-d-${i}`} style={ui.lbl}>{t('deduction')} (£)</label>
            <input id={`cis-d-${i}`} inputMode="decimal" style={ui.input} value={r.deduction} onChange={e => set(i, 'deduction', e.target.value)} />
          </div>
          {rows.length > 1 && (
            <button type="button" className="col-span-2 sm:col-span-5 text-left" style={ui.linkBtn} onClick={() => setRows(rs => rs.filter((_, j) => j !== i))}>{t('removeMonth')}</button>
          )}
        </div>
      ))}
      {rows.length < 12 && <button type="button" style={ui.linkBtn} onClick={() => setRows(rs => [...rs, blank()])}>{t('addMonth')}</button>}
      <p className="text-xs mt-2" style={{ color: '#6B6256' }}>{t('statementHint')}</p>
      {err && <p className="text-sm mt-2" style={{ color: '#991B1B' }}>{err}</p>}
      <div className="flex gap-3 mt-3">
        <button type="submit" style={ui.primaryBtn} disabled={busy}>{busy ? t('saving') : submitLabel}</button>
        <button type="button" style={ui.secondaryBtn} onClick={onCancel}>{t('cancel')}</button>
      </div>
    </form>
  );
}

function AddForm({ months, busy, onSave, onCancel }: {
  months: { from: string; to: string }[]; busy: boolean;
  onSave: (name: string, ref: string, rows: Row[]) => void; onCancel: () => void;
}) {
  const t = useTranslations('yeCis');
  const [name, setName] = useState('');
  const [ref, setRef] = useState('');
  const [err, setErr] = useState('');
  return (
    <div className="mt-4" style={ui.card}>
      <p className="font-semibold text-sm mb-3" style={{ color: '#1C1208' }}>{t('addTitle')}</p>
      <MonthsForm months={months} initial={[]} busy={busy} submitLabel={t('addContractor')} onCancel={onCancel}
        onSave={rows => {
          const n = name.trim(), r = ref.trim().toUpperCase();
          if (!NAME_RE.test(n)) { setErr(t('errName')); return; }
          if (!REF_RE.test(r)) { setErr(t('errRef')); return; }
          setErr(''); onSave(n, r, rows);
        }}>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-start mb-3">
          <div>
            <label htmlFor="cis-name" style={ui.lbl}>{t('contractorName')}</label>
            <input id="cis-name" style={ui.input} maxLength={105} value={name} onChange={e => setName(e.target.value)} />
          </div>
          <div>
            <label htmlFor="cis-ref" style={ui.lbl}>{t('employerRef')}</label>
            <input id="cis-ref" style={ui.input} maxLength={13} placeholder="123/AB45678" value={ref} onChange={e => setRef(e.target.value)} />
            <span style={{ ...ui.hint, marginTop: '0.3rem' }}>{t('employerRefHint')}</span>
          </div>
        </div>
        {err && <p className="text-sm mb-2" style={{ color: '#991B1B' }}>{err}</p>}
      </MonthsForm>
    </div>
  );
}
