import { NextRequest, NextResponse } from 'next/server';
import { agentUserId } from '@/app/api/agent/_shared';
import { authorisedClients, billingRow, canSetUpPayment, isLive, stripe, syncCheckoutSession } from '@/lib/billing';

// What the agent dashboard's billing panel should show. Reads our copy, except
// straight after Checkout (?session_id=), when it asks Stripe first so the firm
// does not have to wait for the webhook.
export async function GET(req: NextRequest) {
  const uid = await agentUserId();
  if (!uid) return NextResponse.json({ error: 'unauthorised' }, { status: 401 });
  const s = stripe();
  if (!s) return NextResponse.json({ enabled: false });
  const sessionId = req.nextUrl.searchParams.get('session_id');
  if (sessionId?.startsWith('cs_')) {
    // The webhook does the same work, so a failure here only delays the panel.
    try { await syncCheckoutSession(s, sessionId, uid); }
    catch (err) { console.error('[billing] return', err instanceof Error ? err.message : err); }
  }
  try {
    const [row, used] = await Promise.all([billingRow(uid), authorisedClients(uid)]);
    const live = isLive(row?.status);
    return NextResponse.json({
      enabled: true, live, status: row?.status ?? null, used,
      quantity: row?.quantity ?? null,
      canSetUp: !live && canSetUpPayment(used),
    });
  } catch (err) {
    console.error('[billing] status', err instanceof Error ? err.message : err);
    return NextResponse.json({ enabled: false });
  }
}
