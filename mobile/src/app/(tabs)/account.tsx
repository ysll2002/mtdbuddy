import { useCallback, useState } from 'react';
import { Alert, Linking, Pressable, Text, TextInput, View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { api, type Me } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { APP_VERSION, WEB_BASE } from '@/lib/config';
import { Banner, Button, Card, Field, H2, LinkText, P, Screen } from '@/components/ui';
import { colors, radius, space } from '@/lib/theme';
import { LOCALE_NAMES, LOCALES, useI18n, useT } from '@/i18n';

const NINO_RE = /^[A-CEGHJ-PR-TW-Z]{2}\d{6}[A-D]$/;

export default function Account() {
  const { signOut } = useAuth();
  const ta = useT('app');
  const tn = useT('nino');
  const { locale, setLocale } = useI18n();
  const [me, setMe] = useState<Me | null>(null);
  const [nino, setNino] = useState('');
  const [msg, setMsg] = useState<{ tone: 'success' | 'error'; text: string } | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleteText, setDeleteText] = useState('');
  const [deleting, setDeleting] = useState(false);
  const [rtlNote, setRtlNote] = useState(false);

  useFocusEffect(useCallback(() => {
    api<Me>('/me').then(setMe).catch(() => {});
    api<{ nino: string | null }>('/tax-ids').then(r => setNino(r.nino ?? '')).catch(() => {});
  }, []));

  async function saveNino() {
    const v = nino.replace(/\s/g, '').toUpperCase();
    if (!NINO_RE.test(v)) { setMsg({ tone: 'error', text: tn('length') }); return; }
    setSaving(true); setMsg(null);
    try { await api('/tax-ids', { method: 'PUT', body: { nino: v } }); setNino(v); setMsg({ tone: 'success', text: ta('saved') }); }
    catch (e) { setMsg({ tone: 'error', text: e instanceof Error ? e.message : ta('saveFailed') }); }
    finally { setSaving(false); }
  }

  async function deleteAccount() {
    setDeleting(true);
    try {
      await api('/me', { method: 'DELETE', body: { confirm: 'DELETE' } });
      Alert.alert(ta('deleteDoneTitle'), ta('deleteDoneBody'));
      await signOut();
    } catch (e) { Alert.alert(ta('deleteFailed'), e instanceof Error ? e.message : ''); }
    finally { setDeleting(false); }
  }

  return (
    <Screen>
      <Card>
        <H2>{me?.user?.name || ta('yourAccount')}</H2>
        <P muted>{me?.user?.email}</P>
        <P muted style={{ marginTop: space(2) }}>{me?.hmrc.connected ? ta('hmrcStatusOn') : ta('hmrcStatusOff')}</P>
      </Card>

      <Card>
        <H2>{ta('ninoTitle')}</H2>
        <P muted style={{ marginBottom: space(3) }}>{tn('intro')}</P>
        {msg ? <Banner tone={msg.tone}>{msg.text}</Banner> : null}
        <Field label={ta('ninoLabel')} value={nino} onChangeText={setNino} autoCapitalize="characters" autoCorrect={false} placeholder="QQ123456C" testID="nino" />
        <Button title={tn('save')} onPress={saveNino} loading={saving} disabled={!nino} />
      </Card>

      <Card>
        <H2>{ta('language')}</H2>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space(2) }}>
          {LOCALES.map(l => {
            const on = l === locale;
            return (
              <Pressable key={l} accessibilityRole="button" accessibilityState={{ selected: on }} testID={`lang-${l}`}
                onPress={() => { setLocale(l); setRtlNote(l === 'ar' || locale === 'ar'); }}
                style={{ minHeight: 40, justifyContent: 'center', paddingHorizontal: space(3.5), borderRadius: radius.lg, backgroundColor: on ? colors.ink : colors.card, borderWidth: 1, borderColor: on ? colors.ink : colors.line }}>
                <Text style={{ color: on ? colors.bg : colors.ink, fontWeight: '600', fontSize: 14 }}>{LOCALE_NAMES[l]}</Text>
              </Pressable>
            );
          })}
        </View>
        {rtlNote ? <P muted style={{ fontSize: 13, marginTop: space(2) }}>{ta('rtlNote')}</P> : null}
      </Card>

      <Card>
        <H2>{ta('help')}</H2>
        <LinkText title={ta('privacyPolicy')} onPress={() => WebBrowser.openBrowserAsync(`${WEB_BASE}/privacy`)} />
        <LinkText title={ta('termsLink')} onPress={() => WebBrowser.openBrowserAsync(`${WEB_BASE}/terms`)} />
        <LinkText title={ta('support')} onPress={() => Linking.openURL('mailto:support@mtdbuddy.com')} />
        <LinkText title={ta('openOnWeb')} onPress={() => WebBrowser.openBrowserAsync(WEB_BASE)} />
      </Card>

      <Button title={ta('signOut')} variant="secondary" onPress={() => void signOut()} />

      <Card style={{ marginTop: space(8), borderColor: colors.redSoft }}>
        <H2>{ta('deleteTitle')}</H2>
        <P muted style={{ marginBottom: space(3) }}>{ta('deleteBody')}</P>
        <TextInput value={deleteText} onChangeText={setDeleteText} autoCapitalize="characters" accessibilityLabel={ta('deleteLabel')}
          style={{ minHeight: 48, borderWidth: 1.5, borderColor: colors.line, borderRadius: 10, paddingHorizontal: 12, fontSize: 16, color: colors.ink, backgroundColor: colors.card }} />
        <Button title={ta('deleteButton')} variant="danger" onPress={deleteAccount} loading={deleting} disabled={deleteText !== 'DELETE'} />
      </Card>

      <View style={{ marginTop: space(6) }}>
        <P muted style={{ fontSize: 12, textAlign: 'center' }}>MTD Buddy {APP_VERSION} · Finance Panda Limited{me?.hmrcEnvironment === 'sandbox' ? ` · ${ta('sandbox')}` : ''}</P>
      </View>
    </Screen>
  );
}
