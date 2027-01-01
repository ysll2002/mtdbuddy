import { clientIp, requestSignup } from '@/lib/signup';
import { codeNeeded, mobileError } from '@/lib/mobile-session';

// Individual sign-up from the app, step one: the website's checks, then a code
// by email. Step two is ../confirm.
export async function POST(req: Request) {
  const body = await req.json().catch(() => null) as { locale?: unknown } | null;
  const result = await requestSignup(body && { ...body, accountType: 'individual' }, { ip: clientIp(req), locale: body?.locale });
  return result.ok ? codeNeeded(result) : mobileError(result.code, result.status, result.message);
}
