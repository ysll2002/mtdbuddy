import { getTranslations } from 'next-intl/server';
import EmailReminderToggle from './EmailReminderToggle';

export default async function SettingsPage() {
  const t = await getTranslations('settings');
  return (
    <div className="p-4 sm:p-8 max-w-2xl">
      <h1 style={{ fontFamily: 'var(--font-display), Playfair Display, Georgia, serif', fontSize: '2rem', fontWeight: 700, color: '#1C1208', marginBottom: '0.5rem' }}>
        {t('title')}
      </h1>
      <p style={{ color: '#6B6256', marginBottom: '2rem' }}>{t('subtitle')}</p>

      <div className="space-y-4">
        <EmailReminderToggle />
      </div>
    </div>
  );
}
