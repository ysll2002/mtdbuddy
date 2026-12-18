'use client';

import { useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';

// A real switch for profiles.reminder_opt_out. It shows nothing switched
// until the saved value has loaded, so it never claims a state it hasn't read.
export default function EmailReminderToggle() {
  const t = useTranslations('settings');
  const [enabled, setEnabled] = useState<boolean | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(false);

  useEffect(() => {
    fetch('/api/profile/reminders', { cache: 'no-store' })
      .then(r => (r.ok ? r.json() : Promise.reject()))
      .then(d => setEnabled(!!d.enabled))
      .catch(() => setError(true));
  }, []);

  const toggle = async () => {
    if (enabled === null || saving) return;
    const next = !enabled;
    setSaving(true);
    setError(false);
    setEnabled(next);
    try {
      const r = await fetch('/api/profile/reminders', {
        method: 'PUT',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ enabled: next }),
      });
      if (!r.ok) throw new Error();
    } catch {
      setEnabled(!next);
      setError(true);
    } finally {
      setSaving(false);
    }
  };

  const on = enabled === true;

  return (
    <div className="p-5 rounded-2xl" style={{ backgroundColor: '#F0EBE1', border: '1px solid #DDD5C8' }}>
      <div className="flex items-center justify-between gap-4">
        <div>
          <p id="email-reminders-label" className="font-semibold text-sm" style={{ color: '#1C1208' }}>{t('emailTitle')}</p>
          <p className="text-xs mt-0.5" style={{ color: '#6B6256' }}>{t('emailDesc')}</p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={on}
          aria-labelledby="email-reminders-label"
          disabled={enabled === null || saving}
          onClick={toggle}
          style={{
            width: 44, height: 24, borderRadius: 12, flexShrink: 0, position: 'relative', border: 'none',
            backgroundColor: on ? '#A04E1C' : '#DDD5C8',
            cursor: enabled === null || saving ? 'default' : 'pointer',
            opacity: enabled === null ? 0.5 : 1,
          }}
        >
          <span style={{
            position: 'absolute', top: 3, left: on ? 23 : 3, width: 18, height: 18,
            borderRadius: '50%', backgroundColor: '#FDFCF8', transition: 'left 0.2s',
          }} />
        </button>
      </div>
      {error && <p role="alert" className="text-xs mt-2" style={{ color: '#B42318' }}>{t('saveFailed')}</p>}
    </div>
  );
}
