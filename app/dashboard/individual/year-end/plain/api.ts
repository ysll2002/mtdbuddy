'use client';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { hmrcFetch } from '@/lib/hmrc-client';
import { countryList, countryNames } from '@/lib/countries';
import type { Endpoint } from '@/lib/hmrc-eoy/catalog';
import type { Field, Topic } from './topics';

// Shared plumbing for the plain year-end screens. Every call goes through
// /api/hmrc/eoy, the same route as the full workspace, so the NINO, agent
// access and production approvals are checked in one place.

export type CallOut = { ok: boolean; status: number; body: unknown; error?: string };
export type CatEndpoint = Endpoint & { allowed: boolean };
type Catalog = { who: { businessId: string | null }; sandbox: boolean; endpoints: CatEndpoint[] };

const catalogs = new Map<string, Promise<Catalog>>();

/** The endpoint catalog (with request schemas and whether each is allowed here), fetched once per page. */
export function useCatalog(qs: string) {
  const [cat, setCat] = useState<Catalog | null>(null);
  const [err, setErr] = useState('');
  useEffect(() => {
    let p = catalogs.get(qs);
    if (!p) {
      p = hmrcFetch(`/api/hmrc/eoy${qs}`).then(async r => {
        const d = await r.json();
        if (!r.ok) throw new Error(d.error ?? `Request failed (${r.status})`);
        return d as Catalog;
      });
      catalogs.set(qs, p);
      p.catch(() => catalogs.delete(qs));
    }
    p.then(setCat).catch(e => setErr(e instanceof Error ? e.message : String(e)));
  }, [qs]);
  return { cat, err };
}

export function useCall(qs: string, taxYear: string) {
  return useCallback(async (endpoint: string, params: Record<string, string> = {}, body?: unknown, query?: Record<string, string>): Promise<CallOut> => {
    try {
      // HMRC limits how fast software may call it (429): wait and try again.
      for (let attempt = 0; ; attempt++) {
        const r = await hmrcFetch(`/api/hmrc/eoy${qs}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ endpoint, params: { taxYear, ...params }, body, query }),
        });
        const d = await r.json().catch(() => ({ error: `Unexpected response (${r.status})` }));
        if (d.status === 429 && attempt < 4) { await new Promise(res => setTimeout(res, 800 * (attempt + 1) + Math.random() * 600)); continue; }
        if (d.error && d.status === undefined) return { ok: false, status: r.status, body: null, error: d.error };
        return { ok: !!d.ok, status: d.status, body: d.body };
      }
    } catch (err) {
      return { ok: false, status: 0, body: null, error: err instanceof Error ? err.message : String(err) };
    }
  }, [qs, taxYear]);
}

type HmrcError = { message?: string; paths?: string[] };

/** HMRC's error answer as one readable line. `boxName` turns one of HMRC's
 *  paths into the label of the box it is about, so the message says which. */
export function errorText(r: CallOut, boxName?: (path: string) => string | undefined): string {
  if (r.error) return r.error;
  const b = r.body as (HmrcError & { errors?: HmrcError[] }) | null;
  const line = (e: HmrcError) => {
    const boxes = [...new Set((e.paths ?? []).map(p => boxName?.(p)).filter(Boolean))];
    return boxes.length ? `${boxes.join(', ')}: ${e.message}` : e.message;
  };
  const msgs = (b?.errors?.length ? b.errors : b ? [b] : []).filter(e => e.message).map(line);
  return msgs.length ? `HMRC said: ${msgs.join(' ')}` : `HMRC did not accept this (status ${r.status}).`;
}

/** HMRC answers "nothing held" as 404 (MATTER_NOT_FOUND / NOT_FOUND). */
export const isNotFound = (r: CallOut) => r.status === 404;

/** The tax year has ended (HMRC only takes most year-end data after 5 April). */
export function yearEnded(taxYear: string) {
  return new Date() >= new Date(`${Number(taxYear.slice(0, 4)) + 1}-04-06T00:00:00Z`);
}

export const gbp = (n: number) => n.toLocaleString('en-GB', { style: 'currency', currency: 'GBP' });

export const ui = {
  card: { padding: '1rem', borderRadius: '1rem', backgroundColor: '#FDFCF8', border: '1px solid #DDD5C8' },
  input: { width: '100%', height: '2.5rem', padding: '0.45rem 0.65rem', borderRadius: '0.5rem', border: '1px solid #B8AE9F', backgroundColor: '#FDFCF8', fontSize: '0.875rem', color: '#1C1208' },
  lbl: { display: 'block', fontSize: '0.78rem', fontWeight: 600, color: '#1C1208', marginBottom: '0.25rem' },
  hint: { display: 'block', fontSize: '0.72rem', color: '#6B6256', marginBottom: '0.3rem', lineHeight: 1.4 },
  primaryBtn: { padding: '0.5rem 1.1rem', borderRadius: '2rem', border: 'none', backgroundColor: '#A04E1C', color: '#FDFCF8', fontWeight: 600, fontSize: '0.825rem', cursor: 'pointer' },
  secondaryBtn: { padding: '0.45rem 0.95rem', borderRadius: '2rem', border: '1px solid #DDD5C8', backgroundColor: '#F0EBE1', color: '#1C1208', fontWeight: 500, fontSize: '0.78rem', cursor: 'pointer' },
  linkBtn: { background: 'none', border: 'none', padding: 0, fontSize: '0.78rem', fontWeight: 600, color: '#6B6256', textDecoration: 'underline', cursor: 'pointer' },
  note: { backgroundColor: '#F5EDDC', color: '#7A4A1E' },
} as const;

export function money(v: string): number | null {
  const n = Number(v.replace(/[£,\s]/g, ''));
  return v.trim() !== '' && Number.isFinite(n) ? Math.round(n * 100) / 100 : null;
}

/** Countries by name in the page language: one name from its code, and the whole list in order. */
export function useCountries() {
  const locale = useLocale();
  return useMemo(() => ({ name: countryNames(locale), list: countryList(locale) }), [locale]);
}

// A field's message key: its path without the UK property prefix (so UK and
// foreign property share wording), with dots as underscores.
const fieldKey = (path: string) => path.replace(/^ukProperty\./, '').replace(/\./g, '_');

/** A plain topic's words in the page language (messages yePlain.<topic>.*), English from topics.ts as the fallback. */
export function useTopicText(topic: Topic) {
  const t = useTranslations('yePlain');
  return useMemo(() => {
    const get = (k: string, en: string) => (t.has(`${topic.key}.${k}`) ? t(`${topic.key}.${k}`) : en);
    return {
      intro: topic.intro && get('intro', topic.intro),
      noBusiness: topic.noBusiness && get('noBusiness', topic.noBusiness),
      item: topic.list ? get(`item_${topic.list.item}`, topic.list.item) : '',
      add: topic.list ? get(`add_${topic.list.item}`, topic.list.add) : '',
      label: (f: Field) => get(fieldKey(f.path), f.label),
      hint: (f: Field) => f.hint && get(`${fieldKey(f.path)}_hint`, f.hint),
      option: (f: Field, v: string, en: string) => get(`${fieldKey(f.path)}_opt_${v}`, en),
    };
  }, [t, topic]);
}
