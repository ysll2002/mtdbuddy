// A person's self-employments as HMRC lists them. Shared by the server and
// the browser: no secrets or server-only imports here.
//
// All of someone's businesses sit under one NINO and one HMRC sign-in. HMRC
// tells them apart by businessId, and takes a separate quarterly update for
// each one.

export type SelfEmployment = { businessId: string; tradingName: string | null };

/** HMRC's own pattern for a businessId. */
export const BUSINESS_ID = /^X[a-zA-Z0-9]IS\d{11}$/;

/**
 * Which records an update is built from.
 *   sole   the person has one business: records with no business chosen are its
 *   known  every business HMRC lists, so a record pointing at none of them is
 *          treated as not chosen rather than silently left out
 */
export type BusinessScope = { businessId: string; sole: boolean; known: string[] };

export type BusinessChoice =
  | { ok: true; business: SelfEmployment; scope: BusinessScope }
  | { ok: false; code: 'NO_SELF_EMPLOYMENT' | 'BUSINESS_REQUIRED' | 'BUSINESS_NOT_FOUND' };

/** The business a request is about. Never guesses between several. */
export function chooseBusiness(list: SelfEmployment[], requested: string | null | undefined): BusinessChoice {
  if (list.length === 0) return { ok: false, code: 'NO_SELF_EMPLOYMENT' };
  const business = requested ? list.find(b => b.businessId === requested) : list.length === 1 ? list[0] : undefined;
  if (!business) return { ok: false, code: requested ? 'BUSINESS_NOT_FOUND' : 'BUSINESS_REQUIRED' };
  return {
    ok: true, business,
    scope: { businessId: business.businessId, sole: list.length === 1, known: list.map(b => b.businessId) },
  };
}

type Assignable = { income_source?: string | null; business_id?: string | null; category?: string };

/** Does this self-employment record count towards the business? */
export function inScope(r: Assignable, scope: BusinessScope): boolean {
  if ((r.income_source ?? 'self-employment') !== 'self-employment') return false;
  return r.business_id ? r.business_id === scope.businessId : scope.sole;
}

/**
 * Self-employment income or expenses that belong to no business HMRC lists.
 * With several businesses these must be sorted before anything is sent, or
 * they would be missing from every update.
 */
export function needsBusiness(r: Assignable, known: string[]): boolean {
  if ((r.income_source ?? 'self-employment') !== 'self-employment') return false;
  if (r.category !== 'business_income' && r.category !== 'business_expense') return false;
  if (!r.business_id) return known.length > 1;
  return !known.includes(r.business_id);
}

/** Trading name, with the HMRC ID when the name is missing or used twice. */
export function businessLabel(b: SelfEmployment, all: SelfEmployment[] = []): string {
  if (!b.tradingName) return b.businessId;
  return all.filter(x => x.tradingName === b.tradingName).length > 1 ? `${b.tradingName} (${b.businessId})` : b.tradingName;
}
