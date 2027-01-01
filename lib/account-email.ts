import { supabaseAdmin as supabase } from '@/lib/supabase-admin';

// One person, one account, however they type their address. Accounts used to
// be looked up by the exact text, so "Jo@…" and "jo@…" were two accounts: the
// other spelling could not log in, could sign up again, and a password reset
// answered "ok" without changing anything (full-site test, 2027-01-01).
// New accounts are stored in lower case. Older ones may still have capitals,
// so look an account up here, never with .eq('email', …).

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function normaliseEmail(raw: unknown): string {
  return typeof raw === 'string' ? raw.trim().toLowerCase() : '';
}

export function looksLikeEmail(email: string): boolean {
  return email.length <= 254 && EMAIL_RE.test(email);
}

/** For .ilike(): this address and no other. "_" is common in addresses and
 *  stands for any character in a pattern. */
export function likeExactly(email: string): string {
  return email.replace(/[\\%_]/g, '\\$&');
}

type Account = { id: string; email: string };

/** The account with this address, whatever its capitals. Throws when the
 *  lookup itself fails, so a database error is never read as "no account". */
export async function profileByEmail<T extends Account = Account>(raw: unknown, columns = ''): Promise<T | null> {
  const email = normaliseEmail(raw);
  if (!email) return null;
  const { data, error } = await supabase
    .from('profiles')
    .select(columns ? `id, email, ${columns}` : 'id, email')
    .ilike('email', likeExactly(email))
    .order('created_at', { ascending: true })
    .limit(50);
  if (error) throw new Error(`account lookup failed: ${error.code} ${error.message}`);
  // PostgREST also reads "*" as a wildcard, so compare the address itself.
  const found = ((data ?? []) as unknown as T[]).filter(p => normaliseEmail(p.email) === email);
  return found.find(p => p.email === String(raw).trim()) ?? found[0] ?? null;
}
