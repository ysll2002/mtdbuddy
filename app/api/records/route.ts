import { NextRequest, NextResponse } from 'next/server';
import { createHash } from 'crypto';
import { currentSession } from '@/lib/mobile-session';
import { supabaseAdmin as supabase } from '@/lib/supabase-admin';
import { AgentError } from '@/lib/agent';
import { recordsOwner, ownerFilter } from '@/lib/records-owner';
import { savedSelfEmployments } from '@/lib/hmrc-business';
import { BUSINESS_ID } from '@/lib/self-employments';
import { filedPeriods, inFiledPeriod } from '@/lib/records-lock';
import {
  RECORD_CATEGORIES, EXPENSE_BUCKET_KEYS, INCOME_SOURCE_KEYS, PROPERTY_BUCKET_KEYS,
  type RecordCategory, type ExpenseBucket, type IncomeSource, type PropertyBucket,
} from '@/lib/records';
import { isRealDate, latestRecordDate } from '@/lib/period';
import { allRows } from '@/lib/all-rows';

// The customer's business records (see lib/records.ts).
//   GET    ?start=YYYY-MM-DD&end=YYYY-MM-DD   list records in a period
//   POST   { records: [...], source }         add records (manual or CSV import)
//   PATCH  { ids, category?, expenseBucket?, incomeSource?, propertyBucket?, propertyId?, businessId? }  re-categorise
//   DELETE { ids }                            delete
// Filed records and dates are protected by lib/records-lock.ts. The response
// marks locked records, and writes check both the API and database rules.
// Every method takes ?clientId= to work on an agent client's records instead
// of the user's own.

const MAX_BATCH = 2000;
// ids go into the PostgREST query string, so keep each call well under URL limits.
const MAX_IDS = 200;
const COLUMNS = 'id, txn_date, description, amount, category, expense_bucket, income_source, property_bucket, property_id, business_id, source, ai_categorised';
// Foreign property: HMRC's propertyId (2026-27 on) or the country code (ISO
// 3166 alpha-3) for earlier years.
const PROPERTY_ID = /^([0-9a-f-]{36}|[A-Z]{3})$/i;

async function userId() {
  const session = await currentSession();
  return session?.user?.profileId ?? null;
}

// The signed-in user and whose records they are working on, or an error
// response.
async function owner(req: NextRequest): Promise<{ uid: string; clientId: string | null } | NextResponse> {
  const uid = await userId();
  if (!uid) return bad('unauthorised', 401);
  try {
    return { uid, clientId: await recordsOwner(uid, req.nextUrl.searchParams.get('clientId')) };
  } catch (err) {
    if (err instanceof AgentError) return bad(err.code, err.status);
    throw err;
  }
}

// Which self-employment business a record is for: one HMRC lists for this
// owner, or null for "not decided". Anything else would drop out of every
// update without a word.
async function knownBusiness(uid: string, clientId: string | null, id: unknown): Promise<boolean> {
  if (id === null || id === undefined) return true;
  return typeof id === 'string' && BUSINESS_ID.test(id)
    && (await savedSelfEmployments({ userId: uid, clientId })).some(b => b.businessId === id);
}

const bad = (error: string, status = 400) => NextResponse.json({ error }, { status });

function validIds(ids: unknown): ids is string[] {
  return Array.isArray(ids) && ids.length > 0 && ids.length <= MAX_IDS
    && ids.every(i => typeof i === 'string' && /^[0-9a-f-]{36}$/i.test(i));
}

export async function GET(req: NextRequest) {
  const o = await owner(req);
  if (o instanceof NextResponse) return o;
  const { uid, clientId } = o;
  const sp = req.nextUrl.searchParams;
  const start = sp.get('start');
  const end = sp.get('end');
  if ((start && !isRealDate(start)) || (end && !isRealDate(end))) return bad('invalid_period');

  const [{ data, error }, periods] = await Promise.all([
    allRows((from, to) => {
      let q = ownerFilter(supabase.from('business_records').select(COLUMNS).eq('user_id', uid), clientId);
      if (start) q = q.gte('txn_date', start);
      if (end) q = q.lte('txn_date', end);
      return q.order('txn_date', { ascending: false }).order('created_at', { ascending: false }).order('id').range(from, to);
    }),
    filedPeriods(uid, clientId),
  ]);
  if (error) return bad('db_error', 500);
  return NextResponse.json({
    records: (data ?? []).map(r => ({ ...r, amount: Number(r.amount), locked: inFiledPeriod(String(r.txn_date), periods, r.income_source, r.id, r.business_id) })),
  });
}

type Incoming = { date?: unknown; description?: unknown; amount?: unknown; category?: unknown; expenseBucket?: unknown; incomeSource?: unknown; propertyBucket?: unknown; propertyId?: unknown };

