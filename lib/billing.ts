import Stripe from 'stripe';
import { supabaseAdmin as supabase } from '@/lib/supabase-admin';
import { FIRM_FREE_CLIENTS } from '@/lib/pricing';

// Billing for accounting firms (E-261221-08). Agent accounts only: individuals
// file free and never reach any of this.
//
// Stripe holds the truth. Every write here re-reads the subscription from
// Stripe by id, so webhooks that arrive twice, late or out of order all end in
// the same state.
//
// Without STRIPE_SECRET_KEY billing is off: the dashboard shows no payment
// controls and the routes answer 503. Production has no key yet.

/** The graduated price: clients 1–5 at £0, then £3 each. Looked up by key so
 *  test and live mode use the same code. */
export const FIRM_PRICE_LOOKUP_KEY = 'firm_per_client_monthly_v1';

/** The site promises 30 days' notice before a firm is charged. Setting up
 *  payment therefore starts with 30 free days. */
export const FIRM_NOTICE_DAYS = 30;

/** Statuses in which the firm has a live plan. */
const LIVE = new Set(['trialing', 'active', 'past_due', 'unpaid', 'paused']);
export const isLive = (status: string | null | undefined) => LIVE.has(status ?? '');

export type BillingRow = {
  profile_id: string;
  stripe_customer_id: string;
  stripe_subscription_id: string | null;
  status: string | null;
  quantity: number | null;
  current_period_end: string | null;
  cancel_at_period_end: boolean;
};

const ROW_COLUMNS = 'profile_id, stripe_customer_id, stripe_subscription_id, status, quantity, current_period_end, cancel_at_period_end';

let client: Stripe | null = null;
export function stripe(): Stripe | null {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) return null;
  client ??= new Stripe(key);
  return client;
}

export async function billingRow(profileId: string): Promise<BillingRow | null> {
  const { data, error } = await supabase
    .from('billing_subscriptions')
    .select(ROW_COLUMNS)
    .eq('profile_id', profileId)
    .maybeSingle();
  if (error) throw new Error(`billing_subscriptions: ${error.message}`);
  return data as BillingRow | null;
}

/** Clients who have authorised the firm for Income Tax or VAT. */
export async function authorisedClients(profileId: string): Promise<number> {
  const { count, error } = await supabase
    .from('agent_clients')
    .select('id', { count: 'exact', head: true })
    .eq('agent_user_id', profileId)
    .or('itsa_status.eq.authorised,vat_status.eq.authorised');
  if (error) throw new Error(`agent_clients: ${error.message}`);
  return count ?? 0;
}

/** The free tier is only worth a payment page once the firm is about to leave it. */
export const canSetUpPayment = (authorised: number) => authorised >= FIRM_FREE_CLIENTS;

/** The firm's Stripe customer, created on first use. */
export async function ensureCustomer(s: Stripe, profileId: string): Promise<string> {
  const row = await billingRow(profileId);
  if (row) return row.stripe_customer_id;

  const { data: p, error } = await supabase.from('profiles').select('email, firm_name').eq('id', profileId).single();
  if (error || !p) throw new Error('profile not found');
  // The idempotency key makes two quick clicks return the same customer.
  const customer = await s.customers.create(
    { email: p.email ?? undefined, name: p.firm_name ?? undefined, metadata: { profile_id: profileId } },
    { idempotencyKey: `customer-${profileId}` },
  );
  const { error: insertError } = await supabase
    .from('billing_subscriptions')
    .upsert({ profile_id: profileId, stripe_customer_id: customer.id }, { onConflict: 'profile_id', ignoreDuplicates: true });
  if (insertError) throw new Error(`billing_subscriptions: ${insertError.message}`);
  return customer.id;
}

export async function firmPriceId(s: Stripe): Promise<string> {
  const prices = await s.prices.list({ lookup_keys: [FIRM_PRICE_LOOKUP_KEY], active: true, limit: 1 });
  const id = prices.data[0]?.id;
  if (!id) throw new Error(`No active Stripe price with lookup_key ${FIRM_PRICE_LOOKUP_KEY}`);
  return id;
}

