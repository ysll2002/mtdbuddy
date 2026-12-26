import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { track, EVENTS } from '@/lib/analytics';
import { botProps } from '@/lib/bot-detection';
import { embeddingHost } from '@/lib/embed';
import MileageCalculator from '@/app/mileage-allowance-calculator/MileageCalculator';

// The mileage calculator for other people's sites (E-261226-07). Same rules as
// app/embed/mtd-deadline: not indexed, one link back, and only the embedding
// domain is recorded.

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Self-employed mileage calculator',
  robots: { index: false, follow: false },
};

export default async function MileageEmbed() {
  const h = await headers();
  void track({
    name: EVENTS.embedServed,
    path: '/embed/mileage',
    referrer: h.get('referer'),
    props: { widget: 'mileage', host: embeddingHost(h.get('referer')) ?? 'unknown', ...botProps(h.get('user-agent')) },
  }).catch(() => {});

  return (
    <div style={{ fontFamily: 'var(--font-body), system-ui, sans-serif', backgroundColor: '#FDFCF8', color: '#1C1208', padding: '20px 22px', minHeight: '100%', boxSizing: 'border-box' }}>
      <p style={{ margin: '0 0 14px', fontSize: 20, fontWeight: 700, lineHeight: 1.25 }}>Self-employed mileage calculator</p>
      <MileageCalculator embedded />
      <p style={{ margin: '16px 0 0', fontSize: 13, color: '#6B6256' }}>
        <a href="https://mtdbuddy.com/mileage-allowance-calculator?utm_source=embed&utm_medium=widget&utm_campaign=exp-e-261226-07" target="_blank" rel="noopener" style={{ color: '#A04E1C', fontWeight: 600, textDecoration: 'none' }}>
          See the mileage rules
        </a>{' '}
        · free, from MTD Buddy
      </p>
    </div>
  );
}
