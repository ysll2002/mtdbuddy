import { useEffect, useRef, useState } from 'react';
import { Text } from 'react-native';
import { Redirect, router } from 'expo-router';
import { Banner, Button, Field, H1, LinkText, P, Screen } from '@/components/ui';
import { useAuth } from '@/lib/auth';
import { space } from '@/lib/theme';
import { useT } from '@/i18n';
import { CODE_LENGTH, cleanCode } from '@shared/signup-code';

// Type in the code we emailed. There is no account until it is accepted.
export default function Confirm() {
  const t = useT('auth.code');
  const { pending, confirm, sendCodeAgain } = useAuth();
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [resent, setResent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [wait, setWait] = useState(pending?.wait ?? 0);
  // By the clock: the app is in the background while someone reads the email.
  const until = useRef(Date.now() + wait * 1000);
  const counting = wait > 0;
  useEffect(() => {
    if (!counting) return;
    const timer = setInterval(() => setWait(Math.max(0, Math.ceil((until.current - Date.now()) / 1000))), 1000);
    return () => clearInterval(timer);
  }, [counting]);

  if (!pending) return <Redirect href="/(auth)/welcome" />;

  async function run(what: () => Promise<void>) {
    setBusy(true); setError(''); setResent(false);
    try { await what(); }
    catch (e) { setError(e instanceof Error ? e.message : t('errors.other')); setCode(''); }
    finally { setBusy(false); }
  }
  // The layout opens the app once signed in.
  const submit = (typed: string) => run(() => confirm(typed));
  const sendAgain = () => run(async () => {
    const seconds = await sendCodeAgain();
    until.current = Date.now() + seconds * 1000;
    setWait(seconds); setCode(''); setResent(true);
  });

  const [before, address, after] = t('sentTo', { email: pending.email }).split(/<\/?b>/);
  return (
    <Screen>
      <H1>{t('title')}</H1>
      <P muted style={{ marginBottom: space(6) }}>{before}<Text style={{ fontWeight: '700' }}>{address}</Text>{after}</P>
      {error ? <Banner tone="error">{error}</Banner> : null}
      {resent ? <Banner tone="success">{t('resent')}</Banner> : null}
      <Field
        testID="code" label={t('label')} value={code} autoFocus
        keyboardType="number-pad" autoComplete="one-time-code" textContentType="oneTimeCode"
        onChangeText={raw => {
          if (busy) return; // stays editable, or the keyboard would close
          const typed = cleanCode(raw).slice(0, CODE_LENGTH);
          setCode(typed);
          if (typed.length === CODE_LENGTH && typed !== code) void submit(typed);
        }}
      />
      <Button testID="confirm" title={t('confirm')} onPress={() => submit(code)} loading={busy} disabled={code.length !== CODE_LENGTH} />
      {counting
        ? <P muted style={{ marginTop: space(5) }}>{t('sendAgainIn', { seconds: wait })}</P>
        : <LinkText title={t('sendAgain')} onPress={() => { if (!busy) void sendAgain(); }} />}
      <LinkText title={t('otherEmail')} onPress={() => router.back()} />
      <P muted style={{ fontSize: 13, marginTop: space(2) }}>{t('spam')}</P>
    </Screen>
  );
}