/** Copy one subscription's current state from Stripe into our table. */
export async function syncSubscription(s: Stripe, subscriptionId: string): Promise<void> {
  const sub = await s.subscriptions.retrieve(subscriptionId);
  const customerId = typeof sub.customer === 'string' ? sub.customer : sub.customer.id;

  const { data: row, error } = await supabase
    .from('billing_subscriptions')
    .select(ROW_COLUMNS)
    .eq('stripe_customer_id', customerId)
    .maybeSingle();
  if (error) throw new Error(`billing_subscriptions: ${error.message}`);
  const profileId = row?.profile_id ?? sub.metadata.profile_id;
  // Not one of ours (someone made it by hand in the Stripe dashboard).
  if (!profileId) return;
  // A late event about an old, ended subscription must not replace a live one.
  if (row?.stripe_subscription_id && row.stripe_subscription_id !== sub.id && isLive(row.status) && !isLive(sub.status)) return;

  const item = sub.items.data[0];
  const { error: writeError } = await supabase.from('billing_subscriptions').upsert({
    profile_id: profileId,
    stripe_customer_id: customerId,
    stripe_subscription_id: sub.id,
    status: sub.status,
    quantity: item?.quantity ?? null,
    price_id: item?.price.id ?? null,
    current_period_end: item ? new Date(item.current_period_end * 1000).toISOString() : null,
    // The portal may record a cancellation as a date instead of the flag.
    cancel_at_period_end: sub.cancel_at_period_end || sub.cancel_at !== null,
    updated_at: new Date().toISOString(),
  }, { onConflict: 'profile_id' });
  if (writeError) throw new Error(`billing_subscriptions: ${writeError.message}`);
}

/** After Checkout: copy the new subscription, if the session is this firm's. */
export async function syncCheckoutSession(s: Stripe, sessionId: string, profileId: string): Promise<boolean> {
  const session = await s.checkout.sessions.retrieve(sessionId);
  if (session.metadata?.profile_id !== profileId || session.status !== 'complete') return false;
  const id = typeof session.subscription === 'string' ? session.subscription : session.subscription?.id;
  if (!id) return false;
  await syncSubscription(s, id);
  return true;
}

/** Set the Stripe quantity to the firm's authorised clients. True if changed. */
export async function syncQuantity(s: Stripe, row: BillingRow): Promise<boolean> {
  if (!row.stripe_subscription_id || !isLive(row.status)) return false;
  const quantity = await authorisedClients(row.profile_id);
  const sub = await s.subscriptions.retrieve(row.stripe_subscription_id);
  const item = sub.items.data[0];
  if (!item || !isLive(sub.status) || item.quantity === quantity) {
    // Nothing to change in Stripe, but our copy may be behind (a cancellation
    // whose webhook never arrived).
    await syncSubscription(s, sub.id);
    return false;
  }
  await s.subscriptionItems.update(item.id, { quantity, proration_behavior: 'create_prorations' });
  await syncSubscription(s, sub.id);
  return true;
}

/** Daily: every live plan. One firm failing does not stop the others. */
export async function syncAllQuantities(): Promise<{ skipped?: string; checked?: number; changed?: number }> {
  const s = stripe();
  if (!s) return { skipped: 'Stripe is not configured' };
  const { data, error } = await supabase
    .from('billing_subscriptions')
    .select(ROW_COLUMNS)
    .not('stripe_subscription_id', 'is', null);
  if (error) throw new Error(`billing_subscriptions: ${error.message}`);
  let changed = 0;
  const failures: string[] = [];
  for (const row of (data ?? []) as BillingRow[]) {
    try { if (await syncQuantity(s, row)) changed++; }
    catch (err) { failures.push(err instanceof Error ? err.message : String(err)); }
  }
  if (failures.length) throw new Error(`${failures.length} of ${data?.length} plans failed to sync: ${failures[0]}`);
  return { checked: data?.length ?? 0, changed };
}
