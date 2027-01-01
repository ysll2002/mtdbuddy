import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/auth';
import { EVENTS, track } from '@/lib/analytics';
import { hasAnsweredHeardFrom, isHeardFromAnswer } from '@/lib/heard-from';

// Not part of /api/track: an answer needs a signed-in account and counts once.
export async function POST(req: NextRequest) {
  const session = await auth();
  const profileId = session?.user?.profileId;
  if (!profileId) return NextResponse.json({ error: 'unauthorised' }, { status: 401 });

  const body = await req.json().catch(() => null);
  const answer = (body as { answer?: unknown } | null)?.answer;
  if (!isHeardFromAnswer(answer)) return NextResponse.json({ error: 'invalid_answer' }, { status: 400 });

  if (!(await hasAnsweredHeardFrom(profileId))) {
    await track({
      name: EVENTS.heardFrom,
      userId: profileId,
      path: '/dashboard',
      props: { answer, account_type: session.user.accountType ?? 'individual' },
    });
  }
  return new NextResponse(null, { status: 204 });
}
