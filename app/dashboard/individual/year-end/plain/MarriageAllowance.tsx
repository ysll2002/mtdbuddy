'use client';
import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { useCatalog, useCall, errorText, ui } from './api';

// Marriage Allowance: transfer part of your Personal Allowance to your spouse
// or civil partner. One HMRC call (Create Marriage Allowance), not per tax
// year and with nothing to read back, so this is a one-off form.

const EP = 'individuals-disclosures-post-create-marriage-allowance';
const NINO_RE = /^((?!(BG|GB|KN|NK|NT|TN|ZZ)|(D|F|I|Q|U|V)[A-Z]|[A-Z](D|F|I|O|Q|U|V))[A-Z]{2})[0-9]{6}[A-D]$/;

export default function MarriageAllowance({ taxYear, qs }: { taxYear: string; qs: string }) {
  const { cat } = useCatalog(qs);
  const t = useTranslations('yeMarriage');
  const call = useCall(qs, taxYear);
  const allowed = !!cat?.endpoints.find(e => e.id === EP)?.allowed;
  const [first, setFirst] = useState('');
  const [surname, setSurname] = useState('');
  const [nino, setNino] = useState('');
  const [dob, setDob] = useState('');
  const [sure, setSure] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  async function send(ev: React.FormEvent) {
    ev.preventDefault();
    const n = nino.replace(/\s/g, '').toUpperCase();
    if (!surname.trim() || !NINO_RE.test(n)) { setMsg({ ok: false, text: t('errFields') }); return; }
    if (!sure) { setMsg({ ok: false, text: t('errSure') }); return; }
    setBusy(true); setMsg(null);
    const r = await call(EP, {}, {
      spouseOrCivilPartnerNino: n,
      spouseOrCivilPartnerSurname: surname.trim(),
      ...(first.trim() ? { spouseOrCivilPartnerFirstName: first.trim() } : {}),
      ...(dob ? { spouseOrCivilPartnerDateOfBirth: dob } : {}),
    });
    setBusy(false);
    setMsg(r.ok ? { ok: true, text: t('done') } : { ok: false, text: errorText(r) });
  }

  const disabled = !allowed || busy || msg?.ok === true;
  return (
    <form onSubmit={send} noValidate>
      <p className="text-sm mb-2" style={{ color: '#4A4035' }}>{t('intro')}</p>
      <ul className="text-sm mb-3 list-disc pl-5" style={{ color: '#4A4035' }}>
        <li>{t('rule1')}</li>
        <li>{t('rule2')}</li>
        <li>{t('rule3')}</li>
      </ul>
      {cat && !allowed && <p className="text-sm mb-3 p-3 rounded-lg" style={ui.note}>{t('notOn')}</p>}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-3 items-start">
        <div>
          <label htmlFor="ma-first" style={ui.lbl}>{t('first')}</label>
          <input id="ma-first" style={ui.input} maxLength={35} value={first} disabled={disabled} onChange={e => setFirst(e.target.value)} />
        </div>
        <div>
          <label htmlFor="ma-surname" style={ui.lbl}>{t('surname')}</label>
          <input id="ma-surname" style={ui.input} maxLength={35} value={surname} disabled={disabled} onChange={e => setSurname(e.target.value)} />
        </div>
        <div>
          <label htmlFor="ma-nino" style={ui.lbl}>{t('nino')}</label>
          <input id="ma-nino" style={ui.input} placeholder="QQ123456C" value={nino} disabled={disabled} onChange={e => setNino(e.target.value)} />
        </div>
        <div>
          <label htmlFor="ma-dob" style={ui.lbl}>{t('dob')}</label>
          <input id="ma-dob" type="date" style={ui.input} value={dob} disabled={disabled} onChange={e => setDob(e.target.value)} />
        </div>
      </div>
      <label className="flex items-start gap-2 text-sm mt-3" style={{ color: '#1C1208' }}>
        <input type="checkbox" className="mt-1" checked={sure} disabled={disabled} onChange={e => setSure(e.target.checked)} />
        {t('sure')}
      </label>
      {msg && <p role="status" className="text-sm mt-3 p-3 rounded-lg" style={{ backgroundColor: msg.ok ? '#E2EDE2' : '#FEE2E2', color: msg.ok ? '#2F5232' : '#991B1B' }}>{msg.text}</p>}
      {allowed && msg?.ok !== true && (
        <button type="submit" className="mt-4" style={ui.primaryBtn} disabled={busy}>{busy ? t('sending') : t('send')}</button>
      )}
    </form>
  );
}
