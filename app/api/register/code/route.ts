import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { pendingByEmail, pendingById } from '@/lib/pending-signup';
import { forgetSignup, rememberSignup, sendCode, signupId } from '@/lib/signup';

// Sends the sign-up code again. Who is asking is known from the cookie that
// signing up left, or, for someone who comes back later or on another device,
// from the email address and password they chose (the login page asks here
// when auth.ts answers email_not_confirmed).
export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null) as { email?: unknown; password?: unknown } | null;
  try {
    const login = typeof body?.email === 'string' && typeof body.password === 'string';
    let row = login ? await pendingByEmail(body.email) : await pendingById(await signupId());
    if (row && login && !(await bcrypt.compare(body.password as string, row.password_hash))) row = null;
    if (!row) return NextResponse.json({ error: 'This sign-up has ended. Please fill in the form again.', code: 'start_again' }, { status: 404 });

    const result = await sendCode(row, login ? 'login' : 'again');
    if (login) await rememberSignup(row.id);
    if (!result.ok) return NextResponse.json({ error: result.message, code: result.code }, { status: result.status });
    return NextResponse.json({ ok: true, email: result.email, wait: result.wait });
  } catch (err) {
    console.error('[signup] code request failed', err instanceof Error ? err.message : err);
    return NextResponse.json({ error: 'Something went wrong. Please try again.', code: 'server_error' }, { status: 500 });
  }
}

/** "Use a different email": this browser goes back to the form. */
export async function DELETE() {
  await forgetSignup();
  return NextResponse.json({ ok: true });
}
