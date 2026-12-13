import { Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { Button, Disclaimer, P } from '@/components/ui';
import { colors, space } from '@/lib/theme';
import { useT } from '@/i18n';

export default function Welcome() {
  const t = useT('app');
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }}>
      <View style={{ flex: 1, padding: space(6), justifyContent: 'center' }}>
        <View style={{ width: 64, height: 64, borderRadius: 16, backgroundColor: colors.ink, alignItems: 'center', justifyContent: 'center', marginBottom: space(6) }}>
          <Text style={{ color: colors.bg, fontSize: 28, fontWeight: '800', fontFamily: 'Georgia' }}>M</Text>
        </View>
        <Text style={{ fontSize: 34, fontWeight: '700', color: colors.ink, fontFamily: 'Georgia', marginBottom: space(3) }}>MTD Buddy</Text>
        <P muted style={{ fontSize: 17, lineHeight: 25, marginBottom: space(8) }}>{t('tagline')}</P>
        <Button testID="go-register" title={t('createAccount')} onPress={() => router.push('/(auth)/register')} />
        <Button testID="go-sign-in" title={t('haveAccount')} variant="secondary" onPress={() => router.push('/(auth)/sign-in')} />
        <Disclaimer />
      </View>
    </SafeAreaView>
  );
}
