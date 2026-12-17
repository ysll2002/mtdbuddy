'use client';

import { useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';
import { Link2, Check, MessageCircle, Share2 } from 'lucide-react';
import { trackClient } from './PageViewTracker';

// "Tell a friend" card on the screens a person sees right after HMRC accepted
// something they sent.
//
// Individuals file for free, so paid acquisition can never pay back (owner,
// 2026-12-17). The cheapest new filer is one a happy filer sends us, and the
// moment they are happiest is this one. Sole traders and landlords mostly know
// other sole traders and landlords — often in the same language community —
// so the message goes out in the language the sender is using.
//
// What the link carries: where it was shared from and how, as UTM tags, so a
// sign-up it brings is attributable (register_completed stores the UTM the
// visitor arrived with). It never carries anything about the sender — no
// user id, no figures, no period — because it is going to someone else.

export type ShareWhere = 'quarter' | 'property' | 'vat' | 'final';
type Channel = 'native' | 'whatsapp' | 'copy';

export default function ShareAfterFiling({ where }: { where: ShareWhere }) {
  const t = useTranslations('shareFiling');
  const [copied, setCopied] = useState(false);
  const [canNative, setCanNative] = useState(false);

  // navigator.share exists only on the client and mostly on phones; checking
  // after mount keeps the server render and first client render identical.
  useEffect(() => {
    setCanNative(typeof navigator !== 'undefined' && typeof navigator.share === 'function');
  }, []);

  const url = (channel: Channel) => {
    const origin = typeof window === 'undefined' ? '' : window.location.origin;
    const q = new URLSearchParams({
      utm_source: 'friend',
      utm_medium: channel,
      utm_campaign: `after_${where}`,
    });
    return `${origin}/?${q.toString()}`;
  };

  const record = (channel: Channel) =>
    trackClient(channel === 'copy' ? 'share_copy' : 'share_click', { tool: 'after_filing', channel, where });

  const message = t('message');

  const native = async () => {
    record('native');
    try {
      await navigator.share({ text: message, url: url('native') });
    } catch {
      // The person closed the share sheet. Nothing to do.
    }
  };

  const copy = async () => {
    const text = `${message} ${url('copy')}`;
    record('copy');
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      window.prompt(t('copyPrompt'), text);
    }
  };

  const btn = { minHeight: 44 } as const;

  return (
    <div
      className="w-full rounded-2xl p-4 sm:p-5 text-start"
      style={{ backgroundColor: '#F0EBE1', border: '1px solid #DDD5C8' }}
    >
      <p className="text-sm font-semibold mb-1" style={{ color: '#1C1208' }}>{t('title')}</p>
      <p className="text-xs mb-4" style={{ color: '#6B6256', lineHeight: 1.6 }}>{t('body')}</p>

      <div className="flex flex-col sm:flex-row sm:flex-wrap gap-2">
        {canNative && (
          <button type="button" onClick={native}
            className="inline-flex items-center justify-center gap-2 px-5 rounded-full text-sm font-semibold"
            style={{ ...btn, backgroundColor: '#A04E1C', color: '#FDFCF8' }}>
            <Share2 size={15} /> {t('share')}
          </button>
        )}
        <a
          href={`https://wa.me/?text=${encodeURIComponent(`${message} ${url('whatsapp')}`)}`}
          target="_blank" rel="noopener noreferrer"
          onClick={() => record('whatsapp')}
          className="inline-flex items-center justify-center gap-2 px-5 rounded-full text-sm font-medium"
          style={canNative
            ? { ...btn, backgroundColor: '#FDFCF8', border: '1px solid #DDD5C8', color: '#1C1208', textDecoration: 'none' }
            : { ...btn, backgroundColor: '#A04E1C', color: '#FDFCF8', textDecoration: 'none' }}>
          <MessageCircle size={15} /> WhatsApp
        </a>
        <button type="button" onClick={copy}
          className="inline-flex items-center justify-center gap-2 px-5 rounded-full text-sm font-medium"
          style={{ ...btn, backgroundColor: copied ? '#3F7D5C' : '#FDFCF8', border: '1px solid #DDD5C8', color: copied ? '#FDFCF8' : '#1C1208' }}>
          {copied ? <Check size={15} /> : <Link2 size={15} />}
          {copied ? t('copied') : t('copy')}
        </button>
      </div>
    </div>
  );
}
