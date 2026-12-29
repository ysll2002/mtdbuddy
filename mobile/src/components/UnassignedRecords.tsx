import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { api, type SelfEmployment, type UnassignedRecord } from '@/lib/api';
import { Banner, Button, Card, H2, P } from '@/components/ui';
import { fmtDate, gbp } from '@/lib/format';
import { colors, radius, space } from '@/lib/theme';
import { useLocale, useT } from '@/i18n';

const SHOWN = 50;      // rows listed one by one; the rest are placed together
const PER_CALL = 200;  // the records API's limit

// Shown when HMRC lists several businesses and some records do not say which
// one they are for (website: quarter/UnassignedRecords.tsx). The customer
// decides; nothing is chosen in advance, because a wrong guess would go to
// HMRC under the wrong business.
export function UnassignedRecords({ records, businesses, onSaved }: {
  records: UnassignedRecord[]; businesses: SelfEmployment[]; onSaved: () => Promise<unknown>;
}) {
  const t = useT('quarter');
  const locale = useLocale();
  const [chosen, setChosen] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const picked = records.filter(r => chosen[r.id]);

  async function save() {
    setSaving(true); setError('');
    try {
      for (const b of businesses) {
        const ids = picked.filter(r => chosen[r.id] === b.businessId).map(r => r.id);
        for (let i = 0; i < ids.length; i += PER_CALL) {
          await api('/records', { method: 'PATCH', body: { ids: ids.slice(i, i + PER_CALL), businessId: b.businessId } });
        }
      }
      setChosen({});
    } catch {
      setError(t('assignFailed'));
    } finally {
      // Some may have been saved even if a later one failed.
      await onSaved();
      setSaving(false);
    }
  }

  return (
    <Card style={{ backgroundColor: '#FEF3C7', borderColor: '#FDE68A' }}>
      <H2>{t('assignTitle', { n: records.length })}</H2>
      <P style={{ fontSize: 14, marginBottom: space(3) }}>{t('assignBody')}</P>
      {records.length > 1 ? businesses.map(b => (
        <Button key={b.businessId} testID={`assign-all-${b.businessId}`} variant="secondary" disabled={saving} title={t('assignAll', { name: b.name })}
          onPress={() => setChosen(Object.fromEntries(records.map(r => [r.id, b.businessId])))} />
      )) : null}
      <View style={{ marginTop: space(3) }}>
        {records.slice(0, SHOWN).map(r => (
          <View key={r.id} style={{ backgroundColor: '#FFFFFF', borderRadius: radius.sm, padding: space(3), marginBottom: space(2) }}
            accessibilityRole="radiogroup" accessibilityLabel={t('assignFor', { record: r.description })}>
            <Text style={{ color: colors.ink, fontSize: 14, lineHeight: 20 }}>{fmtDate(r.date, locale, { month: 'short' })} · {r.description}</Text>
            <Text style={{ color: colors.ink, fontSize: 14, fontWeight: '700', marginBottom: space(1) }}>{r.amount < 0 ? '−' : '+'}{gbp(Math.abs(r.amount), locale)}</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space(2) }}>
              {businesses.map(b => {
                const on = chosen[r.id] === b.businessId;
                return (
                  <Pressable key={b.businessId} disabled={saving} accessibilityRole="radio" accessibilityState={{ checked: on, disabled: saving }}
                    onPress={() => setChosen(c => ({ ...c, [r.id]: b.businessId }))}
                    style={{ minHeight: 44, justifyContent: 'center', maxWidth: '100%', paddingHorizontal: space(3), borderRadius: 999, borderWidth: 1.5,
                      borderColor: on ? colors.ink : '#DDD5C8', backgroundColor: on ? colors.ink : '#FFFFFF' }}>
                    <Text style={{ color: on ? colors.bg : colors.ink, fontSize: 14, fontWeight: '600' }}>{b.name}</Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        ))}
      </View>
      {records.length > SHOWN ? <P style={{ fontSize: 14 }}>{t('assignMore', { shown: SHOWN, total: records.length })}</P> : null}
      {error ? <Banner tone="error">{error}</Banner> : null}
      <Button testID="assign-save" title={saving ? t('savingChanges') : t('assignSave', { n: picked.length })} onPress={save} loading={saving} disabled={!picked.length} />
    </Card>
  );
}