export async function POST(req: NextRequest) {
  const o = await owner(req);
  if (o instanceof NextResponse) return o;
  const { uid, clientId } = o;
  const body = await req.json().catch(() => null) as { records?: Incoming[]; source?: unknown; incomeSource?: unknown; businessId?: unknown } | null;
  const source = body?.source === 'csv' ? 'csv' : 'manual';
  // A CSV statement can be imported straight into one income source.
  const batchSource = INCOME_SOURCE_KEYS.includes(body?.incomeSource as IncomeSource) ? body?.incomeSource as IncomeSource : 'self-employment';
  // Every record in the request goes to this business, if one is given.
  if (!(await knownBusiness(uid, clientId, body?.businessId))) return bad('invalid_business');
  const batchBusiness = (body?.businessId as string | null | undefined) ?? null;
  const input = body?.records;
  if (!Array.isArray(input) || input.length === 0) return bad('no_records');
  if (input.length > MAX_BATCH) return bad('too_many_records');

  const seen = new Map<string, number>();
  const rows = [];
  for (const r of input) {
    const date = isRealDate(r.date) ? r.date : null;
    const description = typeof r.description === 'string' ? r.description.trim().slice(0, 200) : '';
    const amount = typeof r.amount === 'number' && Number.isFinite(r.amount) ? Math.round(r.amount * 100) / 100 : null;
    if (!date || !description || amount == null || amount === 0 || Math.abs(amount) >= 1e12) return bad('invalid_record');
    const category: RecordCategory = RECORD_CATEGORIES.includes(r.category as RecordCategory) ? r.category as RecordCategory : 'unreviewed';
    const expense_bucket = EXPENSE_BUCKET_KEYS.includes(r.expenseBucket as ExpenseBucket) ? r.expenseBucket as ExpenseBucket : null;
    const income_source: IncomeSource = INCOME_SOURCE_KEYS.includes(r.incomeSource as IncomeSource) ? r.incomeSource as IncomeSource : batchSource;
    const property_bucket = income_source !== 'self-employment' && PROPERTY_BUCKET_KEYS.includes(r.propertyBucket as PropertyBucket) ? r.propertyBucket as PropertyBucket : null;
    const property_id = income_source === 'foreign-property' && typeof r.propertyId === 'string' && PROPERTY_ID.test(r.propertyId) ? r.propertyId : null;

    const business_id = income_source === 'self-employment' ? batchBusiness : null;

    let import_hash: string | null = null;
    if (source === 'csv') {
      // Two identical lines on one statement (two £3.20 coffees on the same
      // day) are both real, so the occurrence number is part of the key.
      // Importing the same statement again then adds nothing.
      // Two businesses can have the same line on their own statements.
      const key = `${business_id ? `${business_id}|` : ''}${date}|${amount.toFixed(2)}|${description.toLowerCase()}`;
      const n = (seen.get(key) ?? 0) + 1;
      seen.set(key, n);
      import_hash = createHash('sha256').update(`${key}|${n}`).digest('hex');
    }
    rows.push({ user_id: uid, client_id: clientId, txn_date: date, description, amount, category, expense_bucket, income_source, property_bucket, property_id, business_id, source, import_hash });
  }

  // Nothing can be dated in the future (lib/period.ts): a record is something
  // that has happened. A line typed by hand is refused with a reason;
  // statement lines with a future date (usually a misread date column) are
  // skipped and counted.
  const latest = latestRecordDate();
  const future = rows.filter(r => r.txn_date > latest);
  if (source === 'manual' && future.length > 0) return bad('future_date', 422);
  const current = rows.filter(r => r.txn_date <= latest);

  // Refuse manual entries for locked dates. Skip and count statement lines
  // dated in a locked period.
  const periods = await filedPeriods(uid, clientId);
  const inFiled = current.filter(r => inFiledPeriod(r.txn_date, periods, r.income_source, undefined, r.business_id));
  if (source === 'manual' && inFiled.length > 0) return bad('period_filed', 409);
  const open = current.filter(r => !inFiledPeriod(r.txn_date, periods, r.income_source, undefined, r.business_id));

  let toInsert = open;
  if (source === 'csv' && open.length > 0) {
    // Fetch the fingerprints already stored for this owner over the
    // statement's date range in one query. (Sending every fingerprint in the
    // filter made the request URL too long for statements of a few hundred
    // lines, and the import failed with a 500.)
    const dates = open.map(r => r.txn_date).sort();
    const existing = new Set<string>();
    const PAGE = 1000;
    for (let from = 0; ; from += PAGE) {
      const { data, error } = await ownerFilter(supabase.from('business_records')
        .select('import_hash').eq('user_id', uid), clientId)
        .not('import_hash', 'is', null)
        .gte('txn_date', dates[0]).lte('txn_date', dates[dates.length - 1])
        .order('id')
        .range(from, from + PAGE - 1);
      if (error) {
        console.error('[records] duplicate check failed', { code: error.code, message: error.message });
        return bad('db_error', 500);
      }
      for (const d of data ?? []) existing.add(d.import_hash as string);
      if (!data || data.length < PAGE) break;
    }
    toInsert = open.filter(r => !existing.has(r.import_hash as string));
  }

  if (toInsert.length > 0) {
    const { error } = await supabase.from('business_records').insert(toInsert);
    if (error) {
      console.error('[records] insert failed', { code: error.code, message: error.message });
      return bad('db_error', 500);
    }
  }
  return NextResponse.json({ added: toInsert.length, duplicates: open.length - toInsert.length, filed: inFiled.length, future: future.length });
}

