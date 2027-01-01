import { createHmac, randomBytes, randomUUID, timingSafeEqual } from 'node:crypto';
import bcrypt from 'bcryptjs';
import { cookies } from 'next/headers';
import { after } from 'next/server';
import { getLocale } from 'next-intl/server';
import { createTranslator } from 'next-intl';
import { supabaseAdmin as supabase } from '@/lib/supabase-admin';
import { looksLikeEmail, normaliseEmail, profileByEmail } from '@/lib/account-email';
import { REGISTER_PATH, asAccountType, type AccountType } from '@/lib/account-type';
import { sendSignupCodeEmail, sendWelcomeEmail, type CodeEmail } from '@/lib/email';
import { track, EVENTS } from '@/lib/analytics';
import { CODE_LENGTH, cleanCode } from '@/lib/signup-code';
import { dropPending, pendingById, PENDING_COLUMNS, type PendingSignup } from '@/lib/pending-signup';
import { isRtl, isValidLocale } from '@/i18n/routing';

// Signing up with an email address (owner, 2027-01-01: nobody gets in before
// the address is confirmed).
//
//   requestSignup  checks what was typed, keeps it and emails a code
//   sendCode       emails it again
//   confirmSignup  the code is right: create the account
//
// Without the code there is no account, so nobody can open one on somebody
// else's address and wait for them to use it. The code only works together
// with the id of the sign-up, which stays in the browser (or app) that made
// it: the owner of the address cannot finish a stranger's sign-up by accident.
//
// Used by /api/register* and by the app's /api/mobile/v1/auth/*.

const CODE_MINUTES = 60;
const MAX_TRIES = 5;             // wrong codes before a new one is needed
const RESEND_SECONDS = 60;
const MAX_SENDS_A_DAY = 10;      // per address
const MAX_SIGNUPS_AN_HOUR = 10;  // not confirmed yet, per network
export const KEEP_DAYS = 7;
const DAY_MS = 86_400_000;

export const SIGNUP_COOKIE = 'et_signup';

const secret = () => {
  const s = process.env.NEXTAUTH_SECRET ?? process.env.AUTH_SECRET;
  if (!s) throw new Error('NEXTAUTH_SECRET must be set');
  return s;
};
const mac = (use: string, value: string) => createHmac('sha256', `mtdbuddy-${use}:${secret()}`).update(value).digest();
const iso = (ms: number) => new Date(ms).toISOString();

/** Worked out from a random salt, so the database never holds the code, and
 *  "send it again" can send the same one: whichever email is opened works. */
function codeFor(email: string, salt: string): string {
  const range = 9 * 10 ** (CODE_LENGTH - 1);
  return String(range / 9 + (mac('signup-code', `${email}:${salt}`).readUInt32BE(0) % range));
}

const isLive = (row: PendingSignup): boolean =>
  !!row.code_salt && !!row.code_expires_at && Date.parse(row.code_expires_at) > Date.now() && row.tries < MAX_TRIES;

const secondsToWait = (row: PendingSignup): number =>
  row.sent_at ? Math.max(0, RESEND_SECONDS - Math.floor((Date.now() - Date.parse(row.sent_at)) / 1000)) : 0;

/** wait: seconds until the code can be sent again. */
export type CodeSent = { ok: true; id: string; email: string; wait: number };
export type Refusal = { ok: false; code: string; status: number; message: string };

// Every refusal is recorded server-side with its code (register_failed), so a
// visitor who tries five times and gives up shows up in our own numbers with
// the reason. The browser's GA event carries the reason too, but GA drops
// event parameters that are not registered as custom dimensions, and Vercel's
// logs are gone within a day. No email address goes into the event.
function refuse(
  code: string, status: number, message: string,
  who: { accountType?: AccountType; anonId?: string | null; reason?: string } = {},
): Refusal {
  after(() => track({
    name:   EVENTS.registerFailed,
    anonId: who.anonId ?? null,
    path:   REGISTER_PATH[who.accountType ?? 'individual'],
    props:  { method: 'password', code, status, accountType: who.accountType ?? null, ...(who.reason ? { reason: who.reason.slice(0, 80) } : {}) },
  }));
  return { ok: false, code, status, message };
}

