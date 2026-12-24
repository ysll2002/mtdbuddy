import { NextRequest, NextResponse } from 'next/server';
import { agentUserId } from '@/app/api/agent/_shared';
import { billingRow, stripe } from '@/lib/billing';

// POST → { url } of the Stripe Customer Portal: card, invoices, cancel.
export async function POST(req: NextRequest) {
  const uid = await agentUserId();
  if (!uid) return NextResponse.json({ error: 'unauthorised' }, { status: 401 });
  const s = stripe();
  if (!s) return NextResponse.json({ error: 'BILLING_NOT_AVAILABLE' }, { status: 503 });
  try {
    const row = await billingRow(uid);
    if (!row) return NextResponse.json({ error: 'NO_PLAN' }, { status: 404 });
    const session = await s.billingPortal.sessions.create({
      customer: row.stripe_customer_id,
      return_url: `${req.nextUrl.origin}/dashboard/agent?billing=managed`,
    });
    return NextResponse.json({ url: session.url });
  } catch (err) {
    console.error('[billing] portal', err instanceof Error ? err.message : err);
    return NextResponse.json({ error: 'STRIPE_ERROR' }, { status: 502 });
  }
}
