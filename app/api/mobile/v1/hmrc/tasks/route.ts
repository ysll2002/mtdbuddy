import { GET as webGet } from '@/app/api/hmrc/tasks/route';
import { withMobileUser, mobileHmrcAllowed, mobileError } from '@/lib/mobile-session';

// The website's task list (quarterly updates, UK property, year end, VAT,
// payments), run as the app user. It reads HMRC obligations, so it is
// switched off in production until HMRC agrees the mobile header set.
export function GET(req: Request) {
  return withMobileUser(req, () => mobileHmrcAllowed()
    ? webGet()
    : Promise.resolve(mobileError('hmrc_from_app_not_enabled', 403, 'Seeing your HMRC tasks in the app is not switched on yet. Use mtdbuddy.com for now.')));
}