const FAILED = 'Registration failed. Please try again.';

/** The sign-up form, from the website or the app. */
export async function requestSignup(input: unknown, from: { ip: string | null; locale?: unknown }): Promise<CodeSent | Refusal> {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return refuse('bad_request', 400, FAILED);
  const f = input as Record<string, unknown>;
  // anonId is optional — it lets a completed registration be stitched back to
  // the anonymous page views that preceded it.
  const anonId = typeof f.anonId === 'string' ? f.anonId.slice(0, 64) : null;
  // Fixed at sign-up: /register makes an individual account, /agent/register an agent one.
  const accountType = asAccountType(f.accountType);
  const no = (code: string, status: number, message: string) => refuse(code, status, message, { accountType, anonId });

  try {
    // Agents give the name of their accounting firm.
    const firmName = typeof f.firmName === 'string' ? f.firmName.trim().replace(/\s+/g, ' ') : '';
    if (accountType === 'agent' && (firmName.length < 2 || firmName.length > 120)) {
      return no('missing_firm_name', 400, 'Enter your accounting firm\'s name.');
    }
    const email = normaliseEmail(f.email);
    if (!email || !f.password) return no('missing_fields', 400, 'Email and password are required');
    if (!looksLikeEmail(email)) return no('invalid_email', 400, 'Enter a valid email address.');
    if (typeof f.password !== 'string' || f.password.length < 8) {
      return no('pwd_too_short', 400, 'Password must be at least 8 characters');
    }
    if (await profileByEmail(email)) {
      return no('email_exists', 409, 'This email is already registered. Try logging in instead.');
    }

    const ipHash = from.ip ? mac('signup-ip', from.ip).toString('base64url').slice(0, 22) : null;
    if (ipHash) {
      const { count, error } = await supabase.from('pending_signups')
        .select('id', { count: 'exact', head: true })
        .eq('ip_hash', ipHash).neq('email', email).gte('created_at', iso(Date.now() - 3_600_000));
      if (error) throw new Error(`count failed: ${error.code} ${error.message}`);
      if ((count ?? 0) >= MAX_SIGNUPS_AN_HOUR) {
        return no('too_many_signups', 429, 'Too many sign-ups from your network. Try again in an hour, or continue with Google.');
      }
    }

    // The counters for codes already sent to this address are kept.
    const { data, error } = await supabase.from('pending_signups').upsert({
      id:            randomUUID(),
      email,
      name:          (typeof f.name === 'string' && f.name.trim().slice(0, 200)) || email.split('@')[0],
      password_hash: await bcrypt.hash(f.password, 12),
      account_type:  accountType,
      firm_name:     accountType === 'agent' ? firmName : null,
      anon_id:       anonId,
      ip_hash:       ipHash,
      created_at:    iso(Date.now()),
    }, { onConflict: 'email' }).select(PENDING_COLUMNS).single();
    if (error) throw new Error(`not stored: ${error.code} ${error.message}`);

    return await sendCode(data as unknown as PendingSignup, 'signup', from.locale);
  } catch (err) {
    // An unexpected throw used to surface as a bare 500 with no code.
    console.error('[signup] unexpected error', err instanceof Error ? err.message : err);
    return no('server_error', 500, FAILED);
  }
}

/** Vercel sets this header itself, so it cannot be faked there. */
export const clientIp = (req: Request): string | null => req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || null;

/** why: they just signed up, they logged in without having confirmed, or they
 *  pressed "send it again". */
