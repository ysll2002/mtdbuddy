import { NextRequest } from 'next/server';
import { GET as webGet } from '@/app/api/hmrc/businesses/route';
import { withMobileUser, mobileHmrcAllowed, mobileError } from '@/lib/mobile-session';

// The website's list of the user's self-employments, run as the app user.
export function GET(req: NextRequest) {
  return withMobileUser(req, () => mobileHmrcAllowed()
    ? webGet(req)
    : Promise.resolve(mobileError('hmrc_from_app_not_enabled', 403, 'Seeing your HMRC details in the app is not switched on yet. Use mtdbuddy.com for now.')));
}
