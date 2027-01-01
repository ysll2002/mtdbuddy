import * as SecureStore from 'expo-secure-store';
import { API_BASE } from './config';
import { collectDevice } from './device';
import { currentLocale, translate } from '@/i18n';

const TOKEN_KEY = 'mtdbuddy.token';
let token: string | null = null;
let onUnauthorised: (() => void) | null = null;

export async function loadToken() {
  token = await SecureStore.getItemAsync(TOKEN_KEY);
  return token;
}
export async function saveToken(t: string | null) {
  token = t;
  if (t) await SecureStore.setItemAsync(TOKEN_KEY, t);
  else await SecureStore.deleteItemAsync(TOKEN_KEY);
}
export function setUnauthorisedHandler(fn: () => void) { onUnauthorised = fn; }

// `data` is the server's whole error body, so a screen can say more than the
// message (e.g. PERIOD_NOT_ENDED carries the dates, HMRC_REJECTED HMRC's code).
export class ApiError extends Error {
  constructor(public status: number, public code: string, message: string, public data: any = null) { super(message); }
}

// Every call carries the bearer token and fresh device data (for HMRC's
// fraud prevention headers when the server calls HMRC on the user's behalf).
export async function api<T>(path: string, init: { method?: string; body?: unknown; query?: Record<string, string> } = {}): Promise<T> {
  const qs = init.query ? `?${new URLSearchParams(init.query)}` : '';
  const device = await collectDevice();
  let res: Response;
  try {
    res = await fetch(`${API_BASE}/api/mobile/v1${path}${qs}`, {
    method: init.method ?? 'GET',
    headers: {
      Accept: 'application/json',
      ...(init.body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      'x-mtdbuddy-device': encodeURIComponent(JSON.stringify(device)),
    },
    body: init.body !== undefined ? JSON.stringify(init.body) : undefined,
    });
  } catch {
    throw new ApiError(0, 'network', translate(currentLocale(), 'app', 'errNetwork'));
  }
  let data: any = null;
  try { data = await res.json(); } catch { /* empty body */ }
  if (!res.ok) {
    const code = data?.code ?? data?.error ?? `http_${res.status}`;
    // Only our own 401 ends the app's session. HMRC_RECONNECT is a 401 too: the
    // HMRC sign-in stopped working, the MTD Buddy one is fine.
    if (res.status === 401 && token && code === 'unauthorised') onUnauthorised?.();
    throw new ApiError(res.status, String(code), friendly(String(code), data?.detail ?? data?.error), data);
  }
  return data as T;
}

// Our own codes get a message in the app's language; anything else shows the
// server's message (HMRC's own wording is kept as HMRC wrote it).
const MESSAGES: Record<string, [ns: string, key: string]> = {
  period_filed: ['app', 'errPeriodFiled'],
  records_locked: ['app', 'errPeriodFiled'],
  figures_do_not_match_records: ['app', 'errMismatch'],
  unauthorised: ['app', 'errSignInAgain'],
  HMRC_BUSY: ['dashboard.tasks', 'errBusy'],
  // Signing up. The website's texts for the last three suggest Google, which
  // the app does not have.
  email_exists: ['auth.register', 'emailExists'],
  invalid_email: ['auth.register', 'invalidEmail'],
  wrong_code: ['auth.code.errors', 'wrong_code'],
  code_expired: ['auth.code.errors', 'code_expired'],
  too_many_tries: ['auth.code.errors', 'too_many_tries'],
  start_again: ['auth.code.errors', 'start_again'],
  too_many_codes: ['app', 'errTooManyCodes'],
  code_not_sent: ['app', 'errCodeNotSent'],
  too_many_signups: ['app', 'errTooManySignups'],
};

function friendly(code: string, fallback?: string): string {
  const known = MESSAGES[code];
  if (known) return translate(currentLocale(), ...known);
  return typeof fallback === 'string' && fallback ? fallback : translate(currentLocale(), 'app', 'errGeneric');
}

export type { SelfEmployment } from '@shared/self-employments';

// ─── Types returned by the server ────────────────────────────────────────────
export type User = { id: string; email: string; name: string | null };
export type Me = {
  user: User & { created_at: string };
  hmrc: { connected: boolean; connectedAt: string | null; hasNino: boolean; hasVrn: boolean };
  records: number;
  hmrcFromApp: boolean;
  hmrcEnvironment: 'production' | 'sandbox';
};
export type RecordCategory = 'unreviewed' | 'business_income' | 'business_expense' | 'personal';
export type BusinessRecord = {
  id: string; txn_date: string; description: string; amount: number;
  category: RecordCategory; expense_bucket: string | null; source: 'manual' | 'csv';
  income_source?: string | null; locked?: boolean;
};
export type QuarterTotals = {
  period: { start: string; end: string };
  turnover: number;
  expenses: Record<string, number>;
  unreviewed: number;
  // Records not yet given to one of several businesses.
  unassigned?: UnassignedRecord[];
  yearToDate: { periodStartDate: string; periodEndDate: string; turnover: number; expenses: Record<string, number> } | null;
};
export type UnassignedRecord = { id: string; date: string; description: string; amount: number };
export type TaskStatus = 'completed' | 'overdue' | 'due_soon' | 'upcoming';
export type Task = {
  id: string;
  type: 'quarterly_mtd' | 'sa_filing' | 'payment_balancing' | 'payment_poa1' | 'payment_poa2' | 'payment_other' | 'vat_return';
  title: string; subtitle: string; dueDate: string; status: TaskStatus;
  completedDate?: string; actionHref?: string; periodStart?: string; periodEnd?: string;
  periodKey?: string; taxYear?: string; amount?: number; source?: 'hmrc' | 'reminder';
  earlier?: boolean; incomeSource?: 'uk-property';
  earlySubmitted?: boolean;
  // Set only when HMRC lists several self-employment businesses.
  businessId?: string; businessName?: string;
};
export type TasksResponse = { tasks: Task[]; payments: 'hmrc' | 'reminder'; sandbox: boolean };
export type PropertyTotals = {
  taxYear: string; cumulative: boolean;
  period: { income: Record<string, number>; expenses: Record<string, number>; unreviewed: number };
  yearToDate: { fromDate: string; toDate: string; income: Record<string, number>; expenses: Record<string, number> };
};
export type Filing = {
  id?: string; tax_year: string; filing_type: string; income_source: string | null;
  period_start: string | null; period_end: string | null; turnover: number | null;
  total_expenses: number | null; submitted_at: string | null;
  business_id?: string | null; business_name?: string | null; early_submission_on?: string | null;
  hmrc_response: { result?: { submissionId?: string; [k: string]: unknown } } | null;
};
