import { NextRequest } from 'next/server';
import { GET as webGet } from '@/app/api/hmrc/businesses/route';
import { withMobileUser, mobileHmrcAllowed, mobileError } from '@/lib/mobile-session';

// The self-employment businesses HMRC lists for the app user, so a quarterly
// update names the one it is for. It asks HMRC, so it is switched off in
// production with the app's other HMRC calls.
export function GET(req: NextRequest) {
  return withMobileUser(req, () => mobileHmrcAllowed()
    ? webGet(req)
    : Promise.resolve(mobileError('hmrc_from_app_not_enabled', 403, 'Reading your HMRC businesses in the app is not switched on yet. Use mtdbuddy.com for now.')));
}
