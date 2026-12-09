import { NextRequest, NextResponse } from 'next/server';
import { runMtdReminder } from '@/lib/mtd-reminder';

// Thin wrapper; the logic lives in lib/mtd-reminder.ts so /api/cron/daily can
// call it in-process. Accepts the secret as a Bearer header or `?secret=`,
// the same as /api/cron/daily.

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const auth = req.headers.get('authorization') ?? req.nextUrl.searchParams.get('secret');
  if (!process.env.CRON_SECRET || auth?.replace('Bearer ', '') !== process.env.CRON_SECRET) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const { status, body } = await runMtdReminder();
  return NextResponse.json(body, { status });
}
