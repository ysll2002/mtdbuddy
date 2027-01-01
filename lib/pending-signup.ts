import { jwtVerify, SignJWT } from 'jose';
import { supabaseAdmin as supabase } from '@/lib/supabase-admin';
import { normaliseEmail } from '@/lib/account-email';
import type { AccountType } from '@/lib/account-type';

// A sign-up whose email address has not been confirmed yet. It is not an
// account. The codes and emails are in lib/signup.ts; what auth.ts needs is
// here, because auth.ts is loaded by the middleware, where node:crypto is
// missing.

export type PendingSignup = {
  id: string;
  email: string;
  name: string;
  password_hash: string;
  account_type: AccountType;
  firm_name: string | null;
  anon_id: string | null;
  code_salt: string | null;
  code_expires_at: string | null;
  tries: number;
  sent_at: string | null;
  sends: number;
  sends_since: string | null;
};

export const PENDING_COLUMNS =
  'id, email, name, password_hash, account_type, firm_name, anon_id, code_salt, code_expires_at, tries, sent_at, sends, sends_since';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function find(column: 'id' | 'email', value: string): Promise<PendingSignup | null> {
  const { data, error } = await supabase
    .from('pending_signups').select(PENDING_COLUMNS).eq(column, value).maybeSingle();
  if (error) throw new Error(`sign-up lookup failed: ${error.code} ${error.message}`);
  return data as PendingSignup | null;
}

export async function pendingByEmail(raw: unknown): Promise<PendingSignup | null> {
  const email = normaliseEmail(raw);
  return email ? find('email', email) : null;
}

export async function pendingById(id: unknown): Promise<PendingSignup | null> {
  return typeof id === 'string' && UUID_RE.test(id) ? find('id', id) : null;
}

/** For when the address turns out to have an account already, or got one. */
export async function dropPending(email: string): Promise<void> {
  const { error } = await supabase.from('pending_signups').delete().eq('email', normaliseEmail(email));
  if (error) console.error('[signup] could not remove a finished sign-up', error.code);
}

// Signs someone in right after their code was accepted, without asking for the
// password again. Made and used inside one request (app/api/register/confirm).
const key = () => new TextEncoder().encode(process.env.NEXTAUTH_SECRET ?? process.env.AUTH_SECRET);

export function newAccountToken(profileId: string): Promise<string> {
  return new SignJWT({ pid: profileId, purpose: 'new-account' })
    .setProtectedHeader({ alg: 'HS256' }).setIssuedAt().setExpirationTime('1m').sign(key());
}

export async function readNewAccountToken(token: string): Promise<string | null> {
  try {
    const { payload } = await jwtVerify(token, key());
    return payload.purpose === 'new-account' && typeof payload.pid === 'string' ? payload.pid : null;
  } catch {
    return null;
  }
}
