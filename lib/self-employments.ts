// Self-employment businesses, shared by server and browser code. The lookups
// are in lib/hmrc-business.ts.

export type SelfEmployment = { businessId: string; name: string };

/**
 * Which business figures are for. `sole` means HMRC lists only this one, so
 * records that name no business belong to it too. With several, a record
 * counts only when the customer has said which business it is for.
 */
export type BusinessScope = { businessId: string | null; sole: boolean };

export const BUSINESS_ID = /^X[A-Z0-9]IS[0-9]{11}$/i;

export function recordInScope(r: { business_id?: string | null }, scope: BusinessScope): boolean {
  if (scope.sole) return !r.business_id || !scope.businessId || r.business_id === scope.businessId;
  return r.business_id === scope.businessId;
}

/** Self-employment records not yet given to a business. Personal ones never need one. */
export function isUnassigned(r: { business_id?: string | null; income_source?: string | null; category: string }): boolean {
  return !r.business_id && (r.income_source ?? 'self-employment') === 'self-employment' && r.category !== 'personal';
}
