import { NextRequest, NextResponse } from 'next/server';
import { agentUserId } from '@/app/api/agent/_shared';
import {
  authorisedClients, billingRow, canSetUpPayment, ensureCustomer, firmPriceId, isLive, stripe, FIRM_NOTICE_DAYS,
} from '@/lib/billing';

// POST → { url } of a Stripe-hosted Checkout page for the firm's plan.
export async function POST(req: NextRequest) {
  const uid = await agentUserId();
  if (!uid) return NextResponse.json({ error: 'unauthorised' }, { status: 401 });
  const s = stripe();
  if (!s) return NextResponse.json({ error: 'BILLING_NOT_AVAILABLE' }, { status: 503 });

  try {
    if (isLive((await billingRow(uid))?.status)) return NextResponse.json({ error: 'ALREADY_SET_UP' }, { status: 409 });
    const quantity = await authorisedClients(uid);
    if (!canSetUpPayment(quantity)) return NextResponse.json({ error: 'STILL_FREE' }, { status: 409 });

    const [customer, price] = [await ensureCustomer(s, uid), await firmPriceId(s)];
    // Our row is updated by webhook, so ask Stripe too: a firm that has just
    // paid must not be able to start a second plan.
    const existing = await s.subscriptions.list({ customer, limit: 10 });
    if (existing.data.some(x => isLive(x.status))) return NextResponse.json({ error: 'ALREADY_SET_UP' }, { status: 409 });

    const home = `${req.nextUrl.origin}/dashboard/agent`;
    const metadata = { profile_id: uid, exp: 'E-261221-08' };
    const session = await s.checkout.sessions.create({
      mode: 'subscription',
      customer,
      line_items: [{ price, quantity }],
      automatic_tax: { enabled: true },
      billing_address_collection: 'required',
      tax_id_collection: { enabled: true },
      customer_update: { address: 'auto', name: 'auto' },
      payment_method_collection: 'always',
      // Always pounds. Stripe otherwise offers the visitor's local currency
      // with a conversion fee on top, and our price is quoted in GBP.
      adaptive_pricing: { enabled: false },
      subscription_data: { trial_period_days: FIRM_NOTICE_DAYS, metadata },
      metadata,
      success_url: `${home}?billing=done&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: home,
    });
    return NextResponse.json({ url: session.url });
  } catch (err) {
    console.error('[billing] checkout', err instanceof Error ? err.message : err);
    return NextResponse.json({ error: 'STRIPE_ERROR' }, { status: 502 });
  }
}
