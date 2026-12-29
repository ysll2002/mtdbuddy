import { NextRequest, NextResponse } from 'next/server';
import { currentSession } from '@/lib/mobile-session';
import { supabaseAdmin as supabase } from '@/lib/supabase-admin';
import { getValidToken } from '@/lib/hmrc';
import { IS_HMRC_PRODUCTION } from '@/lib/hmrc-env';
import { clientFilingContext, AgentError } from '@/lib/agent';
import { recordsOwner } from '@/lib/records-owner';
import { refreshSelfEmployments, savedSelfEmployments } from '@/lib/hmrc-business';

// The self-employment businesses HMRC lists for the signed-in person, or with
// ?clientId= for an agent's client. The quarterly update page uses it to say
// which business an update is for. If HMRC cannot be reached the last known
// list is returned: figures can still be entered, and filing asks HMRC again.
export async function GET(req: NextRequest) {
  const session = await currentSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const userId = session.user.profileId;

  let clientId: string | null;
  try { clientId = await recordsOwner(userId, req.nextUrl.searchParams.get('clientId')); }
  catch (err) {
    if (err instanceof AgentError) return NextResponse.json({ error: err.code }, { status: err.status });
    throw err;
  }
  const owner = { userId, clientId };

  try {
    if (clientId) {
      const { client, token } = await clientFilingContext(userId, clientId, 'itsa');
      if (client.nino) return NextResponse.json({ businesses: await refreshSelfEmployments(owner, client.nino, token) });
    } else {
      const { data } = await supabase.from('hmrc_connections').select('nino, access_token').eq('user_id', userId).maybeSingle();
      const nino = data?.nino ?? (IS_HMRC_PRODUCTION ? null : 'GW460330D');
      if (data?.access_token && nino) return NextResponse.json({ businesses: await refreshSelfEmployments(owner, nino, await getValidToken(userId)) });
    }
  } catch (err) {
    console.warn('[businesses] HMRC list unavailable:', err instanceof Error ? err.message.slice(0, 200) : err);
  }
  return NextResponse.json({ businesses: await savedSelfEmployments(owner) });
}
