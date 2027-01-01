import bcrypt from 'bcryptjs';
import { normaliseEmail, profileByEmail } from '@/lib/account-email';
import { pendingByEmail } from '@/lib/pending-signup';
import { sendCode } from '@/lib/signup';
import { codeNeeded, issueMobileToken, mobileError } from '@/lib/mobile-session';

// Email + password sign-in for the native app. Returns a bearer token.
// Google sign-in is web-only for now: Google blocks its consent screen in
// embedded views, and Apple requires Sign in with Apple next to any
// third-party login. Google-only accounts get `password_not_set` and are sent
// to the website's password reset.
export async function POST(req: Request) {
  let body: { email?: unknown; password?: unknown; locale?: unknown };
  try { body = await req.json(); } catch { return mobileError('bad_request', 400); }
  const email = normaliseEmail(body.email);
  const password = String(body.password ?? '');
  if (!email || !password) return mobileError('missing_fields', 400, 'Enter your email and password.');

  const profile = await profileByEmail<{ id: string; email: string; name: string | null; password_hash: string | null; account_type: string | null }>(
    body.email, 'name, password_hash, account_type',
  );

  const firm = () => mobileError('agent_account', 403, 'This is an accounting firm account. Firms use MTD Buddy on mtdbuddy.com.');
  if (!profile) {
    const pending = await pendingByEmail(email);
    if (!pending || !(await bcrypt.compare(password, pending.password_hash))) {
      return mobileError('invalid_credentials', 401, 'Wrong email or password.');
    }
    if (pending.account_type === 'agent') return firm();
    const sent = await sendCode(pending, 'login', body.locale);
    return sent.ok ? codeNeeded(sent) : mobileError(sent.code, sent.status, sent.message);
  }
  if (profile.account_type === 'agent') return firm();
  if (!profile.password_hash) {
    return mobileError('password_not_set', 409, 'This account signs in with Google. Set a password on mtdbuddy.com (Forgot password) to use the app.');
  }
  const ok = await bcrypt.compare(password, profile.password_hash);
  if (!ok) return mobileError('invalid_credentials', 401, 'Wrong email or password.');

  const { token, expiresAt } = issueMobileToken(profile.id);
  return Response.json({ token, expiresAt, user: { id: profile.id, email: profile.email, name: profile.name } });
}
