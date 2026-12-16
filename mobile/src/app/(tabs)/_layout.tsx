import { Tabs } from 'expo-router';
import { Text, type ColorValue, Platform } from 'react-native';
import { colors } from '@/lib/theme';
import { useT } from '@/i18n';

// Plain glyphs (no icon font). '◎' falls back to a much smaller glyph on Android, so it is sized up there.
const icon = (glyph: string, androidSize = 18) => ({ color }: { color: ColorValue }) => (
  <Text style={{ color, fontSize: Platform.OS === 'android' ? androidSize : 18 }}>{glyph}</Text>
);

// No Records tab: on the website the Records page is hidden for individuals
// (2026-12-08). Records still exist underneath; the quarterly update screens
// fill the figures in from them and save any change as an adjustment record.
export default function TabsLayout() {
  const t = useT('app');
  return (
    <Tabs screenOptions={{
      tabBarActiveTintColor: colors.accent,
      tabBarInactiveTintColor: colors.muted,
      tabBarStyle: { backgroundColor: colors.bg, borderTopColor: colors.line },
      headerStyle: { backgroundColor: colors.bg },
      headerShadowVisible: false,
      headerTintColor: colors.ink,
      sceneStyle: { backgroundColor: colors.bg },
    }}>
      <Tabs.Screen name="index" options={{ title: t('tabHome'), headerShown: false, tabBarIcon: icon('⌂') }} />
      <Tabs.Screen name="filings" options={{ title: t('tabSent'), tabBarIcon: icon('✓') }} />
      <Tabs.Screen name="account" options={{ title: t('tabAccount'), tabBarIcon: icon('◎', 26) }} />
    </Tabs>
  );
}
