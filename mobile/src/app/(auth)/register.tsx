import { useState } from 'react';
import * as WebBrowser from 'expo-web-browser';
import { Text } from 'react-native';
import { router } from 'expo-router';
import { Banner, Button, Field, H1, P, Screen } from '@/components/ui';
import { useAuth } from '@/lib/auth';
import { WEB_BASE } from '@/lib/config';
import { colors, space } from '@/lib/theme';
import { useT } from '@/i18n';

export default function Register() {
  const t = useT('app');
  const { register } = useAuth();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit() {
    setError('');
    if (password.length < 8) { setError(t('passwordTooShort')); return; }
    setBusy(true);
    try { if (!(await register(name.trim(), email.trim(), password))) router.push('/(auth)/confirm'); }
    catch (e) { setError(e instanceof Error ? e.message : t('registerFailed')); }
    finally { setBusy(false); }
  }

  return (
    <Screen>
      <H1>{t('registerTitle')}</H1>
      <P muted style={{ marginBottom: space(6) }}>{t('registerSubtitle')}</P>
      {error ? <Banner tone="error">{error}</Banner> : null}
      <Field label={t('name')} value={name} onChangeText={setName} autoComplete="name" textContentType="name" />
      <Field label={t('email')} value={email} onChangeText={setEmail} autoCapitalize="none" autoComplete="email" keyboardType="email-address" textContentType="emailAddress" />
      <Field label={t('password8')} value={password} onChangeText={setPassword} secureTextEntry autoComplete="new-password" textContentType="newPassword" />
      <Button title={t('createAccount')} onPress={submit} loading={busy} disabled={!email || !password} />
      <P muted style={{ fontSize: 13, marginTop: space(4) }}>
        {t('agreePrefix')}{' '}
        <Text style={{ color: colors.accent }} onPress={() => WebBrowser.openBrowserAsync(`${WEB_BASE}/terms`)}>{t('terms')}</Text> {t('and')}{' '}
        <Text style={{ color: colors.accent }} onPress={() => WebBrowser.openBrowserAsync(`${WEB_BASE}/privacy`)}>{t('privacy')}</Text>.
        {' '}{t('firmsOnWeb')}
      </P>
    </Screen>
  );
}
