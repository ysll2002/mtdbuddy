import { Share, Text } from 'react-native';
import { Button, Card, P } from '@/components/ui';
import { WEB_BASE } from '@/lib/config';
import { colors, space } from '@/lib/theme';
import { useT } from '@/i18n';

// "Tell a friend" after HMRC accepted an update (website:
// components/ShareAfterFiling.tsx). The link says only that it was shared from
// the app after which kind of update: nothing about the sender or their tax.
export function ShareAfterFiling({ where }: { where: 'quarter' | 'property' }) {
  const t = useT('shareFiling');
  const url = `${WEB_BASE}/?utm_source=friend&utm_medium=app&utm_campaign=after_${where}`;
  return (
    <Card style={{ backgroundColor: '#F0EBE1', borderColor: '#DDD5C8', marginTop: space(2) }}>
      <Text style={{ fontWeight: '700', fontSize: 15, color: colors.ink, marginBottom: space(1) }}>{t('title')}</Text>
      <P muted style={{ fontSize: 13, lineHeight: 20 }}>{t('body')}</P>
      <Button testID="share" title={t('share')} variant="secondary"
        onPress={() => { Share.share({ message: `${t('message')} ${url}` }).catch(() => { /* closed the share sheet */ }); }} />
    </Card>
  );
}
