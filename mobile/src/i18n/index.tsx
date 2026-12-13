import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { I18nManager } from 'react-native';
import { getLocales } from 'expo-localization';
import * as SecureStore from 'expo-secure-store';
import { APP_STRINGS } from './app';
import en from './web/en.json';
import zh from './web/zh.json';
import ar from './web/ar.json';
import es from './web/es.json';
import fr from './web/fr.json';
import ja from './web/ja.json';
import ko from './web/ko.json';

// The app's languages are the website's seven. Screens that exist on the
// website (task list, quarterly update, UK property update, filing history)
// use the website's own strings, copied from ../messages by
// scripts/sync-messages.mjs; the rest are in ./app.ts.

export const LOCALES = ['en', 'zh', 'ar', 'es', 'fr', 'ja', 'ko'] as const;
export type Locale = typeof LOCALES[number];
export const LOCALE_NAMES: Record<Locale, string> = {
  en: 'English', zh: '中文', ar: 'العربية', es: 'Español', fr: 'Français', ja: '日本語', ko: '한국어',
};

type Tree = { [k: string]: string | Tree };
const WEB: Record<Locale, Tree> = { en, zh, ar, es, fr, ja, ko } as unknown as Record<Locale, Tree>;
const KEY = 'mtdbuddy.locale';

// The language in use, for code outside React (API error messages).
let current: Locale = 'en';
export function currentLocale(): Locale { return current; }

function deviceLocale(): Locale {
  for (const l of getLocales()) {
    const code = (l.languageCode ?? '').toLowerCase();
    if ((LOCALES as readonly string[]).includes(code)) return code as Locale;
  }
  return 'en';
}

/** BCP-47 tag for Intl. English is en-GB: these are UK tax dates. */
export function intlLocale(locale: Locale): string {
  return locale === 'en' ? 'en-GB' : locale;
}

function lookup(tree: Tree, path: string): string | undefined {
  let x: string | Tree | undefined = tree;
  for (const k of path.split('.')) {
    if (x == null || typeof x === 'string') return undefined;
    x = x[k];
  }
  return typeof x === 'string' ? x : undefined;
}

export type Vars = Record<string, string | number>;

// The subset of ICU message format the website's messages use: {name}
// placeholders and {n, plural, one {…} other {…}} with # for the number.
export function formatMessage(msg: string, vars: Vars | undefined, locale: Locale): string {
  let out = '';
  let i = 0;
  while (i < msg.length) {
    const ch = msg[i];
    if (ch !== '{') { out += ch; i++; continue; }
    const close = matching(msg, i);
    const inner = msg.slice(i + 1, close);
    i = close + 1;
    const m = /^\s*(\w+)\s*,\s*plural\s*,([\s\S]*)$/.exec(inner);
    if (!m) {
      const name = inner.trim();
      out += vars && name in vars ? String(vars[name]) : `{${name}}`;
      continue;
    }
    const n = Number(vars?.[m[1]] ?? 0);
    const options = pluralOptions(m[2]);
    let cat = 'other';
    try { cat = new Intl.PluralRules(intlLocale(locale)).select(n); } catch { cat = n === 1 ? 'one' : 'other'; }
    const chosen = options[`=${n}`] ?? options[cat] ?? options.other ?? '';
    out += formatMessage(chosen, vars, locale).replace(/#/g, String(n));
  }
  return out;
}

function matching(s: string, open: number): number {
  let depth = 0;
  for (let j = open; j < s.length; j++) {
    if (s[j] === '{') depth++;
    else if (s[j] === '}' && --depth === 0) return j;
  }
  return s.length - 1;
}

function pluralOptions(body: string): Record<string, string> {
  const opts: Record<string, string> = {};
  let i = 0;
  while (i < body.length) {
    const m = /^\s*(=?\w+)\s*\{/.exec(body.slice(i));
    if (!m) break;
    const open = i + m[0].length - 1;
    const close = matching(body, open);
    opts[m[1]] = body.slice(open + 1, close);
    i = close + 1;
  }
  return opts;
}

type Ctx = { locale: Locale; setLocale: (l: Locale) => void; ready: boolean };
const I18nCtx = createContext<Ctx>({ locale: 'en', setLocale: () => {}, ready: false });

export function I18nProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(deviceLocale());
  const [ready, setReady] = useState(false);
  useEffect(() => {
    SecureStore.getItemAsync(KEY)
      .then(v => { if (v && (LOCALES as readonly string[]).includes(v)) setLocaleState(v as Locale); })
      .finally(() => setReady(true));
  }, []);
  const setLocale = useCallback((l: Locale) => {
    setLocaleState(l);
    void SecureStore.setItemAsync(KEY, l);
    // Right-to-left layout for Arabic takes effect the next time the app starts.
    I18nManager.allowRTL(l === 'ar');
    I18nManager.forceRTL(l === 'ar');
  }, []);
  current = locale;
  const value = useMemo(() => ({ locale, setLocale, ready }), [locale, setLocale, ready]);
  return <I18nCtx.Provider value={value}>{children}</I18nCtx.Provider>;
}

export function useLocale(): Locale { return useContext(I18nCtx).locale; }
export function useI18n() { return useContext(I18nCtx); }

export type T = (key: string, vars?: Vars) => string;

/**
 * t() for one namespace. `ns` is a website namespace such as 'quarter' or
 * 'dashboard.tasks', or 'app' for the app's own strings. Missing keys fall
 * back to English, then to the key itself.
 */
export function useT(ns: string): T {
  const locale = useLocale();
  return useCallback((key: string, vars?: Vars) => translate(locale, ns, key, vars), [locale, ns]);
}

export function translate(locale: Locale, ns: string, key: string, vars?: Vars): string {
  const msg = ns === 'app'
    ? APP_STRINGS[locale]?.[key] ?? APP_STRINGS.en[key]
    : lookup(WEB[locale], `${ns}.${key}`) ?? lookup(WEB.en, `${ns}.${key}`);
  return msg === undefined ? key : formatMessage(msg, vars, locale);
}
