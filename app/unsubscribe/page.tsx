import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import { CheckCircle2, AlertCircle, MailX } from 'lucide-react';
import SiteHeader from '@/components/SiteHeader';
import { verifyUnsubscribeToken } from '@/lib/unsubscribe';
import { optOut } from '@/lib/email-optout';

// The page behind the unsubscribe link in reminder emails.
//
// Opening it must not unsubscribe anyone. It used to, and on 2026-12-28 a mail
// scanner that opens every link in a message opted out a real user 22 seconds
// after we sent it. So the page asks for one press of a button, which scanners
// do not submit. The mail client's own unsubscribe button is still one step: it
// POSTs to /api/unsubscribe (RFC 8058).

export const metadata: Metadata = {
  title: 'Unsubscribe',
  robots: { index: false, follow: false },
};

export const dynamic = 'force-dynamic';

async function confirmOptOut(formData: FormData) {
  'use server';
  const email = String(formData.get('e') ?? '').trim().toLowerCase();
  const token = String(formData.get('t') ?? '').trim();
  const result = verifyUnsubscribeToken(email, token) ? await optOut(email) : { ok: false };
  redirect(`/unsubscribe?${new URLSearchParams({ e: email, t: token, s: result.ok ? 'done' : 'error' })}`);
}

export default async function UnsubscribePage({
  searchParams,
}: {
  searchParams: Promise<{ e?: string; t?: string; s?: string }>;
}) {
  const { e, t, s } = await searchParams;
  const email = (e ?? '').trim().toLowerCase();
  const token = (t ?? '').trim();

  const valid = verifyUnsubscribeToken(email, token);
  const tr = await getTranslations('unsubscribe');

  return (
    <div style={{ backgroundColor: '#F0EBE1', minHeight: '100vh' }}>
      <SiteHeader />
      <main id="main-content" className="max-w-2xl mx-auto px-4 sm:px-6 py-16 sm:py-24">
        <div
          className="rounded-2xl p-6 sm:p-10"
          style={{ backgroundColor: '#FDFCF8', border: '1px solid #DDD5C8' }}
        >
          {valid && s !== 'done' && s !== 'error' ? (
            <>
              <MailX size={32} style={{ color: '#A04E1C' }} />
              <h1
                className="mt-4 mb-3"
                style={{
                  fontFamily: 'var(--font-display), Playfair Display, Georgia, serif',
                  fontSize: 'clamp(1.5rem, 4vw, 2rem)',
                  fontWeight: 700,
                  color: '#1C1208',
                }}
              >
                {tr('confirmTitle')}
              </h1>
              <p className="text-sm sm:text-base leading-relaxed" style={{ color: '#4A4035' }}>
                {tr.rich('confirmBody', { email, b: c => <strong style={{ color: '#1C1208' }}>{c}</strong> })}
              </p>
              <form action={confirmOptOut} className="mt-6">
                <input type="hidden" name="e" value={email} />
                <input type="hidden" name="t" value={token} />
                <button type="submit" className="px-6 py-3 rounded-full text-sm font-semibold" style={{ backgroundColor: '#A04E1C', color: '#FDFCF8', minHeight: '44px' }}>
                  {tr('confirmButton')}
                </button>
              </form>
            </>
          ) : valid && s === 'done' ? (
            <>
              <CheckCircle2 size={32} style={{ color: '#3F7D5C' }} />
              <h1
                className="mt-4 mb-3"
                style={{
                  fontFamily: 'var(--font-display), Playfair Display, Georgia, serif',
                  fontSize: 'clamp(1.5rem, 4vw, 2rem)',
                  fontWeight: 700,
                  color: '#1C1208',
                }}
              >
                {tr('doneTitle')}
              </h1>
              <p className="text-sm sm:text-base leading-relaxed" style={{ color: '#4A4035' }}>
                {tr.rich('doneBody', { email, b: c => <strong style={{ color: '#1C1208' }}>{c}</strong> })}
              </p>
              <p className="mt-4 text-sm leading-relaxed" style={{ color: '#6B6256' }}>
                {tr('essential')}
              </p>
            </>
          ) : (
            <>
              <AlertCircle size={32} style={{ color: '#A04E1C' }} />
              <h1
                className="mt-4 mb-3"
                style={{
                  fontFamily: 'var(--font-display), Playfair Display, Georgia, serif',
                  fontSize: 'clamp(1.5rem, 4vw, 2rem)',
                  fontWeight: 700,
                  color: '#1C1208',
                }}
              >
                {tr('failTitle')}
              </h1>
              <p className="text-sm sm:text-base leading-relaxed" style={{ color: '#4A4035' }}>
                {!valid
                  ? tr('invalid')
                  : tr('serverError')}
              </p>
              <p className="mt-4 text-sm leading-relaxed" style={{ color: '#4A4035' }}>
                {tr.rich('byHand', { a: c => <a href="mailto:hello@mtdbuddy.com?subject=Unsubscribe" style={{ color: '#A04E1C', textDecoration: 'underline' }}>{c}</a> })}
              </p>
            </>
          )}

          <Link
            href="/"
            className="inline-block mt-8 px-6 py-3 rounded-full text-sm font-medium"
            style={{ backgroundColor: '#1C1208', color: '#FDFCF8' }}
          >
            {tr('back')}
          </Link>
        </div>
      </main>
    </div>
  );
}
