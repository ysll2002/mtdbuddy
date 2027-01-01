import { AsyncLocalStorage } from 'node:async_hooks';
import { createHmac, timingSafeEqual } from 'node:crypto';
import { auth } from '@/auth';
import { supabaseAdmin as supabase } from '@/lib/supabase-admin';
import { IS_HMRC_PRODUCTION } from '@/lib/hmrc-env';
import { EMAIL_NOT_CONFIRMED } from '@/lib/account-type';

// Signed-in user for the native mobile app (mobile/).
//
// The website signs people in with a NextAuth cookie. The app can't use that,
// so it gets a bearer token from /api/mobile/v1/auth/login and sends it as
// `Authorization: Bearer <token>`. The /api/mobile/v1 routes verify the token
// and then run the *same* route handlers the website uses, inside
// runAsMobile(). Those handlers call currentSession() instead of auth(), so
// they see the app user exactly as they would see a cookie session, and the
// records / quarterly-update logic exists only once.
//
// The context also carries the device data the app collected, because a
// request from an installed app is HMRC connection method
// MOBILE_APP_VIA_SERVER, not WEB_APP_VIA_SERVER: lib/hmrc.ts fraudHeaders()
// builds the mobile header set when it finds a mobile context.

export type MobileDevice = {
  deviceId: string;
  osFamily: string;        // iOS | Android
  osVersion: string;
  manufacturer: string;
  model: string;
  screens: { width: number; height: number; scale: number; colourDepth: number }[];
  window: { width: number; height: number };
  timezone: string;        // UTC±hh:mm
  localIps: string[];
  localIpsTimestamp: string;
  appVersion: string;
};

export type MobileContext = {
  userId: string;
  email: string;
  device: MobileDevice | null;
  publicIp: string;
  publicIpTimestamp: string;
};

export type SessionLike = {
  user: { profileId: string; accountType: 'individual' | 'agent'; email: string | null };
} | null;

const store = new AsyncLocalStorage<MobileContext>();

export function mobileContext(): MobileContext | null {
  return store.getStore() ?? null;
}

export function runAsMobile<T>(ctx: MobileContext, fn: () => Promise<T>): Promise<T> {
  return store.run(ctx, fn);
}

// Drop-in replacement for `await auth()` in routes the app shares with the web.
export async function currentSession(): Promise<SessionLike> {
  const m = store.getStore();
  if (m) return { user: { profileId: m.userId, accountType: 'individual', email: m.email } };
  const s = await auth();
  const id = s?.user?.profileId;
  if (!id) return null;
  return {
    user: {
      profileId: id,
      accountType: s.user.accountType === 'agent' ? 'agent' : 'individual',
      email: s.user.email ?? null,
    },
  };
}

// ─── Tokens ──────────────────────────────────────────────────────────────────
// Stateless HMAC-signed tokens: `<base64url(payload)>.<base64url(sig)>`.
// Every request re-checks that the profile still exists and is an individual
// account, so a deleted account's token stops working. So does one from before
// the address was confirmed, as on the website (jwt() in auth.ts). There is no
// server-side revocation list yet; sign-out deletes the token on the device.

const TOKEN_DAYS = 90;

function secret(): string {
  const s = process.env.MOBILE_TOKEN_SECRET || process.env.AUTH_SECRET || process.env.NEXTAUTH_SECRET;
  if (!s) throw new Error('MOBILE_TOKEN_SECRET (or AUTH_SECRET) must be set');
  return s;
}

function sign(data: string): string {
  return createHmac('sha256', `mtdbuddy-mobile-token:${secret()}`).update(data).digest('base64url');
}

export function issueMobileToken(userId: string): { token: string; expiresAt: string } {
  const now = Math.floor(Date.now() / 1000);
  const exp = now + TOKEN_DAYS * 86400;
  const payload = Buffer.from(JSON.stringify({ v: 1, sub: userId, iat: now, exp })).toString('base64url');
  return { token: `${payload}.${sign(payload)}`, expiresAt: new Date(exp * 1000).toISOString() };
}

export function verifyMobileToken(token: string): { userId: string; issuedBy: number } | null {
  const [payload, sig] = token.split('.');
  if (!payload || !sig) return null;
  const expected = Buffer.from(sign(payload));
  const got = Buffer.from(sig);
  if (expected.length !== got.length || !timingSafeEqual(expected, got)) return null;
  try {
    const p = JSON.parse(Buffer.from(payload, 'base64url').toString()) as { v: number; sub: string; iat: number; exp: number };
    if (p.v !== 1 || typeof p.sub !== 'string' || p.exp * 1000 < Date.now()) return null;
    return { userId: p.sub, issuedBy: (p.iat + 1) * 1000 }; // iat is in whole seconds
  } catch {
    return null;
  }
}

