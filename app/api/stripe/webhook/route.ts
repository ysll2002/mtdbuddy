import { NextRequest, NextResponse } from 'next/server';
import type Stripe from 'stripe';
import { supabaseAdmin as supabase } from '@/lib/supabase-admin';
import { stripe, syncSubscription } from '@/lib/billing';

// Stripe webhook. Verifies the signature on the raw body, then copies the
// subscription's current state from Stripe. The event is recorded only after
// that succeeds, so a failure answers 500 and Stripe sends it again.

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function subscriptionIdOf(event: Stripe.Event): string | null {
  const id = (x: string | { id: string } | null | undefined) => (typeof x === 'string' ? x : x?.id ?? null);
  switch (event.type) {
    case 'checkout.session.completed':
      return id(event.data.object.subscription);
    case 'customer.subscription.created':
    case 'customer.subscription.updated':
    case 'customer.subscription.deleted':
      return event.data.object.id;
    case 'invoice.paid':
    case 'invoice.payment_failed':
      return id(event.data.object.parent?.subscription_details?.subscription);
    default:
      return null;
  }
}

export async function POST(req: NextRequest) {
  const s = stripe();
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!s || !secret) return NextResponse.json({ error: 'BILLING_NOT_AVAILABLE' }, { status: 503 });

  let event: Stripe.Event;
  try {
    event = s.webhooks.constructEvent(await req.text(), req.headers.get('stripe-signature') ?? '', secret);
  } catch {
    return NextResponse.json({ error: 'INVALID_SIGNATURE' }, { status: 400 });
  }

  try {
    const seen = await supabase.from('stripe_events').select('id').eq('id', event.id).maybeSingle();
    if (seen.error) throw new Error(seen.error.message);
    if (seen.data) return NextResponse.json({ received: true, duplicate: true });

    const subscriptionId = subscriptionIdOf(event);
    if (subscriptionId) await syncSubscription(s, subscriptionId);

    const saved = await supabase.from('stripe_events').upsert({ id: event.id, type: event.type }, { ignoreDuplicates: true });
    if (saved.error) throw new Error(saved.error.message);
    return NextResponse.json({ received: true });
  } catch (err) {
    console.error('[stripe-webhook]', event.type, err instanceof Error ? err.message : err);
    return NextResponse.json({ error: 'PROCESSING_FAILED' }, { status: 500 });
  }
}
