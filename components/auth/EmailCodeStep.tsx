'use client';
import { useEffect, useRef, useState } from 'react';
import { useTranslations } from 'next-intl';
import Link from 'next/link';
import { CODE_LENGTH, cleanCode } from '@/lib/signup-code';
import { LOGIN_PATH, asAccountType, type AccountType } from '@/lib/account-type';

// Step two of signing up with an email address: type in the code we sent.
// There is no account until the code is accepted (lib/signup.ts).

export type Waiting = { email: string; wait: number; live: boolean };

const box = { color: '#A04E1C', backgroundColor: '#F5E4D8' };
const done = { color: '#2F4A31', backgroundColor: '#E7F0E8' };
const link = { color: '#A04E1C', background: 'none', border: 'none', padding: '0.25rem 0' };

export default function EmailCodeStep({ waiting, accountType, onConfirmed, onLeave }: {
  waiting: Waiting;
  accountType: AccountType;
  onConfirmed: () => void;
  /** Back to the form; `ended` when the sign-up cannot be finished any more. */
  onLeave: (ended: boolean) => void;
}) {
  const t = useTranslations('auth.code');
  const tr = useTranslations('auth.register');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [wait, setWait] = useState(waiting.wait);
  const [error, setError] = useState(waiting.live ? '' : 'code_expired');
  const [resent, setResent] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => { window.scrollTo(0, 0); input.current?.focus(); }, []);
  // By the clock: browsers slow timers down in a tab nobody is looking at.
  const until = useRef(0);
  useEffect(() => { until.current = Date.now() + waiting.wait * 1000; }, [waiting.wait]);
  const counting = wait > 0;
  useEffect(() => {
    if (!counting) return;
    const timer = setInterval(() => setWait(Math.max(0, Math.ceil((until.current - Date.now()) / 1000))), 1000);
    return () => clearInterval(timer);
  }, [counting]);

  async function call(method: string, path: string, body?: object): Promise<{ ok: boolean; data: Record<string, unknown> }> {
    try {
      const res = await fetch(path, {
        method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body ?? {}),
      });
      return { ok: res.ok, data: await res.json().catch(() => ({})) };
    } catch {
      return { ok: false, data: {} };
    }
  }

  async function confirm(typed: string) {
    if (busy) return;
    if (typed.length !== CODE_LENGTH) { setError('wrong_code'); return; }
    setBusy(true); setError(''); setResent(false);
    const { ok, data } = await call('POST', '/api/register/confirm', { code: typed });
    if (ok) {
      onConfirmed();
      // Stays busy until the new page is there.
      window.location.href = data.signedIn ? String(data.home) : `${LOGIN_PATH[asAccountType(data.accountType)]}?confirmed=1`;
      return;
    }
    setBusy(false);
    if (data.code === 'start_again') { onLeave(true); return; }
    setError(String(data.code ?? 'network'));
    setCode('');
    input.current?.focus();
  }

  async function sendAgain() {
    setBusy(true); setError(''); setResent(false); setCode('');
    const { ok, data } = await call('POST', '/api/register/code');
    setBusy(false);
    if (ok) {
      const seconds = Number(data.wait) || 0;
      until.current = Date.now() + seconds * 1000;
      setWait(seconds); setResent(true); input.current?.focus();
      return;
    }
    if (data.code === 'start_again') { onLeave(true); return; }
    setError(String(data.code ?? 'network'));
  }

  async function leave() {
    setBusy(true);
    await call('DELETE', '/api/register/code');
    onLeave(false);
  }

  const message = error === '' ? ''
    : error === 'email_exists' ? tr('emailExists')
    : t.has(`errors.${error}`) ? t(`errors.${error}`) : t('errors.other');

  return (
    <div className="p-8 rounded-2xl" style={{ backgroundColor: '#F0EBE1', border: '1px solid #DDD5C8' }}>
      <p className="text-sm mb-6" style={{ color: '#4A4035', lineHeight: 1.6 }}>
        {t.rich('sentTo', { email: waiting.email, b: c => <strong style={{ overflowWrap: 'anywhere' }}>{c}</strong> })}
      </p>
      <form onSubmit={e => { e.preventDefault(); void confirm(code); }} className="space-y-4">
        <div>
          <label htmlFor="code" className="block text-sm font-semibold mb-2" style={{ color: '#1C1208' }}>{t('label')}</label>
          <input
            id="code" ref={input} type="text" inputMode="numeric" autoComplete="one-time-code" dir="ltr" required
            value={code} readOnly={busy} aria-invalid={!!error} aria-describedby="code-status"
            onChange={e => {
              const typed = cleanCode(e.target.value).slice(0, CODE_LENGTH);
              setCode(typed);
              if (typed.length === CODE_LENGTH && typed !== code) void confirm(typed);
            }}
            style={{
              width: '100%', padding: '0.75rem 1rem', borderRadius: '0.75rem', border: '1.5px solid #DDD5C8',
              backgroundColor: '#FDFCF8', color: '#1C1208', fontSize: '1.5rem', fontWeight: 600, letterSpacing: '0.4em', textAlign: 'center',
            }}
          />
        </div>

        <div id="code-status" aria-live="polite">
          {message && (
            <p className="text-sm py-2 px-3 rounded-lg" style={box}>
              {message}
              {error === 'email_exists' && <>{' '}<Link href={LOGIN_PATH[accountType]} style={{ fontWeight: 600, textDecoration: 'underline' }}>{tr('logIn')}</Link></>}
            </p>
          )}
          {resent && !message && <p className="text-sm py-2 px-3 rounded-lg" style={done}>{t('resent')}</p>}
        </div>

        <button type="submit" disabled={busy}
          className="w-full py-3.5 rounded-xl font-medium text-sm"
          style={{ backgroundColor: busy ? '#DDD5C8' : '#A04E1C', color: busy ? '#4A4035' : '#FDFCF8', cursor: busy ? 'not-allowed' : 'pointer' }}>
          {busy ? t('checking') : t('confirm')}
        </button>
      </form>

      <div className="flex flex-wrap justify-between gap-x-6 gap-y-2 mt-4 text-sm font-semibold">
        <button type="button" onClick={sendAgain} disabled={busy || counting}
          style={{ ...link, ...(busy || counting ? { color: '#6B6256', cursor: 'not-allowed' } : { cursor: 'pointer' }) }}>
          {counting ? t('sendAgainIn', { seconds: wait }) : t('sendAgain')}
        </button>
        <button type="button" onClick={leave} disabled={busy} style={{ ...link, cursor: 'pointer' }}>{t('otherEmail')}</button>
      </div>
      <p className="text-sm mt-4" style={{ color: '#6B6256', lineHeight: 1.6 }}>{t('spam')}</p>
    </div>
  );
}
