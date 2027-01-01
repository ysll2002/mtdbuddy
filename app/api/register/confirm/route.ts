import { NextRequest, NextResponse } from 'next/server';
import { signIn } from '@/auth';
import { HOME_PATH } from '@/lib/account-type';
import { newAccountToken } from '@/lib/pending-signup';
import { confirmSignup, forgetSignup, signupId } from '@/lib/signup';

// Step two of signing up with an email address: the code from the email. The
// right one creates the account and signs this browser in.
export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null) as { code?: unknown } | null;
  let account: Awaited<ReturnType<typeof confirmSignup>>;
  try {
    account = await confirmSignup(await signupId(), body?.code);
  } catch (err) {
    console.error('[signup] confirm failed', err instanceof Error ? err.message : err);
    return NextResponse.json({ error: 'Something went wrong. Please try again.', code: 'server_error' }, { status: 500 });
  }
  if (!account.ok) {
    if (account.code === 'start_again' || account.code === 'email_exists') await forgetSignup();
    return NextResponse.json({ error: account.message, code: account.code }, { status: account.status });
  }

  await forgetSignup();
  let signedIn = true;
  try {
    await signIn('credentials', {
      newAccount: await newAccountToken(account.id), accountType: account.accountType, redirect: false,
    });
  } catch (err) {
    // The account is there; they can log in with the password they chose.
    console.error('[signup] not signed in after confirming', err instanceof Error ? err.message : err);
    signedIn = false;
  }
  return NextResponse.json({ ok: true, signedIn, home: HOME_PATH[account.accountType], accountType: account.accountType });
}
