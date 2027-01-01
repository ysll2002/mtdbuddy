import { useState } from 'react';
import * as WebBrowser from 'expo-web-browser';
import { router } from 'expo-router';
import { Banner, Button, Field, H1, LinkText, P, Screen } from '@/components/ui';
import { useAuth } from '@/lib/auth';
import { WEB_BASE } from '@/lib/config';
import { space } from '@/lib/theme';
import { useT } from '@/i18n';

export default function SignIn() {
  const t = useT('app');
  const { signIn } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit() {
    setError(''); setBusy(true);
    try { if (!(await signIn(email.trim(), password))) router.push('/(auth)/confirm'); }
    catch (e) { setError(e instanceof Error ? e.message : t('signInFailed')); }
    finally { setBusy(false); }
  }

  return (
    <Screen>
      <H1>{t('signInTitle')}</H1>
      <P muted style={{ marginBottom: space(6) }}>{t('signInSubtitle')}</P>
      {error ? <Banner tone="error">{error}</Banner> : null}
      <Field testID="email" label={t('email')} value={email} onChangeText={setEmail} autoCapitalize="none" autoComplete="email" keyboardType="email-address" textContentType="username" />
      <Field testID="password" label={t('password')} value={password} onChangeText={setPassword} secureTextEntry autoComplete="password" textContentType="password" onSubmitEditing={submit} />
      <Button testID="sign-in" title={t('signIn')} onPress={submit} loading={busy} disabled={!email || !password} />
      <LinkText title={t('forgot')} onPress={() => WebBrowser.openBrowserAsync(`${WEB_BASE}/forgot-password`)} />
    </Screen>
  );
}
