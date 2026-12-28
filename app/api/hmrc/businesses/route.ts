import { NextRequest, NextResponse } from 'next/server';
import { currentSession } from '@/lib/mobile-session';
import { supabaseAdmin as supabase } from '@/lib/supabase-admin';
import { getValidToken } from '@/lib/hmrc';
import { listSelfEmployments } from '@/lib/hmrc-business';
import { clientFilingContext, AgentError } from '@/lib/agent';

// The self-employments HMRC lists for the signed-in person, or with
// ?clientId= for an agent's client. Pages use it to ask which business an
// update or a record is for, only when there is more than one.
export async function GET(req: NextRequest) {
  const session = await currentSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const profileId = session.user.profileId;
  const clientId = req.nextUrl.searchParams.get('clientId');
  if (!!clientId !== (session.user.accountType === 'agent')) {
    return NextResponse.json({ error: 'WRONG_ACCOUNT_TYPE' }, { status: 403 });
  }

  try {
    let nino: string | null, token: string;
    if (clientId) {
      const ctx = await clientFilingContext(profileId, clientId, 'itsa');
      nino = ctx.client.nino;
      token = ctx.token;
    } else {
      const { data: hmrc } = await supabase.from('hmrc_connections').select('nino, access_token').eq('user_id', profileId).maybeSingle();
      if (!hmrc?.access_token) return NextResponse.json({ error: 'No HMRC connection' }, { status: 404 });
      nino = hmrc.nino ?? (process.env.HMRC_ENV !== 'production' ? 'GW460330D' : null);
      token = await getValidToken(profileId);
    }
    if (!nino) return NextResponse.json({ error: 'NINO missing' }, { status: 400 });
    return NextResponse.json({ businesses: await listSelfEmployments(nino, token) });
  } catch (err) {
    if (err instanceof AgentError) return NextResponse.json({ error: err.code }, { status: err.status });
    return NextResponse.json({ error: err instanceof Error ? err.message : String(err) }, { status: 502 });
  }
}
