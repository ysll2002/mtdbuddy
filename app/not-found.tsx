import type { Metadata } from 'next';
import Link from 'next/link';
import GuideShell, { guideLink, guideText } from '@/components/GuideShell';

// Without this file a missing page used the homepage title and the site-wide
// "index, follow" robots tag next to Next's own noindex (found 2026-12-28).
export const metadata: Metadata = {
  title: 'Page not found',
  description: 'This page does not exist or has moved.',
  robots: { index: false, follow: true },
  alternates: { canonical: null },
};

export default function NotFound() {
  return (
    <GuideShell title="We cannot find that page" intro={<p>It may have moved, or the address may have a typing mistake.</p>}>
      <ul className="mt-6 space-y-2" style={guideText}>
        <li><Link href="/" style={guideLink}>Go to the homepage</Link></li>
        <li><Link href="/login" style={guideLink}>Sign in</Link></li>
        <li><Link href="/tools" style={guideLink}>Free tax tools</Link></li>
      </ul>
    </GuideShell>
  );
}