// Refuse a change to a locked record. If the income source or business is
// changing, apply the lock against both the old and the new.
async function lockedAmong(uid: string, clientId: string | null, ids: string[], change: { source?: string; businessId?: string | null } = {}): Promise<boolean | null> {
  const [{ data, error }, periods] = await Promise.all([
    ownerFilter(supabase.from('business_records').select('id, txn_date, income_source, business_id').eq('user_id', uid), clientId).in('id', ids),
    filedPeriods(uid, clientId),
  ]);
  if (error) return null;
  return (data ?? []).some(r => inFiledPeriod(String(r.txn_date), periods, r.income_source, r.id, r.business_id)
    || inFiledPeriod(String(r.txn_date), periods, change.source ?? r.income_source, r.id, change.businessId === undefined ? r.business_id : change.businessId));
}

export async function PATCH(req: NextRequest) {
  const o = await owner(req);
  if (o instanceof NextResponse) return o;
  const { uid, clientId } = o;
  const body = await req.json().catch(() => null) as {
    ids?: unknown; category?: unknown; expenseBucket?: unknown; incomeSource?: unknown; propertyBucket?: unknown; propertyId?: unknown; businessId?: unknown;
  } | null;
  if (!validIds(body?.ids)) return bad('invalid_ids');

  const update: Record<string, unknown> = { updated_at: new Date().toISOString() };
  if (body.category !== undefined) {
    if (!RECORD_CATEGORIES.includes(body.category as RecordCategory)) return bad('invalid_category');
    update.category = body.category;
  }
  if (body.expenseBucket !== undefined) {
    if (body.expenseBucket !== null && !EXPENSE_BUCKET_KEYS.includes(body.expenseBucket as ExpenseBucket)) return bad('invalid_bucket');
    update.expense_bucket = body.expenseBucket;
  }
  if (body.incomeSource !== undefined) {
    if (!INCOME_SOURCE_KEYS.includes(body.incomeSource as IncomeSource)) return bad('invalid_income_source');
    update.income_source = body.incomeSource;
    if (body.incomeSource === 'self-employment') { update.property_bucket = null; update.property_id = null; }
    if (body.incomeSource === 'uk-property') update.property_id = null;
  }
  if (body.propertyBucket !== undefined) {
    if (body.propertyBucket !== null && !PROPERTY_BUCKET_KEYS.includes(body.propertyBucket as PropertyBucket)) return bad('invalid_bucket');
    update.property_bucket = body.propertyBucket;
  }
  if (body.propertyId !== undefined) {
    if (body.propertyId !== null && !(typeof body.propertyId === 'string' && PROPERTY_ID.test(body.propertyId))) return bad('invalid_property_id');
    update.property_id = body.propertyId;
  }
  if (body.businessId !== undefined) {
    if (!(await knownBusiness(uid, clientId, body.businessId))) return bad('invalid_business');
    update.business_id = body.businessId;
  }
  // A property record belongs to no self-employment business.
  if (typeof update.income_source === 'string' && update.income_source !== 'self-employment') update.business_id = null;
  if (Object.keys(update).length === 1) return bad('nothing_to_update');
  // The customer has now decided this record themselves.
  update.ai_categorised = false;

  const locked = await lockedAmong(uid, clientId, body.ids, {
    source: typeof update.income_source === 'string' ? update.income_source : undefined,
    businessId: update.business_id as string | null | undefined,
  });
  if (locked === null) return bad('db_error', 500);
  if (locked) return bad('records_locked', 409);

  const { error } = await ownerFilter(supabase.from('business_records').update(update).eq('user_id', uid), clientId).in('id', body.ids);
  if (error) return bad('db_error', 500);
  return NextResponse.json({ ok: true });
}

export async function DELETE(req: NextRequest) {
  const o = await owner(req);
  if (o instanceof NextResponse) return o;
  const { uid, clientId } = o;
  const body = await req.json().catch(() => null) as { ids?: unknown } | null;
  if (!validIds(body?.ids)) return bad('invalid_ids');
  const locked = await lockedAmong(uid, clientId, body.ids);
  if (locked === null) return bad('db_error', 500);
  if (locked) return bad('records_locked', 409);
  const { error } = await ownerFilter(supabase.from('business_records').delete().eq('user_id', uid), clientId).in('id', body.ids);
  if (error) return bad('db_error', 500);
  return NextResponse.json({ ok: true });
}