export async function sendCode(row: PendingSignup, why: 'signup' | 'login' | 'again', locale?: unknown): Promise<CodeSent | Refusal> {
  const now = Date.now();
  const live = isLive(row);
  const waiting = (wait: number): CodeSent => ({ ok: true, id: row.id, email: row.email, wait });
  if (live && secondsToWait(row) > 0) return waiting(secondsToWait(row));

  const who = { accountType: row.account_type, anonId: row.anon_id };
  const sameDay = !!row.sends_since && now - Date.parse(row.sends_since) < DAY_MS;
  const sends = sameDay ? row.sends : 0;
  if (sends >= MAX_SENDS_A_DAY) {
    // The last code may still work, and then they can go on and type it.
    return live && why !== 'again' ? waiting(RESEND_SECONDS) : refuse(
      'too_many_codes', 429, 'We have sent this address several codes today. Try again tomorrow, or continue with Google.', who,
    );
  }

  // Claimed before sending, so two requests at once send one email.
  const salt = live ? row.code_salt! : randomBytes(16).toString('base64url');
  const claim = await supabase.from('pending_signups').update({
    code_salt:       salt,
    code_expires_at: iso(now + CODE_MINUTES * 60_000),
    tries:           live ? row.tries : 0,
    sent_at:         iso(now),
    sends:           sends + 1,
    sends_since:     sameDay ? row.sends_since : iso(now),
  }).eq('id', row.id).eq('sends', row.sends).select('id');
  if (claim.error) throw new Error(`code not stored: ${claim.error.code} ${claim.error.message}`);
  if (!claim.data.length) return waiting(RESEND_SECONDS);

  try {
    const { usedToday } = await sendSignupCodeEmail(row.email, await emailText(codeFor(row.email, salt), locale));
    after(() => track({
      name: why === 'signup' ? EVENTS.signupCodeSent : EVENTS.signupCodeResent,
      anonId: row.anon_id,
      path: REGISTER_PATH[row.account_type],
      props: { accountType: row.account_type, ...(usedToday === null ? {} : { emails_used_today: usedToday }) },
    }));
    return waiting(RESEND_SECONDS);
  } catch (err) {
    const reason = err instanceof Error ? err.message : String(err);
    console.error('[signup] code not sent', reason);
    // It never left, so it does not count and can be tried again at once.
    await supabase.from('pending_signups').update({ sent_at: null, sends }).eq('id', row.id);
    return refuse('code_not_sent', 502, 'We could not send the email. Try again in a few minutes, or continue with Google.', { ...who, reason });
  }
}

export type NewAccount = { ok: true; id: string; email: string; name: string | null; accountType: AccountType };

