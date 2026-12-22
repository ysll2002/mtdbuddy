'use client';

import { useTranslations } from 'next-intl';
import { ArrowRight } from 'lucide-react';
import TrackedCta from './TrackedCta';

// The ask at the foot of every public page: create the free account.
//
// Until 2026-12-22 this slot held an email form that said "we will email you
// the day MTD filing opens" (E-261222-02). Filing opened on 11 November 2026,
// so every page on the site was telling ready-to-file visitors to wait. Nothing
// was ever sent to that list either; account holders do get deadline reminders,
// so that is what this offers instead.
export default function StartFreeCard({ placement }: { placement: string }) {
  const t = useTranslations('footer');
  return (
    <div
      className="p-5 sm:p-6 rounded-2xl flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
      style={{ backgroundColor: '#FDFCF8', border: '1px solid #DDD5C8' }}
    >
      <div className="min-w-0">
        <p className="font-semibold mb-1" style={{ color: '#1C1208' }}>{t('startHeading')}</p>
        <p className="text-sm" style={{ color: '#4A4035', lineHeight: 1.6 }}>{t('startBlurb')}</p>
      </div>
      <TrackedCta
        href="/register"
        placement={`start_free_${placement}`}
        className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full text-sm font-semibold flex-shrink-0"
        style={{ backgroundColor: '#A04E1C', color: '#FDFCF8', textDecoration: 'none', minHeight: '44px' }}
      >
        {t('startCta')} <ArrowRight size={16} aria-hidden />
      </TrackedCta>
    </div>
  );
}
