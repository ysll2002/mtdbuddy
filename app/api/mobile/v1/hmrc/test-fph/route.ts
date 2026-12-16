import { GET as webGet } from '@/app/api/hmrc/test-fph/route';
import { withMobileUser, mobileError } from '@/lib/mobile-session';
import { IS_HMRC_PRODUCTION } from '@/lib/hmrc-env';

// Sandbox only: sends the app's fraud prevention headers (connection method
// MOBILE_APP_VIA_SERVER) to HMRC's Test Fraud Prevention Headers API and
// returns HMRC's verdict. Evidence for HMRC's support team before the mobile
// header set is switched on in production (MOBILE_HMRC_ENABLED).
export function GET(req: Request) {
  if (IS_HMRC_PRODUCTION) return Promise.resolve(mobileError('not_found', 404));
  return withMobileUser(req, () => webGet());
}
