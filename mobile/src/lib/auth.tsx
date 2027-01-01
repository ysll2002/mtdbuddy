import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { api, ApiError, loadToken, saveToken, setUnauthorisedHandler, type User } from './api';
import { currentLocale } from '@/i18n';

/** A sign-up that waits for the code we emailed. `wait`: seconds until it can
 *  be sent again. */
export type Pending = { signupId: string; email: string; wait: number };

type AuthState = {
  ready: boolean;
  signedIn: boolean;
  /** Both answer false when the emailed code is needed first: show (auth)/confirm. */
  signIn: (email: string, password: string) => Promise<boolean>;
  register: (name: string, email: string, password: string) => Promise<boolean>;
  pending: Pending | null;
  confirm: (code: string) => Promise<void>;
  /** Answers with the seconds until the next one. */
  sendCodeAgain: () => Promise<number>;
  signOut: () => Promise<void>;
};

const Ctx = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [signedIn, setSignedIn] = useState(false);
  const [pending, setPending] = useState<Pending | null>(null);

  const signOut = useCallback(async () => { await saveToken(null); setSignedIn(false); }, []);

  useEffect(() => {
    setUnauthorisedHandler(() => { void signOut(); });
    loadToken().then(t => { setSignedIn(!!t); setReady(true); });
  }, [signOut]);

  const enter = useCallback(async (path: string, body: Record<string, string>) => {
    const r = await api<{ token: string; user: User }>(path, { method: 'POST', body: { ...body, locale: currentLocale() } });
    await saveToken(r.token);
    setSignedIn(true);
  }, []);

  const enterOrWait = useCallback(async (path: string, body: Record<string, string>) => {
    try {
      await enter(path, body);
      return true;
    } catch (e) {
      if (!(e instanceof ApiError) || e.code !== 'email_not_confirmed' || !e.data?.signupId) throw e;
      setPending({ signupId: e.data.signupId, email: e.data.email, wait: e.data.wait });
      return false;
    }
  }, [enter]);

  const value = useMemo<AuthState>(() => ({
    ready,
    signedIn,
    signIn: (email, password) => enterOrWait('/auth/login', { email, password }),
    register: (name, email, password) => enterOrWait('/auth/register', { name, email, password }),
    pending,
    confirm: code => enter('/auth/confirm', { signupId: pending?.signupId ?? '', code }),
    async sendCodeAgain() {
      const r = await api<{ wait: number }>('/auth/code', { method: 'POST', body: { signupId: pending?.signupId, locale: currentLocale() } });
      return r.wait;
    },
    signOut,
  }), [ready, signedIn, signOut, pending, enter, enterOrWait]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAuth() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useAuth outside AuthProvider');
  return v;
}
