'use client';
import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useLocale, useTranslations } from 'next-intl';
import type { AgentClientView, AuthStatus } from '@/lib/agent-types';
import { card, primaryBtn, secondaryBtn, h1Style, h2Style, StatusBadge, api } from '../../ui';
import { EXPENSE_BUCKETS } from '@/lib/records';
import { intlLocale } from '@/lib/intl';
import type { SelfEmployment } from '@/lib/self-employments';
import { isEarlySubmissionWindow, periodHasEnded, submissionOpensOn, ukToday } from '@/lib/period';

type ItsaOb = { periodKey: string; periodStartDate: string; periodEndDate: string; dueDate: string; receivedDate?: string; status: 'Open' | 'Fulfilled'; businessId?: string };
type VatOb = { periodKey: string; start: string; end: string; due: string; received?: string; status: 'O' | 'F' };
type Obligations = { itsa?: { obligations?: ItsaOb[]; businesses?: SelfEmployment[]; error?: string }; vat?: { obligations?: VatOb[]; error?: string } };
type Filing = {
  id: string; tax_year: string; filing_type: string; period_start: string | null; period_end: string | null;
  turnover: number | string | null; total_expenses: number | string | null; net_profit: number | string | null;
  expenses_detail: Record<string, number> | null;
  hmrc_response: { result?: { periodId?: string; submissionId?: string; formBundleNumber?: string } } | null;
  submitted_at: string;
  early_submission_on?: string | null;
  business_id?: string | null;
  business_name?: string | null;
};

