import { getTranslations } from 'next-intl/server';
import { AGENT_MODE_AVAILABLE, SANDBOX_CLIENT_SIMULATION } from '@/lib/agent';
import { Suspense } from 'react';
import AgentHome from './AgentHome';
import { auth } from '@/auth';
import HeardFromCard from '@/components/HeardFromCard';
import { shouldAskHeardFrom } from '@/lib/heard-from';

export default async function AgentPage() {
  if (!AGENT_MODE_AVAILABLE) {
    const t = await getTranslations('agentHome');
    return (
      <div className="p-4 sm:p-8 max-w-xl">
        <h1 style={{ fontFamily: 'var(--font-display), Playfair Display, Georgia, serif', fontSize: '2rem', fontWeight: 700, color: '#1C1208', marginBottom: '0.5rem' }}>{t('unavailableTitle')}</h1>
        <p style={{ color: '#4A4035', lineHeight: 1.6 }}>
          {t('unavailableBody')}
        </p>
      </div>
    );
  }
  const session = await auth();
  const askHeardFrom = await shouldAskHeardFrom(session?.user?.profileId);
  return (
    <>
      <Suspense><AgentHome sandbox={SANDBOX_CLIENT_SIMULATION} /></Suspense>
      {askHeardFrom && <div className="px-4 sm:px-8 max-w-2xl"><HeardFromCard /></div>}
    </>
  );
}
