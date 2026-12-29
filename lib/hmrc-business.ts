import { supabaseAdmin as supabase } from '@/lib/supabase-admin';
import { getBusinessDetails } from '@/lib/hmrc';
import type { SelfEmployment, BusinessScope } from '@/lib/self-employments';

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

/** Every self-employment business HMRC lists, each with a name to show. A failed lookup throws. */
export async function listSelfEmployments(nino: string, token: string): Promise<SelfEmployment[]> {
  const list = (await getBusinessDetails(nino, token)) ?? [];
  const seen = new Set<string>();
  const out: SelfEmployment[] = [];
  for (const b of list) {
    if (b.typeOfBusiness !== 'self-employment' || !b.businessId || seen.has(b.businessId)) continue;
    seen.add(b.businessId);
    out.push({ businessId: b.businessId, name: b.tradingName?.trim() || b.tradingType?.trim() || b.businessId });
  }
  // Two businesses with the same name must still be told apart.
  const count = (name: string) => out.filter(b => b.name.toLowerCase() === name.toLowerCase()).length;
  return out
    .map(b => (count(b.name) > 1 ? { ...b, name: `${b.name} (${b.businessId})` } : b))
    .sort((a, b) => a.name.localeCompare(b.name));
}

/** Whose businesses: the person's own, or one of an agent's clients. */
type Owner = { userId: string; clientId: string | null };

/** As listSelfEmployments, remembering the answer so names can be shown without asking HMRC again. */
export async function refreshSelfEmployments(owner: Owner, nino: string, token: string): Promise<SelfEmployment[]> {
  const list = await listSelfEmployments(nino, token);
  const row = { self_employments: list, ...(list.length === 1 ? { business_id: list[0].businessId } : {}) };
  const { error } = owner.clientId
    ? await supabase.from('agent_clients').update(row).eq('id', owner.clientId).eq('agent_user_id', owner.userId)
    : await supabase.from('hmrc_connections').update(row).eq('user_id', owner.userId);
  // Not fatal: the list is still good for this request.
  if (error) console.warn('[hmrc-business] could not save the business list:', error.message);
  return list;
}

/** The businesses HMRC listed last time. Empty if it has never been asked. */
export async function savedSelfEmployments(owner: Owner): Promise<SelfEmployment[]> {
  const { data } = owner.clientId
    ? await supabase.from('agent_clients').select('self_employments').eq('id', owner.clientId).eq('agent_user_id', owner.userId).maybeSingle()
    : await supabase.from('hmrc_connections').select('self_employments').eq('user_id', owner.userId).maybeSingle();
  return Array.isArray(data?.self_employments) ? data.self_employments as SelfEmployment[] : [];
}

/** The request does not say which of several businesses it is for, or names one HMRC does not list. */
export class BusinessChoiceError extends Error {
  constructor(readonly code: 'BUSINESS_REQUIRED' | 'BUSINESS_NOT_FOUND') {
    super(code === 'BUSINESS_REQUIRED'
      ? 'You have more than one self-employment business, and each one needs its own update. Open the update from your tax tasks and choose the business. Nothing has been sent to HMRC.'
      : 'HMRC does not list this business for you. Refresh your tax tasks and try again. Nothing has been sent to HMRC.');
    this.name = 'BusinessChoiceError';
  }
}

/** Which business a request is for. Never guesses between several. */
export function chooseBusiness(list: SelfEmployment[], requested: string | null | undefined): BusinessScope {
  if (requested && list.length > 0 && !list.some(b => b.businessId === requested)) throw new BusinessChoiceError('BUSINESS_NOT_FOUND');
  if (list.length > 1) {
    if (!requested) throw new BusinessChoiceError('BUSINESS_REQUIRED');
    return { businessId: requested, sole: false };
  }
  return { businessId: list[0]?.businessId ?? null, sole: true };
}

/** Year end works with one business only for now (stg-043), so it stops when there are several. */
export class MultipleBusinessesError extends Error {
  readonly code = 'MULTIPLE_SELF_EMPLOYMENTS';
  constructor(readonly count: number) {
    super(`HMRC lists ${count} self-employment businesses. MTD Buddy cannot do the year-end steps for more than one yet, so nothing has been sent to HMRC. Quarterly updates work for each business.`);
    this.name = 'MultipleBusinessesError';
  }
}

export async function soleSelfEmployment(nino: string, token: string): Promise<string | null> {
  const list = await listSelfEmployments(nino, token);
  if (list.length > 1) throw new MultipleBusinessesError(list.length);
  return list[0]?.businessId ?? null;
}
