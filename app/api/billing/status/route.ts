import { NextResponse } from 'next/server';
import { agentUserId } from '@/app/api/agent/_shared';
import { authorisedClients, billingRow, canSetUpPayment, isLive, stripe } from '@/lib/billing';

// What the agent dashboard's billing panel should show. Reads our copy only;
// never calls Stripe.
export async function GET() {
  const uid = await agentUserId();
  if (!uid) return NextResponse.json({ error: 'unauthorised' }, { status: 401 });
  if (!stripe()) return NextResponse.json({ enabled: false });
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