// Dates follow the page language; set by ClientDetail on render.
let LOCALE = 'en-GB';
const fmt = (d: string) => new Date(d).toLocaleDateString(LOCALE, { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
const fmtTime = (d: string) => new Date(d).toLocaleString(LOCALE, { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
const gbp = (v: number | string | null | undefined) =>
  `£${(Math.round(Number(v ?? 0) * 100) / 100).toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

// The button on a Done item that opens and closes its submitted figures.
function SubmissionToggle() {
  const t = useTranslations('agentClient');
  return (
    // Same size as the Prepare update button (primaryBtn), in green.
    <span className="inline-flex items-center bg-[#2F5232] text-[#FDFCF8] group-hover:bg-[#24401F]"
      style={{ padding: primaryBtn.padding, borderRadius: primaryBtn.borderRadius, fontWeight: primaryBtn.fontWeight, fontSize: primaryBtn.fontSize }}>
      <span className="group-open:hidden">{t('viewSubmission')}</span>
      <span className="hidden group-open:inline">{t('hideSubmission')}</span>
    </span>
  );
}

function EarlyFilingFollowUp({ filing, clientId }: { filing: Filing; clientId: string }) {
  const t = useTranslations('quarter');
  if (!filing.early_submission_on || !filing.period_start || !filing.period_end) return null;
  if (!periodHasEnded(filing.period_end)) {
    return <p className="mt-1 text-xs" style={{ color: '#6B6256' }}>{t('earlyFollowUp')}</p>;
  }
  const params = new URLSearchParams({
    clientId, taxYear: filing.tax_year, start: filing.period_start, end: filing.period_end, resend: '1',
  });
  if (filing.business_name && filing.business_id) params.set('business', filing.business_id);
  return <Link href={`/dashboard/individual/quarter?${params}`} className="text-sm font-semibold" style={{ color: '#A04E1C' }}>{t('resendAction')}</Link>;
}

// The figures sent to HMRC for one filing, as they were submitted.
function SubmittedFigures({ f }: { f: Filing }) {
  const t = useTranslations('agentClient');
  const tl = useTranslations('recordLabels');
  const ref = f.hmrc_response?.result?.periodId ?? f.hmrc_response?.result?.submissionId ?? f.hmrc_response?.result?.formBundleNumber;
  const row = (label: string, value: string, strong = false) => (
    <tr key={label} style={{ borderTop: '1px solid #F0EBE1' }}>
      <th scope="row" style={{ textAlign: 'left', fontWeight: strong ? 700 : 400, padding: '0.35rem 0.5rem 0.35rem 0', color: '#1C1208' }}>{label}</th>
      <td style={{ textAlign: 'right', fontWeight: strong ? 700 : 400, padding: '0.35rem 0', fontVariantNumeric: 'tabular-nums', color: '#1C1208' }}>{value}</td>
    </tr>
  );
  return (
    <div className="mt-2 p-3 rounded-xl" style={{ backgroundColor: '#F7F3EC', border: '1px solid #EDE6DA' }}>
      <table className="w-full text-sm" style={{ borderCollapse: 'collapse', maxWidth: '32rem' }}>
        <caption className="sr-only">{t('figuresCaption')}</caption>
        <tbody>
          {row(t('turnover'), gbp(f.turnover), true)}
          {EXPENSE_BUCKETS.map(b => row(tl(`expense.${b.key}`), gbp(f.expenses_detail?.[b.key])))}
          {row(t('totalExpenses'), gbp(f.total_expenses), true)}
          {row(t('netProfit'), gbp(f.net_profit), true)}
        </tbody>
      </table>
      <p className="text-xs mt-2" style={{ color: '#4A4035' }}>
        {t('submittedBy', { when: fmtTime(f.submitted_at), year: f.tax_year })}{ref ? ' · ' + t('hmrcRef', { ref }) : ''}
      </p>
    </div>
  );
}
// UK tax year a date falls in, e.g. 2026-07-06 → 2026-27.
function taxYearOf(d: string) {
  const [y, m, day] = d.split('-').map(Number);
  const start = m > 4 || (m === 4 && day >= 6) ? y : y - 1;
  return `${start}-${String(start + 1).slice(2)}`;
}

export default function ClientDetail({ initial, sandbox = false }: { initial: AgentClientView; sandbox?: boolean }) {
  const t = useTranslations('agentClient');
  const tQuarter = useTranslations('quarter');
  LOCALE = intlLocale(useLocale());
  const [client, setClient] = useState(initial);
  const [obs, setObs] = useState<Obligations | null>(null);
  const [filings, setFilings] = useState<Filing[]>([]);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [status, setStatus] = useState('');

  const loadFilingData = useCallback(async () => {
    try { setObs(await api<Obligations>(`/api/agent/clients/${client.id}/obligations`)); } catch (e) { setError((e as Error).message); }
    try { setFilings((await api<{ filings: Filing[] }>(`/api/hmrc/history?clientId=${client.id}`)).filings); } catch { /* history is optional */ }
  }, [client.id]);
  useEffect(() => { loadFilingData(); }, [loadFilingData, client.itsa_status, client.vat_status]);

  async function act(action: string, service?: 'itsa' | 'vat', confirmText?: string) {
    if (confirmText && !window.confirm(confirmText)) return;
    setBusy(action + (service ?? '')); setError(''); setStatus('');
    try {
      const r = await api<{ client: AgentClientView }>(`/api/agent/clients/${client.id}`, { method: 'PATCH', body: JSON.stringify({ action, service }) });
      setClient(r.client);
      setStatus(t.has(`done.${action}`) ? t(`done.${action}`) : t('done.other'));
    } catch (e) { setError((e as Error).message); }
    finally { setBusy(''); }
  }

  const authRow = (service: 'itsa' | 'vat') => {
    const isItsa = service === 'itsa';
    const configured = isItsa ? !!client.nino : !!client.vrn;
    if (!configured) return null;
    const st = (isItsa ? client.itsa_status : client.vat_status) as AuthStatus;
    const link = isItsa ? client.itsa_client_action_url : client.vat_client_action_url;
    const expires = isItsa ? client.itsa_expires_on : client.vat_expires_on;
    const label = isItsa ? t('itsa') : 'VAT';
    return (
      <div className="py-3" style={{ borderTop: '1px solid #F0EBE1' }}>
        <div className="flex flex-wrap items-center gap-2 mb-1">
          <span className="font-semibold text-sm" style={{ color: '#1C1208', minWidth: '6rem' }}>{label}</span>
          <StatusBadge status={st} />
          <span className="text-xs" style={{ color: '#4A4035' }}>{isItsa ? `${client.nino} · ${client.itsa_agent_type === 'supporting' ? t('supportingAgent') : t('mainAgent')}` : `VRN ${client.vrn}`}</span>
        </div>
        {st === 'pending' && link && (
          <div className="text-sm mt-2" style={{ color: '#1C1208' }}>
            <p className="mb-1">{expires ? t('sendLinkBefore', { date: fmt(expires) }) : t('sendLink')}</p>
            <div className="flex flex-wrap gap-2 items-center">
              <code className="text-xs p-2 rounded" style={{ backgroundColor: '#F0EBE1', overflowWrap: 'anywhere', flex: '1 1 16rem' }}>{link}</code>
              <button type="button" style={secondaryBtn} onClick={() => navigator.clipboard?.writeText(link).then(() => setStatus(t('linkCopied')))}>{t('copyLink')}</button>
            </div>
          </div>
        )}
        <div className="flex flex-wrap gap-2 mt-2">
          {st === 'pending' && <button type="button" style={secondaryBtn} disabled={!!busy} onClick={() => act('cancel', service, t('confirmCancel', { service: label }))}>{t('cancelRequest')}</button>}
          {st === 'pending' && sandbox && (
            <span className="inline-flex flex-wrap items-center gap-2 px-2 py-1 rounded-full" style={{ border: '1px dashed #B8AE9F' }}>
              <span className="text-xs font-semibold" style={{ color: '#7A4A1E' }}>Sandbox test:</span>
              <button type="button" style={{ ...secondaryBtn, backgroundColor: '#E2EDE2', color: '#2F5232', opacity: busy && busy !== 'sandbox-accept' + service ? 0.5 : 1 }} disabled={!!busy} aria-busy={busy === 'sandbox-accept' + service} onClick={() => act('sandbox-accept', service)}>
                {busy === 'sandbox-accept' + service ? 'Accepting… checking with HMRC' : 'Simulate client accepting'}
              </button>
              <button type="button" style={{ ...secondaryBtn, backgroundColor: '#FEE2E2', color: '#991B1B', opacity: busy && busy !== 'sandbox-reject' + service ? 0.5 : 1 }} disabled={!!busy} aria-busy={busy === 'sandbox-reject' + service} onClick={() => act('sandbox-reject', service)}>
                {busy === 'sandbox-reject' + service ? 'Declining… checking with HMRC' : 'Simulate client declining'}
              </button>
            </span>
          )}
          {['none', 'rejected', 'expired', 'cancelled', 'deauthorised'].includes(st) && <button type="button" style={secondaryBtn} disabled={!!busy} onClick={() => act('invite', service)}>{t('newRequest')}</button>}
          {st === 'authorised' && <button type="button" style={secondaryBtn} disabled={!!busy} onClick={() => act('deauthorise', service, t('confirmStop', { name: client.display_name, service: label }))}>{t('stopActing')}</button>}
        </div>
      </div>
    );
  };

  // A quarter is done once HMRC says it is fulfilled, or once it has been
  // submitted from MTD Buddy (HMRC's sandbox does not always update the
  // obligation afterwards, and this stops it being filed twice).
  // With several self-employment businesses each has its own periods, often
  // with the same dates, so the business has to match too.
  const itsaAll = obs?.itsa?.obligations ?? [];
  const businesses = obs?.itsa?.businesses ?? [];
  const several = businesses.length > 1 || new Set(itsaAll.map(o => o.businessId).filter(Boolean)).size > 1;
  const businessName = (id?: string) => (several && id ? businesses.find(b => b.businessId === id)?.name ?? id : null);
  const isFilingOf = (f: Filing, o: ItsaOb) => f.filing_type === 'quarterly' && f.period_start === o.periodStartDate && f.period_end === o.periodEndDate
    && (!several || !f.business_id || !o.businessId || f.business_id === o.businessId);
  const filedQuarter = (o: ItsaOb) => filings.find(f => isFilingOf(f, o));
  const itsaTodo = itsaAll.filter(o => o.status === 'Open' && !filedQuarter(o))
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  const itsaDone = itsaAll.filter(o => o.status === 'Fulfilled' || filedQuarter(o))
    .sort((a, b) => b.periodStartDate.localeCompare(a.periodStartDate));
  const vatAll = obs?.vat?.obligations ?? [];
  const vatTodo = vatAll.filter(o => o.status === 'O').sort((a, b) => a.due.localeCompare(b.due));
  const vatDone = vatAll.filter(o => o.status === 'F').sort((a, b) => b.start.localeCompare(a.start));
  // Filings made from MTD Buddy that HMRC did not return as an obligation.
  const otherFilings = filings.filter(f => !itsaAll.some(o => isFilingOf(f, o)));
  const anyAuthorised = client.itsa_status === 'authorised' || client.vat_status === 'authorised';
  const todoCount = itsaTodo.length + vatTodo.length;
  const doneCount = itsaDone.length + vatDone.length + otherFilings.length;
  const today = ukToday();

  return (
    <div>
      <div className="p-4 sm:p-8 max-w-4xl">
        <Link href="/dashboard/agent" className="text-sm mb-4 inline-block" style={{ color: '#4A4035' }}>{t('allClients')}</Link>
        <h1 style={h1Style}>{client.display_name}</h1>
        <p className="text-sm mb-4" style={{ color: '#4A4035' }}>{client.client_type === 'business' ? t('company') : t('individual')}{client.last_checked_at ? ' · ' + t('checkedOn', { date: fmt(client.last_checked_at) }) : ''}</p>


        <section style={card} className="mb-6" aria-labelledby="auth-h">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 id="auth-h" style={{ ...h2Style, marginBottom: 0 }}>{t('authTitle')}</h2>
            <button type="button" style={secondaryBtn} disabled={!!busy} onClick={() => act('refresh')}>{busy === 'refresh' ? t('checking') : t('checkHmrc')}</button>
          </div>
          {authRow('itsa')}
          {authRow('vat')}
          <div aria-live="polite">
            {status && <p className="mt-3 text-sm" style={{ color: '#2F5232', fontWeight: 600 }}>{status}</p>}
            {error && <p role="alert" className="mt-3 text-sm" style={{ color: '#991B1B', fontWeight: 600 }}>{error}</p>}
          </div>
        </section>

        {client.itsa_status === 'authorised' && (
          <section style={card} className="mb-6" aria-labelledby="ye-h">
            <h2 id="ye-h" style={h2Style}>{t('yeTitle')}</h2>
            <p className="text-sm mb-3" style={{ color: '#4A4035', lineHeight: 1.6 }}>
              {t('yeBody', { name: client.display_name })}
            </p>
            <Link style={primaryBtn} href={`/dashboard/individual/year-end?clientId=${client.id}`}>{t('openYe')}</Link>
          </section>
        )}

        <section style={card} className="mb-6" aria-labelledby="due-h">
          <h2 id="due-h" style={h2Style}>{t('todo')}{obs && anyAuthorised ? ` (${todoCount})` : ''}</h2>
          {!anyAuthorised ? (
            <p className="text-sm" style={{ color: '#4A4035' }}>{t('todoWaiting')}</p>
          ) : !obs ? (
            <p className="text-sm" style={{ color: '#6B6256' }}>{t('loading')}</p>
          ) : (
            <>
              {obs.itsa?.error && <p className="text-sm mb-2" style={{ color: '#991B1B' }}>{t('itsa')} — HMRC: {obs.itsa.error}</p>}
              {obs.vat?.error && <p className="text-sm mb-2" style={{ color: '#991B1B' }}>VAT — HMRC: {obs.vat.error}</p>}
              {todoCount === 0 && !obs.itsa?.error && !obs.vat?.error && <p className="text-sm" style={{ color: '#4A4035' }}>{t('nothingDue')}</p>}
              {itsaTodo.length > 0 && (
                <div className="mb-4">
                  <h3 className="text-sm font-semibold mb-2" style={{ color: '#1C1208' }}>{t('itsaUpdates')}</h3>
                  <ul className="space-y-2" style={{ listStyle: 'none', padding: 0 }}>
                    {itsaTodo.map(o => {
                      const inEarlyWindow = o.periodStartDate <= today && isEarlySubmissionWindow(o.periodEndDate, today);
                      return (
                        <li key={(o.businessId ?? '') + o.periodKey + o.periodStartDate + o.periodEndDate} className="flex flex-wrap items-center justify-between gap-2 text-sm">
                          <span style={{ color: '#1C1208' }}>{businessName(o.businessId) && <strong>{businessName(o.businessId)} · </strong>}{fmt(o.periodStartDate)} – {fmt(o.periodEndDate)} · {t('due', { date: fmt(o.dueDate) })}</span>
                          {inEarlyWindow || periodHasEnded(o.periodEndDate, today)
                            ? <Link style={primaryBtn} href={`/dashboard/individual/quarter?clientId=${client.id}&taxYear=${taxYearOf(o.periodEndDate)}&start=${o.periodStartDate}&end=${o.periodEndDate}${businessName(o.businessId) ? `&business=${encodeURIComponent(o.businessId!)}` : ''}`}>
                                {inEarlyWindow ? tQuarter('earlyAction') : t('prepareUpdate')}
                              </Link>
                            : <span className="text-xs" style={{ color: '#6B6256' }}>{t('opensOn', { date: fmt(submissionOpensOn(o.periodEndDate)) })}</span>}
                        </li>
                      );
                    })}
                  </ul>
                </div>
              )}
              {vatTodo.length > 0 && (
                <div>
                  <h3 className="text-sm font-semibold mb-2" style={{ color: '#1C1208' }}>{t('vatReturns')}</h3>
                  <ul className="space-y-2" style={{ listStyle: 'none', padding: 0 }}>
                    {vatTodo.map(o => (
                      <li key={o.periodKey} className="flex flex-wrap items-center justify-between gap-2 text-sm">
                        <span style={{ color: '#1C1208' }}>{fmt(o.start)} – {fmt(o.end)} · {t('due', { date: fmt(o.due) })}</span>
                        <Link style={primaryBtn} href={`/dashboard/individual/vat?clientId=${client.id}`}>{t('prepareVat')}</Link>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </>
          )}
        </section>

        {anyAuthorised && obs && doneCount > 0 && (
          <section style={card} className="mb-6" aria-labelledby="done-h">
            <h2 id="done-h" style={h2Style}>{t('doneTitle', { count: doneCount })}</h2>
            <ul className="space-y-2 text-sm" style={{ listStyle: 'none', padding: 0, color: '#1C1208' }}>
              {itsaDone.map(o => {
                const f = filedQuarter(o);
                const when = f?.submitted_at ?? o.receivedDate;
                const head = (
                  <>
                    <span aria-hidden="true" style={{ color: '#2F5232', fontWeight: 700 }}>✓</span>
                    <span>{t('itsaUpdate')} · {businessName(o.businessId) && <strong>{businessName(o.businessId)} · </strong>}{fmt(o.periodStartDate)} – {fmt(o.periodEndDate)}</span>
                    <span style={{ color: '#4A4035' }}>· {f ? (when ? t('submittedFromOn', { date: fmt(when) }) : t('submittedFrom')) : (when ? t('submittedOn', { date: fmt(when) }) : t('submitted'))}</span>
                  </>
                );
                return (
                  <li key={'i' + (o.businessId ?? '') + o.periodKey + o.periodStartDate + o.periodEndDate}>
                    {f ? (
                      <details className="group">
                        <summary className="flex flex-wrap items-center gap-2 cursor-pointer">{head}<SubmissionToggle /></summary>
                        <SubmittedFigures f={f} />
                      </details>
                    ) : (
                      <div className="flex flex-wrap items-center gap-2">{head}<span className="text-xs" style={{ color: '#6B6256' }}>{t('outside')}</span></div>
                    )}
                    {f && <EarlyFilingFollowUp filing={f} clientId={client.id} />}
                  </li>
                );
              })}
              {vatDone.map(o => (
                <li key={'v' + o.periodKey} className="flex flex-wrap items-center gap-2">
                  <span aria-hidden="true" style={{ color: '#2F5232', fontWeight: 700 }}>✓</span>
                  <span>{t('vatReturn')} · {fmt(o.start)} – {fmt(o.end)}</span>
                  <span style={{ color: '#4A4035' }}>· {o.received ? t('submittedOn', { date: fmt(o.received) }) : t('submitted')}</span>
                </li>
              ))}
              {otherFilings.map(f => (
                <li key={'f' + f.id}>
                  <details className="group">
                    <summary className="flex flex-wrap items-center gap-2 cursor-pointer">
                      <span aria-hidden="true" style={{ color: '#2F5232', fontWeight: 700 }}>✓</span>
                      <span>{f.filing_type === 'quarterly' ? t('itsaUpdate') : f.filing_type === 'final_declaration' ? t('taxReturn') : t('adjustment')} · {f.period_start && f.period_end ? `${fmt(f.period_start)} – ${fmt(f.period_end)}` : f.tax_year}</span>
                      <span style={{ color: '#4A4035' }}>· {t('submittedFromOn', { date: fmt(f.submitted_at) })}</span>
                      <SubmissionToggle />
                    </summary>
                    <SubmittedFigures f={f} />
                  </details>
                  <EarlyFilingFollowUp filing={f} clientId={client.id} />
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>

    </div>
  );
}
