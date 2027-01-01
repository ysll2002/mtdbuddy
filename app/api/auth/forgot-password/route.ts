import { NextRequest, NextResponse, after } from 'next/server';
import { SignJWT } from 'jose';
import { sendPasswordResetEmail } from '@/lib/email';
import { profileByEmail } from '@/lib/account-email';
import { passwordMark } from '@/lib/password-mark';

const key = () => new TextEncoder().encode(process.env.NEXTAUTH_SECRET!);

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null) as { email?: unknown } | null;
  if (typeof body?.email !== 'string' || !body.email.trim()) {
    return NextResponse.json({ error: 'Email is required.' }, { status: 400 });
  }

  // Accounts made with Google have no password yet. They get a link too: it
  // is how they set one, which the app needs (it has no Google sign-in).
  const profile = await profileByEmail<{ id: string; email: string; password_hash: string | null }>(body.email, 'password_hash');

  if (profile) {
    const token = await new SignJWT({ pid: profile.id, mark: passwordMark(profile.password_hash), purpose: 'password-reset' })
      .setProtectedHeader({ alg: 'HS256' })
      .setIssuedAt()
      .setExpirationTime('1h')
      .sign(key());
    const resetUrl = `${process.env.NEXTAUTH_URL ?? 'https://mtdbuddy.com'}/reset-password?token=${token}`;
    after(() => sendPasswordResetEmail(profile.email, resetUrl).catch(err => {
      console.error('[forgot-password] email not sent', err instanceof Error ? err.message : err);
    }));
  }

  // The same answer whether or not the account exists.
  return NextResponse.json({ ok: true });
}
