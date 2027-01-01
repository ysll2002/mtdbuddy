import { NextRequest, NextResponse } from 'next/server';
import { currentSession } from '@/lib/mobile-session';
import { supabaseAdmin as supabase } from '@/lib/supabase-admin';
import { jsonObject } from '@/lib/json-body';

// The signed-in user's own email-reminder preference: profiles.reminder_opt_out,
// the same column the one-click unsubscribe link sets and the deadline
// reminder cron (app/api/cron/mtd-reminder) checks before sending.

export async function GET() {
  const session = await currentSession();
  if (!session?.user?.profileId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const { data, error } = await supabase
    .from('profiles')
    .select('reminder_opt_out')
    .eq('id', session.user.profileId)
    .maybeSingle();
  if (error) return NextResponse.json({ error: 'db_error' }, { status: 500 });
  return NextResponse.json({ enabled: !data?.reminder_opt_out });
}

export async function PUT(req: NextRequest) {
  const session = await currentSession();
  if (!session?.user?.profileId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const body = await jsonObject<{ enabled: unknown }>(req);
  if (typeof body.enabled !== 'boolean') {
    return NextResponse.json({ error: 'invalid' }, { status: 400 });
  }
  const { error } = await supabase
    .from('profiles')
    .update({ reminder_opt_out: !body.enabled })
    .eq('id', session.user.profileId);
  if (error) return NextResponse.json({ error: 'db_error' }, { status: 500 });
  return NextResponse.json({ enabled: body.enabled });
}
