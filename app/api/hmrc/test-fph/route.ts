import { NextResponse } from 'next/server';
import { currentSession } from '@/lib/mobile-session';
import { getValidToken, fraudHeaders } from '@/lib/hmrc';

// Sandbox on purpose: the Test Fraud Prevention Headers API is sandbox-only.
import { HMRC_SANDBOX_BASE as SANDBOX, IS_HMRC_PRODUCTION } from '@/lib/hmrc-env';

// Diagnostic endpoint — hits HMRC's own fraud-prevention-headers validator
// with the exact headers our regular API paths would send, so we can see
// what HMRC's rule engine returns without touching a real MTD endpoint.
export async function GET() {
  // Sandbox tool: on the live site it would send a real customer's HMRC token to
  // HMRC's test service.
  if (IS_HMRC_PRODUCTION) return NextResponse.json({ error: 'not_found' }, { status: 404 });
  // currentSession(): the app runs this too (/api/mobile/v1/hmrc/test-fph),
  // to check the mobile header set against HMRC's validator.
  const session = await currentSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const fphHeaders = await fraudHeaders();

  try {
    const token = await getValidToken(session.user.profileId);

    const res = await fetch(`${SANDBOX}/test/fraud-prevention-headers/validate`, {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: 'application/vnd.hmrc.1.0+json',
        ...fphHeaders,
      },
    });

    const data = await res.json();
    return NextResponse.json({ status: res.status, result: data, headers: fphHeaders });
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ error: msg, headers: fphHeaders }, { status: 502 });
  }
}
