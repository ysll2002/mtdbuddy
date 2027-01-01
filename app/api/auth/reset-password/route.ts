import { NextRequest, NextResponse } from 'next/server';
import { jwtVerify } from 'jose';
import bcrypt from 'bcryptjs';
import { supabaseAdmin as supabase } from '@/lib/supabase-admin';
import { passwordMark } from '@/lib/password-mark';

const key = () => new TextEncoder().encode(process.env.NEXTAUTH_SECRET!);

const linkRefused = () => NextResponse.json(
  { error: 'This link is invalid, has expired or was already used. Please request a new one.', code: 'link_invalid' },
  { status: 400 },
);

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null) as { token?: unknown; password?: unknown } | null;
  const token = body?.token;
  const password = body?.password;

  if (typeof token !== 'string' || !token || !password) {
    return NextResponse.json({ error: 'Token and password are required.' }, { status: 400 });
  }
  if (typeof password !== 'string' || password.length < 8) {
    return NextResponse.json({ error: 'Password must be at least 8 characters.' }, { status: 400 });
  }

  let profileId: string;
  let mark: string;
  try {
    const { payload } = await jwtVerify(token, key());
    if (payload.purpose !== 'password-reset' || typeof payload.pid !== 'string' || typeof payload.mark !== 'string') return linkRefused();
    profileId = payload.pid;
    mark = payload.mark;
  } catch {
    return linkRefused();
  }

  const failed = () => NextResponse.json({ error: 'Failed to update password. Please try again.' }, { status: 500 });
  const { data: profile, error: readError } = await supabase
    .from('profiles').select('password_hash, email_verified_at').eq('id', profileId).maybeSingle();
  if (readError) return failed();
  // The mark changes with the password, so a link works once.
  if (!profile || passwordMark(profile.password_hash) !== mark) return linkRefused();

  const password_hash = await bcrypt.hash(password, 12);
  // The link came by email, so the address is theirs. For an account whose
  // address was not confirmed before, this also ends older sign-ins (auth.ts).
  const email_verified_at = profile.email_verified_at ?? new Date().toISOString();
  const change = supabase.from('profiles').update({ password_hash, email_verified_at }).eq('id', profileId);
  const { data: changed, error } = await (profile.password_hash
    ? change.eq('password_hash', profile.password_hash)
    : change.is('password_hash', null)).select('id');
  if (error) return failed();
  if (!changed?.length) return linkRefused();

  return NextResponse.json({ ok: true });
}
