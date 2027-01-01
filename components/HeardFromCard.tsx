'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { HEARD_FROM_OPTIONS } from '@/lib/heard-from-options';

export default function HeardFromCard() {
  const t = useTranslations('heardFrom');
  const [state, setState] = useState<'ask' | 'thanks' | 'gone'>('ask');

  const send = (answer: string) => {
    setState(answer === 'skipped' ? 'gone' : 'thanks');
    // The answer is a bonus. If it fails to save, the question comes back on
    // the next visit; nothing to show the user now.
    fetch('/api/profile/heard-from', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ answer }),
      keepalive: true,
    }).catch(() => {});
  };

  if (state === 'gone') return null;

  return (
    <section aria-label={t('question')} className="p-5 rounded-2xl" style={{ backgroundColor: '#F8F5F0', border: '1px solid #E8E2DA' }}>
      <div role="status">
        {state === 'thanks' && <p className="text-sm" style={{ color: '#4B6A4E', fontWeight: 600 }}>{t('thanks')}</p>}
      </div>
      {state === 'ask' && (
        <>
          <div className="flex items-start justify-between gap-3 mb-3">
            <h2 id="heard-from" className="text-sm" style={{ color: '#1C1208', fontWeight: 600 }}>{t('question')}</h2>
            <button type="button" onClick={() => send('skipped')} className="text-xs underline flex-shrink-0 px-2" style={{ color: '#6B6256', minHeight: '24px' }}>
              {t('skip')}
            </button>
          </div>
          <div className="flex flex-wrap gap-2">
            {HEARD_FROM_OPTIONS.map(key => (
              <button key={key} type="button" onClick={() => send(key)} className="px-4 rounded-full text-sm" style={{ border: '1px solid #8A7F70', color: '#1C1208', backgroundColor: '#FFFFFF', minHeight: '40px' }}>
                {t(`options.${key}`)}
              </button>
            ))}
          </div>
        </>
      )}
    </section>
  );
}
