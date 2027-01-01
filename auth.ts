import NextAuth, { CredentialsSignin } from 'next-auth';
import Google from 'next-auth/providers/google';
import Credentials from 'next-auth/providers/credentials';
import bcrypt from 'bcryptjs';
import { cookies } from 'next/headers';
import { supabaseAdmin as supabase } from '@/lib/supabase-admin';
import { track, EVENTS } from '@/lib/analytics';
import { NEW_SIGNUP_COOKIE } from '@/lib/signup-beacon';
import { normaliseEmail, profileByEmail } from '@/lib/account-email';
import { dropPending, pendingByEmail, readNewAccountToken } from '@/lib/pending-signup';
import {
  ACCOUNT_TYPE_COOKIE, EMAIL_NOT_CONFIRMED, LOGIN_PATH, WRONG_TYPE_ERROR, asAccountType, type AccountType,
} from '@/lib/account-type';

// Allow NextAuth to infer the URL from request headers on Vercel Preview deployments
if (process.env.VERCEL_URL && !process.env.NEXTAUTH_URL) {
  process.env.NEXTAUTH_URL = `https://${process.env.VERCEL_URL}`;
}

// The password is right but the sign-in page has something to say first:
//   WRONG_TYPE_ERROR     individual and agent accounts are separate
//                        (lib/account-type.ts); use the other sign-in
//   EMAIL_NOT_CONFIRMED  they signed up and never typed in the code we sent
class Refused extends CredentialsSignin {
  constructor(code: string) { super(); this.code = code; }
}

type TypedProfile = { id: string; email: string; account_type: string | null; email_verified_at: string | null };
type LoginProfile = TypedProfile & { name: string | null; avatar_url: string | null; password_hash: string | null };
const TYPED = 'account_type, email_verified_at';
const LOGIN = `name, avatar_url, password_hash, ${TYPED}`;

const asUser = (p: LoginProfile) => ({ id: p.id, email: p.email, name: p.name, image: p.avatar_url });

