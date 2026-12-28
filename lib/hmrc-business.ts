import { supabaseAdmin as supabase } from '@/lib/supabase-admin';
import { getBusinessDetails } from '@/lib/hmrc';

// Resolving the self-employment businessId, from a request that has a browser
// behind it.
//
// This used to happen in `app/api/auth/callback/hmrc/route.ts`, immediately
// after the OAuth token exchange. That is the one place in the app where
// `fraudHeaders()` cannot populate a single Gov-Client-* device header, and it
// is so by construction:
//
//   - no `x-easytax-device-data` request header: lib/hmrc-client sets that on a
//     client fetch, and the callback is reached by a top-level 302 from HMRC,
//     so no client code of ours runs
//   - no `hmrc_device` cookie: device-data-client writes it SameSite=Strict,
//     and Strict is withheld on exactly this kind of cross-site top-level
//     navigation
//   - auth() supplies userId and nothing else
//
// So `getBusinessDetails()` reached HMRC with all nine device headers empty, on
// every connect. Its sibling call on the line below — a VAT obligations warm-up
// whose result was discarded — was removed for the same reason in f1848b4. This
// one could not simply be deleted: its result is persisted as `business_id` and
// two routes need it to file.
//
// HMRC's FPH review of 2026-09-12 named four VAT endpoints and, on re-review,
// Gov-Client-Device-ID as well. The device headers cannot be faked — HMRC
// prohibits dummy values (ticket 2026-NQM717) — so the fix is not to invent
// them, it is to make the call from somewhere a device actually exists.
//
// Both consumers (`/api/hmrc/submit-quarter`, `/api/hmrc/adjustments`) are
// reached from the dashboard through `hmrcFetch`, which sets the device-data
// header. Resolving here therefore runs inside a request that carries real
// browser data.
//
// The list is asked for on every filing, not once per connection. A person can
// have several self-employment businesses and HMRC wants a separate update for
// each. This used to take the first one and keep it, so every business's
// records were added together and sent under that one id (2026-12-28, reported
// by a user with several businesses). A business can also be added later, so a
// stored id does not show that it is still the only one.

/**
 * The person has more than one self-employment business, and the records do not
 * yet say which business each one belongs to. Nothing may be sent.
 */
export class MultipleBusinessesError extends Error {
  readonly code = 'MULTIPLE_SELF_EMPLOYMENTS';
  constructor(readonly count: number) {
    super(`HMRC lists ${count} self-employment businesses, and each one needs its own update. MTD Buddy cannot keep them apart yet, so nothing has been sent to HMRC. We are working on this. Your figures are saved.`);
    this.name = 'MultipleBusinessesError';
  }
}

/**
 * The id of the person's only self-employment business, or null if HMRC lists
 * none. Throws MultipleBusinessesError when there are several, and lets a
 * failed lookup throw: without the list we cannot tell which business the
 * figures belong to, so the filing must stop.
 */
export async function soleSelfEmployment(nino: string, token: string): Promise<string | null> {
  const list = (await getBusinessDetails(nino, token)) ?? [];
  const ids = [...new Set(list.filter(b => b.typeOfBusiness === 'self-employment').map(b => b.businessId))];
  if (ids.length > 1) throw new MultipleBusinessesError(ids.length);
  return ids[0] ?? null;
}

/** As soleSelfEmployment, keeping the id on the person's own HMRC connection. */
export async function resolveBusinessId(
  profileId: string,
  nino: string,
  token: string,
  known: string | null | undefined,
): Promise<string | null> {
  const businessId = await soleSelfEmployment(nino, token);
  if (businessId && businessId !== known) {
    // A write failure is not fatal: we still have the value for this request.
    const { error } = await supabase
      .from('hmrc_connections')
      .update({ business_id: businessId })
      .eq('user_id', profileId);
    if (error) console.warn('[hmrc-business] could not persist business_id:', error.message);
  }
  return businessId;
}
