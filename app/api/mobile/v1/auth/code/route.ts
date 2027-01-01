import { pendingById } from '@/lib/pending-signup';
import { sendCode } from '@/lib/signup';
import { mobileError } from '@/lib/mobile-session';

// Sends the sign-up code again.
export async function POST(req: Request) {
  const body = await req.json().catch(() => null) as { signupId?: unknown; locale?: unknown } | null;
  try {
    const row = await pendingById(body?.signupId);
    if (!row) return mobileError('start_again', 404, 'This sign-up has ended. Please fill in the form again.');
    const result = await sendCode(row, 'again', body?.locale);
    return result.ok ? Response.json({ wait: result.wait }) : mobileError(result.code, result.status, result.message);
  } catch (err) {
    console.error('[signup] code request from the app failed', err instanceof Error ? err.message : err);
    return mobileError('server_error', 500, 'Something went wrong. Please try again.');
  }
}
