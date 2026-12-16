import { NextRequest, NextResponse } from 'next/server';
import { currentSession } from '@/lib/mobile-session';
import { propertyQuarterTotals } from '@/lib/property-quarter';
import { propertyQuarterlyApproved } from '@/lib/hmrc-eoy/access';

// What a UK property quarterly update would send, added up from the
// customer's UK property records. Individuals only for now.
export async function GET(req: NextRequest) {
  const session = await currentSession();
  if (!session?.user?.profileId) return NextResponse.json({ error: 'unauthorised' }, { status: 401 });
  if (session.user.accountType === 'agent') return NextResponse.json({ error: 'individual_only' }, { status: 403 });
  if (!propertyQuarterlyApproved()) return NextResponse.json({ error: 'not_available' }, { status: 404 });
  const start = req.nextUrl.searchParams.get('start') ?? '';
  const end   = req.nextUrl.searchParams.get('end') ?? '';
  const t = await propertyQuarterTotals(session.user.profileId, start, end);
  if (!t.ok) return NextResponse.json({ error: t.reason }, { status: 400 });
  return NextResponse.json({ taxYear: t.taxYear, cumulative: t.cumulative, period: t.period, yearToDate: t.yearToDate });
}