/** Which entry the person came through, from the cookie the sign-in page sets. */
async function intendedType(): Promise<AccountType | null> {
  try {
    const v = (await cookies()).get(ACCOUNT_TYPE_COOKIE)?.value;
    return v === 'agent' || v === 'individual' ? v : null;
  } catch {
    return null;
  }
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  secret: process.env.NEXTAUTH_SECRET ?? process.env.AUTH_SECRET,
  providers: [
    Google({
      clientId: process.env.AUTH_GOOGLE_ID!,
      clientSecret: process.env.AUTH_GOOGLE_SECRET!,
    }),
    Credentials({
      credentials: {
        email:       { label: 'Email',    type: 'email' },
        password:    { label: 'Password', type: 'password' },
        accountType: { label: 'Account type', type: 'text' },
        newAccount:  { label: 'New account', type: 'text' },
      },
      async authorize(credentials) {
        // Straight after the sign-up code was accepted (app/api/register/confirm).
        if (typeof credentials?.newAccount === 'string') {
          const id = await readNewAccountToken(credentials.newAccount);
          if (!id) return null;
          const { data } = await supabase.from('profiles').select(`id, email, ${LOGIN}`).eq('id', id).maybeSingle();
          return data ? asUser(data as unknown as LoginProfile) : null;
        }
        if (!credentials?.email || !credentials?.password) return null;

        const profile = await profileByEmail<LoginProfile>(credentials.email, LOGIN);
        const account = profile ?? await pendingByEmail(credentials.email);
        if (!account?.password_hash) return null;

        const valid = await bcrypt.compare(credentials.password as string, account.password_hash);
        if (!valid) return null;

        // Checked only after the password, so the error cannot be used to
        // find out what kind of account an email has.
        const wanted = asAccountType(credentials.accountType);
        if (asAccountType(account.account_type) !== wanted) throw new Refused(WRONG_TYPE_ERROR[wanted]);
        if (!profile) throw new Refused(EMAIL_NOT_CONFIRMED);

        return asUser(profile);
      },
    }),
  ],
  pages: { signIn: '/login' },
  callbacks: {
    async signIn({ user, account, profile: google }) {
      if (account?.provider === 'google' && user.email) {
        const wanted = await intendedType();
        if (google?.email_verified === false) return `${LOGIN_PATH[wanted ?? 'individual']}?error=google_email_not_verified`;
        const existing = await profileByEmail<TypedProfile>(user.email, TYPED);

        if (!existing) {
          const accountType = wanted ?? 'individual';
          const { data: created, error } = await supabase.from('profiles').insert({
            email: normaliseEmail(user.email),
            name:  user.name,
            avatar_url: user.image,
            account_type: accountType,
            email_verified_at: new Date().toISOString(),
          }).select('id').single();
          // A Google sign-up is a registration too. It used to create the
          // profile without any event, so these sign-ups were missing from
          // the funnel in /api/admin/daily-metrics and from GA.
          const path = accountType === 'agent' ? '/agent/register' : '/register';
          if (error) {
            console.error('[auth] google sign-up insert failed', { code: error.code, message: error.message });
            await track({ name: EVENTS.registerFailed, path, props: { method: 'google', code: error.code || 'db_error', accountType } });
          } else {
            await dropPending(user.email); // they had started with a password
            await track({ name: EVENTS.registerCompleted, userId: created?.id ?? null, path, props: { method: 'google', accountType } });
            // Read once by components/SignupBeacon.tsx on the dashboard, which
            // sends GA its register_success; GA never sees the server.
            try {
              (await cookies()).set(NEW_SIGNUP_COOKIE, 'google', { path: '/', maxAge: 600, sameSite: 'lax', secure: true, httpOnly: false });
            } catch { /* not settable here: GA misses this one, our own event has it */ }
          }
        } else if (wanted && asAccountType(existing.account_type) !== wanted) {
          return `${LOGIN_PATH[wanted]}?error=${WRONG_TYPE_ERROR[wanted]}`;
        } else if (!existing.email_verified_at) {
          // An account from before sign-up codes (2027-01-01). Google has just
          // shown who owns the address; nobody ever showed that the password
          // is theirs. So the password goes, and jwt() below ends sign-ins
          // from before this moment. "Forgot password" sets a new one.
          const { error } = await supabase.from('profiles')
            .update({ email_verified_at: new Date().toISOString(), password_hash: null })
            .eq('id', existing.id).is('email_verified_at', null);
          if (error) console.error('[auth] address not marked as confirmed', { code: error.code, message: error.message });
        }
      }
      return true;
    },
    async jwt({ token, user }) {
      if (user?.email) {
        const profile = await profileByEmail<TypedProfile>(user.email, TYPED);
        token.profileId = profile?.id;
        token.accountType = asAccountType(profile?.account_type);
        token.signedInAt = Date.now();
        token.emailVerified = !!profile?.email_verified_at;
        return token;
      }
      // A session from before signedInAt existed counts from when it was last
      // renewed (iat is in whole seconds, so to the end of that second).
      token.signedInAt ??= ((token.iat ?? 0) + 1) * 1000;
      if (token.profileId && (!token.accountType || !token.emailVerified)) {
        // Only accounts whose address was never confirmed get here each time;
        // others once, for sessions from before these fields existed.
        const { data: profile } = await supabase
          .from('profiles')
          .select(TYPED)
          .eq('id', token.profileId as string)
          .maybeSingle<Pick<TypedProfile, 'account_type' | 'email_verified_at'>>();
        if (!profile) return token;
        token.accountType ??= asAccountType(profile.account_type);
        if (profile.email_verified_at) {
          // Confirmed after this sign-in, by Google or a reset link: whoever
          // signed in before that has to do it again.
          if ((token.signedInAt as number) < Date.parse(profile.email_verified_at)) return null;
          token.emailVerified = true;
        }
      }
      return token;
    },
    async session({ session, token }) {
      session.user.profileId = token.profileId as string;
      session.user.accountType = asAccountType(token.accountType);
      return session;
    },
    async redirect({ url, baseUrl }) {
      if (url.includes('/actions')) return `${baseUrl}/dashboard`;
      if (url.startsWith('/')) return `${baseUrl}${url}`;
      if (url.startsWith(baseUrl)) return url;
      return `${baseUrl}/dashboard`;
    },
  },
});