// A short-lived signed value for the HMRC OAuth `state` parameter, so the
// callback (opened in the system browser, which has no app token) knows which
// app user is connecting.
export function signHmrcState(userId: string): string {
  const exp = Math.floor(Date.now() / 1000) + 15 * 60;
  const payload = Buffer.from(JSON.stringify({ sub: userId, exp })).toString('base64url');
  return `mobile.${payload}.${sign(`state:${payload}`)}`;
}

export function verifyHmrcState(state: string): string | null {
  const [prefix, payload, sig] = state.split('.');
  if (prefix !== 'mobile' || !payload || !sig) return null;
  const expected = Buffer.from(sign(`state:${payload}`));
  const got = Buffer.from(sig);
  if (expected.length !== got.length || !timingSafeEqual(expected, got)) return null;
  try {
    const p = JSON.parse(Buffer.from(payload, 'base64url').toString()) as { sub: string; exp: number };
    return p.exp * 1000 >= Date.now() ? p.sub : null;
  } catch {
    return null;
  }
}

// ─── Request handling ────────────────────────────────────────────────────────

function parseDevice(raw: string | null): MobileDevice | null {
  if (!raw) return null;
  try {
    const d = JSON.parse(decodeURIComponent(raw)) as Partial<MobileDevice>;
    if (!d || typeof d.deviceId !== 'string') return null;
    return {
      deviceId: d.deviceId,
      osFamily: String(d.osFamily ?? ''),
      osVersion: String(d.osVersion ?? ''),
      manufacturer: String(d.manufacturer ?? ''),
      model: String(d.model ?? ''),
      screens: Array.isArray(d.screens) ? d.screens : [],
      window: d.window ?? { width: 0, height: 0 },
      timezone: String(d.timezone ?? ''),
      localIps: Array.isArray(d.localIps) ? d.localIps.map(String) : [],
      localIpsTimestamp: String(d.localIpsTimestamp ?? ''),
      appVersion: String(d.appVersion ?? ''),
    };
  } catch {
    return null;
  }
}

export function mobileError(code: string, status: number, message?: string) {
  return Response.json({ error: message ?? code, code }, { status });
}

/** They signed up; the code we emailed is still to be typed in. App versions
 *  before 1.2.0 have no screen for it and show the message, so it says how to
 *  finish on the website. */
export function codeNeeded(s: { id: string; email: string; wait: number }) {
  return Response.json({
    code: EMAIL_NOT_CONFIRMED, signupId: s.id, email: s.email, wait: s.wait,
    error: `We have emailed a 6-digit code to ${s.email}. To finish, open mtdbuddy.com in your browser, log in with this email and password, and type in the code. Then sign in here.`,
  }, { status: 403 });
}

// Verify the bearer token, then run `fn` as that user. Returns 401 for a
// missing, bad or expired token, or an account that no longer exists.
export async function withMobileUser(req: Request, fn: (ctx: MobileContext) => Promise<Response>): Promise<Response> {
  const header = req.headers.get('authorization') ?? '';
  const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
  const signedIn = token ? verifyMobileToken(token) : null;
  if (!signedIn) return mobileError('unauthorised', 401);
  const { userId, issuedBy } = signedIn;

  const { data: profile, error } = await supabase
    .from('profiles')
    .select('id, email, account_type, email_verified_at')
    .eq('id', userId)
    .maybeSingle();
  // A failed lookup says nothing about the account. A 401 here signs the app out.
  if (error) return mobileError('server_error', 503, 'We could not reach your account just now. Please try again in a moment.');
  if (!profile) return mobileError('unauthorised', 401);
  if (profile.email_verified_at && issuedBy < Date.parse(profile.email_verified_at)) return mobileError('unauthorised', 401);
  if (profile.account_type === 'agent') return mobileError('agent_account', 403, 'The app is for individual accounts. Agents can use mtdbuddy.com.');

  const forwarded = req.headers.get('x-forwarded-for') ?? '';
  const ctx: MobileContext = {
    userId,
    email: profile.email ?? '',
    device: parseDevice(req.headers.get('x-mtdbuddy-device')),
    publicIp: forwarded.split(',')[0]?.trim() ?? '',
    publicIpTimestamp: new Date().toISOString(),
  };
  return runAsMobile(ctx, () => fn(ctx));
}

// Calls to HMRC from the app use a different fraud-prevention connection
// method (MOBILE_APP_VIA_SERVER). Until HMRC's Software Developer Support
// Team has confirmed that header set for production, the app may only call
// HMRC's sandbox; production HMRC calls from the app stay switched off unless
// MOBILE_HMRC_ENABLED=1.
export function mobileHmrcAllowed(): boolean {
  return !IS_HMRC_PRODUCTION || process.env.MOBILE_HMRC_ENABLED === '1';
}
