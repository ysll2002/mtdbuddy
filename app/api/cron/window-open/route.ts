import { NextRequest, NextResponse } from 'next/server';
import { runWindowOpenEmail, sendTestCopy } from '@/lib/window-open-email';

// Manual entry point for the "your MTD update can be sent now" email. The
// daily cron calls runWindowOpenEmail() directly; this route is for checking
// it by hand:
//
//   GET /api/cron/window-open?secret=…&dry=1               who would get it today
//   GET /api/cron/window-open?secret=…&dry=1&now=2027-01-06 preview a date
//   GET /api/cron/window-open?secret=…&test=1             one copy to hello@ only
//   …&phase=early                                          the early-window email
//
// Without `dry=1` it sends, but only inside the 3 days after a period closes.

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const auth = req.headers.get('authorization') ?? req.nextUrl.searchParams.get('secret');
  if (!process.env.CRON_SECRET || auth?.replace('Bearer ', '') !== process.env.CRON_SECRET) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const dryRun = req.nextUrl.searchParams.get('dry') === '1';
  const phase = req.nextUrl.searchParams.get('phase') === 'early' ? 'early' as const : 'open' as const;
  if (req.nextUrl.searchParams.get('test') === '1') {
    const r = await sendTestCopy(phase);
    return NextResponse.json(r.body, { status: r.status });
  }
  const nowParam = req.nextUrl.searchParams.get('now');
  const now = nowParam ? new Date(`${nowParam}T09:00:00Z`) : undefined;
  if (now && Number.isNaN(now.getTime())) {
    return NextResponse.json({ error: 'now must be YYYY-MM-DD' }, { status: 400 });
  }
  const { status, body } = await runWindowOpenEmail({ dryRun, now, phase });
  return NextResponse.json(body, { status });
}
