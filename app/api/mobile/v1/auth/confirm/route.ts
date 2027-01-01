import { confirmSignup } from '@/lib/signup';
import { issueMobileToken, mobileError } from '@/lib/mobile-session';

// Sign-up from the app, step two: the code from the email. The right one
// creates the account and signs the app in.
export async function POST(req: Request) {
  const body = await req.json().catch(() => null) as { signupId?: unknown; code?: unknown } | null;
  try {
    const account = await confirmSignup(body?.signupId, body?.code);
    if (!account.ok) return mobileError(account.code, account.status, account.message);
    const { token, expiresAt } = issueMobileToken(account.id);
    return Response.json({ token, expiresAt, user: { id: account.id, email: account.email, name: account.name } });
  } catch (err) {
    console.error('[signup] confirm from the app failed', err instanceof Error ? err.message : err);
    return mobileError('server_error', 500, 'Something went wrong. Please try again.');
  }
}
