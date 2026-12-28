import { getBusinessDetails } from '@/lib/hmrc';
import { IS_HMRC_PRODUCTION } from '@/lib/hmrc-env';
import { chooseBusiness, type BusinessScope, type SelfEmployment } from '@/lib/businesses';

// Which self-employment a request is about.
//
// Always asked of HMRC, not read from a stored value: someone can register a
// second business at any time, and a stored "first" businessId is how records
// from several businesses came to be sent as one (2026-12-28).
//
// Every caller is reached from a page through `hmrcFetch` (or the app), so
// the lookup carries the Gov-Client-* device headers HMRC requires. Do not
// call this from the OAuth callback: a top-level redirect from HMRC has no
// device data, which is why the lookup was moved out of there (HMRC's FPH
// review, 2026-09-12).

const MESSAGE = {
  NO_SELF_EMPLOYMENT: 'HMRC has no self-employment business on record here.',
  BUSINESS_REQUIRED: 'HMRC lists more than one self-employed business. Choose which one this is for.',
  BUSINESS_NOT_FOUND: 'HMRC does not list that business. Go back to your tax tasks and open the update again.',
} as const;
const STATUS = { NO_SELF_EMPLOYMENT: 400, BUSINESS_REQUIRED: 409, BUSINESS_NOT_FOUND: 422 } as const;

export class BusinessError extends Error {
  status: number;
  constructor(public code: keyof typeof MESSAGE, public businesses: SelfEmployment[]) {
    super(MESSAGE[code]);
    this.status = STATUS[code];
  }
}

// The sandbox does not always return a business for a test user.
const SANDBOX_BUSINESS: SelfEmployment = { businessId: 'XAIS12345678910', tradingName: null };

export async function listSelfEmployments(nino: string, token: string): Promise<SelfEmployment[]> {
  let list: SelfEmployment[] = [];
  try {
    const seen = new Set<string>();
    for (const b of (await getBusinessDetails(nino, token)) ?? []) {
      if (b.typeOfBusiness !== 'self-employment' || seen.has(b.businessId)) continue;
      seen.add(b.businessId);
      list.push({ businessId: b.businessId, tradingName: b.tradingName?.trim() || null });
    }
  } catch (err) {
    if (IS_HMRC_PRODUCTION) throw err;
    list = [];
  }
  return list.length || IS_HMRC_PRODUCTION ? list : [SANDBOX_BUSINESS];
}

/** The business asked for, or the only one there is. Throws BusinessError instead of guessing. */
export async function resolveSelfEmployment(
  nino: string, token: string, requested?: string | null,
): Promise<{ business: SelfEmployment; scope: BusinessScope }> {
  const list = await listSelfEmployments(nino, token);
  const choice = chooseBusiness(list, requested);
  if (!choice.ok) throw new BusinessError(choice.code, list);
  return choice;
}