export async function confirmSignup(id: unknown, typed: unknown): Promise<NewAccount | Refusal> {
  const row = await pendingById(id);
  if (!row) return { ok: false, code: 'start_again', status: 404, message: 'This sign-up has ended. Please fill in the form again.' };
  const who = { accountType: row.account_type, anonId: row.anon_id };
  const wrong = 'That code is not right. Check the newest email from us and try again.';
  const exhausted = () => refuse('too_many_tries', 429, 'Too many wrong codes. Send a new one.', who);
  const exists = async () => {
    await dropPending(row.email);
    return refuse('email_exists', 409, 'This email is already registered. Try logging in instead.', who);
  };

  const code = cleanCode(typed);
  if (code.length !== CODE_LENGTH) return { ok: false, code: 'wrong_code', status: 400, message: wrong };
  if (row.tries >= MAX_TRIES) return exhausted();
  if (!isLive(row)) return refuse('code_expired', 410, 'That code has expired. Send a new one.', who);

  // The try is counted before the code is compared, so guesses sent at the
  // same moment cannot share one.
  const claim = await supabase.from('pending_signups')
    .update({ tries: row.tries + 1 }).eq('id', row.id).eq('tries', row.tries).select('id');
  if (claim.error) throw new Error(`try not counted: ${claim.error.code} ${claim.error.message}`);
  if (!claim.data.length) return { ok: false, code: 'busy', status: 409, message: 'Please try again.' };
  if (!timingSafeEqual(Buffer.from(code), Buffer.from(codeFor(row.email, row.code_salt!)))) {
    return row.tries + 1 >= MAX_TRIES ? exhausted() : refuse('wrong_code', 400, wrong, who);
  }

  // They may have continued with Google in the meantime.
  if (await profileByEmail(row.email)) return exists();
  const { data: profile, error } = await supabase.from('profiles').insert({
    name:              row.name,
    email:             row.email,
    password_hash:     row.password_hash,
    account_type:      row.account_type,
    firm_name:         row.firm_name,
    email_verified_at: iso(Date.now()),
  }).select('id').single();
  if (error?.code === '23505') return exists();
  if (error) {
    console.error('[signup] account not created', { code: error.code, message: error.message });
    return refuse(error.code || 'db_error', 500, FAILED, who);
  }
  await dropPending(row.email);

  after(() => sendWelcomeEmail(row.email, row.name, row.account_type).catch(err => {
    console.error('[signup] welcome email not sent', err instanceof Error ? err.message : err);
  }));
  // Recorded server-side rather than from the browser: this is the conversion
  // event the whole funnel is measured against, and a client beacon would be
  // lost to ad-blockers on a meaningful share of visitors.
  after(() => track({
    name: EVENTS.registerCompleted, userId: profile.id, anonId: row.anon_id, path: REGISTER_PATH[row.account_type],
    props: { method: 'password', accountType: row.account_type },
  }));
  return { ok: true, id: profile.id, email: row.email, name: row.name, accountType: row.account_type };
}

// ─── The browser's side: which sign-up is waiting for its code ───────────────

export async function rememberSignup(id: string): Promise<void> {
  (await cookies()).set(SIGNUP_COOKIE, id, {
    path: '/', maxAge: KEEP_DAYS * 86_400, httpOnly: true, secure: true, sameSite: 'lax',
  });
}

export async function forgetSignup(): Promise<void> {
  (await cookies()).delete(SIGNUP_COOKIE);
}

export async function signupId(): Promise<string | undefined> {
  return (await cookies()).get(SIGNUP_COOKIE)?.value;
}

export type Waiting = { email: string; wait: number; live: boolean };

/** For the sign-up page, so a reloaded tab still asks for the code. Only on the
 *  page for the same kind of account: someone who picked the wrong one and
 *  opens the other page gets that form. */
export async function waitingSignup(accountType: AccountType): Promise<Waiting | null> {
  const id = await signupId();
  try {
    const row = await pendingById(id);
    if (row?.account_type !== accountType) return null;
    return { email: row.email, wait: isLive(row) ? secondsToWait(row) : 0, live: isLive(row) };
  } catch (err) {
    console.error('[signup] waiting sign-up not read', err instanceof Error ? err.message : err);
    return null;
  }
}

/** Daily cron. */
export async function deleteOldSignups(): Promise<{ deleted: number }> {
  const { data, error } = await supabase.from('pending_signups')
    .delete().lt('created_at', iso(Date.now() - KEEP_DAYS * DAY_MS)).select('id');
  if (error) throw new Error(`${error.code} ${error.message}`);
  return { deleted: data.length };
}

// ─── The email, in the language of the page (or of the app) ──────────────────

async function emailText(code: string, wanted: unknown): Promise<CodeEmail> {
  const lang = typeof wanted === 'string' && isValidLocale(wanted) ? wanted : await getLocale();
  const t = createTranslator({
    locale: lang, messages: (await import(`@/messages/${lang}.json`)).default, namespace: 'auth.codeEmail',
  }) as (key: string, values?: Record<string, string>) => string;
  return {
    lang, rtl: isRtl(lang), code,
    subject: t('subject', { code }), title: t('title'), intro: t('intro'), hours: t('hours'), closed: t('closed'), ignore: t('ignore'),
  };
}
