'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useTranslations, useLocale } from 'next-intl';
import {
  CheckCircle2, AlertCircle, ChevronRight,
  FileText, Receipt, CreditCard, TrendingUp, CalendarClock, History, FlaskConical, Info,
} from 'lucide-react';
import type { Task, TaskType, TaskStatus } from '@/app/api/hmrc/tasks/route';
import { hmrcFetch } from '@/lib/hmrc-client';
import { intlLocale } from '@/lib/intl';
import { trackClient } from '@/components/PageViewTracker';
import { earlySubmissionOpensOn, isEarlySubmissionWindow, periodHasEnded, submissionOpensOn, ukToday } from '@/lib/period';

// Every string a user can see here comes from `messages/`, and every date is
// formatted in the active locale.
//
// It did not before. The three error states were written in Chinese as
// literals while the rest of the component was English literals, so an
// English-speaking user who hit the NINO mismatch got a red box in Chinese on
// an otherwise English page. The same block existed twice — this file and
// app/dashboard/individual/tasks/page.tsx were near-identical copies, which is
// how one set of hardcoded strings became two. That page now renders this
// component instead of repeating it.
//
// The task titles are built here rather than taken from the API. The route
// returns `title` and `subtitle` as English prose, but it also returns the
// data those sentences were made of — `type`, `taxYear`, `periodStart`,
// `periodEnd` — so the label can be composed in whatever language the reader
// chose. Those two API fields are no longer what anyone sees.

const TYPE_ICON: Record<TaskType, React.ElementType> = {
  quarterly_mtd:     TrendingUp,
  sa_filing:         FileText,
  payment_balancing: CreditCard,
  payment_poa1:      CreditCard,
  payment_poa2:      CreditCard,
  payment_other:     CreditCard,
  vat_return:        Receipt,
};

const TYPE_COLOR: Record<TaskType, string> = {
  quarterly_mtd:     '#4B6A4E',
  sa_filing:         '#A04E1C',
  payment_balancing: '#7C3AED',
  payment_poa1:      '#7C3AED',
  payment_poa2:      '#7C3AED',
  payment_other:     '#7C3AED',
  vat_return:        '#059669',
};

const STATUS_STYLE: Record<TaskStatus, { bg: string; color: string }> = {
  completed: { bg: '#E2EDE2', color: '#4B6A4E' },
  overdue:   { bg: '#FEE2E2', color: '#991B1B' },
  due_soon:  { bg: '#FEF3C7', color: '#92400E' },
  upcoming:  { bg: '#F0EBE1', color: '#6B6256' },
};

const STATUS_KEY: Record<TaskStatus, string> = {
  completed: 'statusCompleted',
  overdue:   'statusOverdue',
  due_soon:  'statusDueSoon',
  upcoming:  'statusUpcoming',
};

const TITLE_KEY: Record<TaskType, string> = {
  quarterly_mtd:     'titleQuarterly',
  sa_filing:         'titleSaFiling',
  vat_return:        'titleVat',
  payment_poa1:      'titlePoa1',
  payment_poa2:      'titlePoa2',
  payment_balancing: 'titleBalancing',
  payment_other:     'titleOtherCharge',
};

function daysUntil(dateStr: string): number {
  return Math.ceil((new Date(dateStr).getTime() - Date.now()) / 86400000);
}

type T = ReturnType<typeof useTranslations>;

function gbp(n: number, locale: string): string {
  return n.toLocaleString(intlLocale(locale), { style: 'currency', currency: 'GBP' });
}

function fmtDate(iso: string, locale: string, withYear = true): string {
  return new Date(iso).toLocaleDateString(intlLocale(locale), {
    day: 'numeric', month: 'short', timeZone: 'UTC', ...(withYear ? { year: 'numeric' } : {}),
  });
}

/** More than ~3 months between start and end (a quarter is 91–92 days). */
function spansMoreThanAQuarter(start?: string, end?: string): boolean {
  if (!start || !end) return false;
  const days = (new Date(end).getTime() - new Date(start).getTime()) / 86400000;
  return days > 100;
}

function taskTitle(task: Task, t: T, locale: string): string {
  const key = TITLE_KEY[task.type];
  // Penalties, interest and other charges: HMRC's own description.
  if (task.type === 'payment_other') return task.title || t(key);
  if (task.type === 'quarterly_mtd' || task.type === 'vat_return') {
    const period = task.periodStart && task.periodEnd
      ? `${fmtDate(task.periodStart, locale, false)} – ${fmtDate(task.periodEnd, locale)}`
      : '';
    // 2026-12-10 (owner): ITSA updates are cumulative from 6 April, so HMRC's
    // later periods run 6 Apr – 5 Jan or 6 Apr – 5 Apr. Calling a 9- or
    // 12-month period a "Quarterly Update" reads wrong; those get a
    // year-to-date title instead. A real three-month period keeps "Quarterly".
    const k = task.type === 'quarterly_mtd' && spansMoreThanAQuarter(task.periodStart, task.periodEnd)
      ? 'titleCumulative'
      : key;
    return period ? t(k, { period }) : t(k, { period: '' }).replace(/\s*·\s*$/, '');
  }
  return t(key);
}

function taskSubtitle(task: Task, t: T, locale: string): string | null {
  const date = fmtDate(task.dueDate, locale);
  switch (task.type) {
    case 'quarterly_mtd':
      if (!task.taxYear) return null;
      return task.incomeSource === 'uk-property' ? t('subProperty', { taxYear: task.taxYear }) : t('subQuarterly', { taxYear: task.taxYear });
    case 'sa_filing':     return task.taxYear ? t('subSaFiling', { taxYear: task.taxYear, date }) : null;
    case 'vat_return':    return t('subVat', { date });
    default:
      if (task.source === 'hmrc' && task.amount !== undefined) return t('subPaymentOwed', { taxYear: task.taxYear ?? '', amount: gbp(task.amount, locale) });
      return task.taxYear ? t('subPayment', { taxYear: task.taxYear, date }) : null;
  }
}

function TaskCard({ task, sandbox }: { task: Task; sandbox: boolean }) {
  const t = useTranslations('dashboard.tasks');
  const tQuarter = useTranslations('quarter');
  const locale = useLocale();
  const Icon = TYPE_ICON[task.type];
  const iconColor = TYPE_COLOR[task.type];
  const st = STATUS_STYLE[task.status];
  const days = daysUntil(task.dueDate);
  const isPayment = task.type.startsWith('payment');
  // A payment HMRC says is owed gets "Pay £x"; a date reminder (MTD Buddy
  // cannot see the account) only links to the HMRC account to check.
  const owed = isPayment && task.source === 'hmrc';
  const subtitle = taskSubtitle(task, t, locale);
  const quarterEnd = task.type === 'quarterly_mtd' ? task.periodEnd : undefined;
  const today = ukToday();
  const quarterEnded = !!quarterEnd && periodHasEnded(quarterEnd, today);
  const inEarlyWindow = !!quarterEnd && !!task.periodStart && task.periodStart <= today && isEarlySubmissionWindow(quarterEnd, today);
  const canResend = task.earlySubmitted && quarterEnded;

  const timing = task.completedDate
    ? t('completedOn', { date: fmtDate(task.completedDate, locale) })
    : task.status === 'overdue'
    ? t('wasDue', { date: fmtDate(task.dueDate, locale, false), days: Math.abs(days) })
    : days >= 0 && days <= 90
    ? t('dueInDays', { date: fmtDate(task.dueDate, locale), days })
    : t('due', { date: fmtDate(task.dueDate, locale) });

  const card = (
    <div
      className="flex items-center gap-4 p-4 rounded-2xl transition-all hover:shadow-sm"
      style={{
        backgroundColor: task.status === 'completed' ? '#FAFAF8' : '#FFFFFF',
        border: `1.5px solid ${task.status === 'overdue' ? '#FCA5A5' : task.status === 'due_soon' ? '#FDE68A' : '#E8E2DA'}`,
        opacity: task.status === 'completed' ? 0.75 : 1,
      }}
    >
      <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0" style={{ backgroundColor: iconColor + '15' }}>
        {task.status === 'completed'
          ? <CheckCircle2 size={18} color={iconColor} strokeWidth={2} />
          : task.status === 'overdue'
          ? <AlertCircle size={18} color="#EF4444" strokeWidth={2} />
          : <Icon size={18} color={iconColor} strokeWidth={1.8} />
        }
      </div>

      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap mb-0.5">
          <p className="text-sm font-semibold" style={{ color: task.status === 'completed' ? '#6B6256' : '#1C1208' }}>
            {taskTitle(task, t, locale)}
          </p>
          <span className="text-xs px-2 py-0.5 rounded-full font-medium flex-shrink-0" style={{ backgroundColor: st.bg, color: st.color }}>
            {t(STATUS_KEY[task.status])}
          </span>
        </div>
        <p className="text-xs" style={{ color: '#6B6256', lineHeight: 1.5 }}>{timing}</p>
        {task.businessName && <p className="text-xs mt-0.5 font-semibold" style={{ color: '#4A4035', overflowWrap: 'anywhere' }}>{tQuarter('forBusiness', { name: task.businessName })}</p>}
        {subtitle && <p className="text-xs mt-0.5" style={{ color: '#6B6256' }}>{subtitle}</p>}
        {task.earlySubmitted && !quarterEnded && (
          <p className="text-xs mt-1" style={{ color: '#6B6256' }}>{tQuarter('earlyFollowUp')}</p>
        )}
      </div>

      <div className="flex-shrink-0">
        {task.status === 'completed' ? (
          isPayment
            ? <span className="text-xs" style={{ color: '#6B6256' }}>{t('paid')}</span>
            : canResend
            ? <span className="text-xs font-semibold" style={{ color: '#A04E1C' }}>{tQuarter('resendAction')}</span>
            : !task.earlySubmitted && <ChevronRight size={14} color="#6B6256" />
        ) : owed && sandbox ? (
          // HMRC sandbox: a made-up charge. No "Pay" button and no link to
          // the real GOV.UK payment page.
          <span className="text-xs px-3 py-1.5 rounded-full font-medium" style={{ backgroundColor: '#FEF3C7', color: '#92400E' }}>{t('testCharge')}</span>
        ) : owed ? (
          <span className="text-xs px-3 py-1.5 rounded-full font-semibold" style={{ backgroundColor: '#7C3AED', color: '#FFFFFF' }}>
            {task.amount !== undefined ? t('payAmount', { amount: gbp(task.amount, locale) }) : t('pay')}
          </span>
        ) : isPayment ? (
          <span className="text-xs px-3 py-1.5 rounded-full font-medium" style={{ backgroundColor: 'transparent', color: '#6B6256', border: '1px solid #DDD5C8' }}>{t('checkOwed')}</span>
        ) : quarterEnd && !quarterEnded && !inEarlyWindow ? (
          <span className="text-xs px-3 py-1.5 rounded-full font-medium" style={{ backgroundColor: 'transparent', color: '#6B6256', border: '1px solid #DDD5C8' }}>
            {t('opensOn', { date: fmtDate(submissionOpensOn(quarterEnd), locale, false) })}
          </span>
        ) : (
          <span className="text-xs px-3 py-1.5 rounded-full font-semibold" style={{ backgroundColor: task.status === 'overdue' ? '#EF4444' : '#1C1208', color: '#FDFCF8' }}>
            {inEarlyWindow ? tQuarter('earlyAction') : task.status === 'overdue' ? t('fixNow') : t('start')}
          </span>
        )}
      </div>
    </div>
  );

  // Sandbox: a made-up charge must not link to the real GOV.UK payment page.
  // A plain date reminder still links to the HMRC account, so its "Check"
  // pill works in testing too (it used to look clickable and do nothing).
  if (sandbox && owed) return <div>{card}</div>;
  if (owed && task.status !== 'completed') {
    return <a href="https://www.gov.uk/pay-self-assessment-tax-bill" target="_blank" rel="noopener noreferrer" style={{ textDecoration: 'none', display: 'block' }}>{card}</a>;
  }
  if (isPayment && task.status !== 'completed') {
    return <a href="https://www.gov.uk/personal-tax-account" target="_blank" rel="noopener noreferrer" style={{ textDecoration: 'none', display: 'block' }}>{card}</a>;
  }
  if (task.actionHref) {
    if (task.earlySubmitted && !canResend) return <div>{card}</div>;
    const href = canResend ? `${task.actionHref}&resend=1` : task.actionHref;
    return <Link href={href} style={{ textDecoration: 'none', display: 'block' }}>{card}</Link>;
  }
  return <div>{card}</div>;
}

function Group({ title, icon, tasks, sandbox, note, defaultOpen = true }: { title: string; icon: React.ReactNode; tasks: Task[]; sandbox: boolean; note?: string; defaultOpen?: boolean }) {
  const [open, setOpen] = useState(defaultOpen);
  if (tasks.length === 0) return null;
  return (
    <div className="mb-6">
      <button onClick={() => setOpen(o => !o)} className="flex items-center gap-2 mb-3 w-full text-left">
        {icon}
        <span className="text-xs font-bold uppercase tracking-wider" style={{ color: '#6B6256' }}>{title}</span>
        <span className="text-xs px-1.5 py-0.5 rounded-full ml-1" style={{ backgroundColor: '#F0EBE1', color: '#6B6256' }}>{tasks.length}</span>
        <span className="ml-auto text-xs" style={{ color: '#6B6256' }}>{open ? '▲' : '▼'}</span>
      </button>
      {open && note && <p className="text-xs mb-3" style={{ color: '#6B6256', lineHeight: 1.5 }}>{note}</p>}
      {open && <div className="space-y-2">{tasks.map(t => <TaskCard key={t.id} task={t} sandbox={sandbox} />)}</div>}
    </div>
  );
}

/** No other quarterly update in the same tax year ends before this one:
 *  HMRC has made it the customer's first, so the months before it (when they
 *  were not yet signed up) are included rather than missing. */
function isFirstOfYear(task: Task, all: Task[]): boolean {
  // A first update that is just the first quarter (6 Apr – 5 Jul) has no
  // earlier months to explain.
  const longerThanAQuarter = new Date(task.periodEnd!).getTime() - new Date(task.periodStart!).getTime() > 120 * 86400000;
  return longerThanAQuarter && !all.some(x => x.type === 'quarterly_mtd' && x.incomeSource === task.incomeSource && x.businessId === task.businessId && x.taxYear === task.taxYear && x.periodEnd && x.periodEnd < task.periodEnd!);
}

/** A Self Assessment payment card with no amount: only a date, shown when
 *  MTD Buddy cannot see the customer's HMRC account. Customers read
 *  "Balancing Payment · due 31 Jan" as a bill they owe, and it is about
 *  their old Self Assessment, not MTD (owner, 2026-12-08), so these are left
 *  out. A charge HMRC actually reports (source 'hmrc') is still shown. */
function isDateReminder(task: Task): boolean {
  return task.type.startsWith('payment') && task.source !== 'hmrc';
}

/** The stats row and the four grouped lists. `showStats` is off on the
 *  standalone page, which puts the same counts in its header instead. */
/** Customers HMRC signed up part-way through the year see their first
 *  quarterly update start on 6 April and open months later, and ask why they
 *  cannot send "6 April to today" or catch up earlier quarters (2026-12-08). */
function FirstUpdateNote({ task }: { task: Task }) {
  const t = useTranslations('dashboard.tasks');
  const tQuarter = useTranslations('quarter');
  const locale = useLocale();
  const start = fmtDate(task.periodStart!, locale), end = fmtDate(task.periodEnd!, locale);
  const due = fmtDate(task.dueDate, locale);
  const ended = periodHasEnded(task.periodEnd!);
  return (
    <div className="flex items-start gap-2.5 p-4 mb-5 rounded-xl text-sm" style={{ backgroundColor: '#F3EEE6', border: '1px solid #E8E2DA', color: '#4A4035', lineHeight: 1.55 }}>
      <Info size={16} className="flex-shrink-0 mt-0.5" color="#6B6256" aria-hidden />
      <div>
        <p className="font-semibold mb-1" style={{ color: '#1C1208' }}>{t('firstNoteTitle', { start, end })}</p>
        <p>{ended
          ? t('firstNoteBodyOpen', { start, due })
          : t('firstNoteBody', { start, opens: fmtDate(submissionOpensOn(task.periodEnd!), locale), due })}</p>
        {!ended && <p className="mt-1">{tQuarter('earlyAvailableOn', { date: fmtDate(earlySubmissionOpensOn(task.periodEnd!), locale) })}</p>}
      </div>
    </div>
  );
}

export default function TasksTimeline({ showStats = true }: { showStats?: boolean } = {}) {
  const t = useTranslations('dashboard.tasks');
  const tQuarter = useTranslations('quarter');
  const locale = useLocale();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [paymentsFromHmrc, setPaymentsFromHmrc] = useState(false);
  const [sandbox, setSandbox] = useState(false);

  useEffect(() => {
    // `hmrcFetch`, not bare `fetch`. This route reaches HMRC — it calls
    // getObligations() and getVatObligations() — so the request has to carry
    // `x-easytax-device-data`, which only hmrcFetch sets.
    //
    // A bare fetch was not obviously broken, because fraudHeaders() falls back
    // to the `hmrc_device` cookie and a same-site XHR does send it. But that
    // cookie is written with `max-age=3600`: an hour after the collector last
    // ran, it is gone, and this request would have reached
    // /organisations/vat/{vrn}/obligations with all nine Gov-Client-* device
    // headers empty. That is the first of the four endpoints in HMRC's FPH
    // review, and this was the last client-side caller on the site still
    // taking that path.
    hmrcFetch('/api/hmrc/tasks')
      .then(r => r.json())
      .then(d => { if (d.error) setError(d.error); else { setTasks(((d.tasks ?? []) as Task[]).filter(x => !isDateReminder(x))); setPaymentsFromHmrc(d.payments === 'hmrc'); setSandbox(d.sandbox === true); } })
      .catch(() => setError('UNREACHABLE'))
      .finally(() => setLoading(false));
  }, []);

  // Charges that fell due before the past-year window are still owed, but are
  // listed on their own and left out of the counts, which cover the window.
  const earlier   = tasks.filter(t => t.earlier);
  // ?first=1 tells the quarter page to explain that the months before the
  // customer's first update are included in it.
  const inWindow  = tasks.filter(t => !t.earlier).map((t, _, all) =>
    t.type === 'quarterly_mtd' && t.actionHref && t.periodStart && t.periodEnd && isFirstOfYear(t, all)
      ? { ...t, actionHref: `${t.actionHref}&first=1` } : t);
  const firstUpdate = inWindow.find(x => x.type === 'quarterly_mtd' && x.status !== 'completed' && x.actionHref?.endsWith('&first=1'));
  // Until the period ends (or the early window opens) every card says "Opens
  // 6 Jan", which reads as "nothing to do yet". Figures can be saved at any
  // time, so say so with a button (E-261224-10).
  const today = ukToday();
  const toPrepare = inWindow.find(x => x.type === 'quarterly_mtd' && x.status !== 'completed' && !x.earlySubmitted && x.actionHref
    && x.periodStart && x.periodEnd && x.periodStart <= today && !periodHasEnded(x.periodEnd, today));
  const overdue   = inWindow.filter(t => t.status === 'overdue');
  const dueSoon   = inWindow.filter(t => t.status === 'due_soon');
  const upcoming  = inWindow.filter(t => t.status === 'upcoming');
  const completed = inWindow.filter(t => t.status === 'completed');

  if (loading) {
    return (
      <div className="flex items-center gap-3 py-8" style={{ color: '#6B6256' }}>
        <div className="w-4 h-4 rounded-full border-2 border-current border-t-transparent animate-spin" />
        {t('loading')}
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-5 rounded-2xl text-sm" style={{ backgroundColor: '#FEE2E2', border: '1px solid #FCA5A5' }}>
        <div className="flex items-start gap-3">
          <AlertCircle size={18} color="#991B1B" className="flex-shrink-0 mt-0.5" />
          <div>
            {error === 'No HMRC connection' ? (
              <>
                <p className="font-semibold mb-1" style={{ color: '#991B1B' }}>{t('errNotConnectedTitle')}</p>
                <p style={{ color: '#7F1D1D' }}>
                  {t('errNotConnectedBody')}{' '}
                  <Link href="/dashboard/individual" style={{ color: '#A04E1C' }}>{t('errNotConnectedCta')}</Link>
                </p>
              </>
            ) : error === 'HMRC_RECONNECT' ? (
              <>
                <p className="font-semibold mb-1" style={{ color: '#991B1B' }}>{t('errReconnectTitle')}</p>
                <p className="mb-3" style={{ color: '#7F1D1D', lineHeight: 1.6 }}>{t('errReconnectBody')}</p>
                <Link
                  href="/dashboard/individual/hmrc"
                  className="inline-flex items-center px-5 py-2.5 rounded-full text-sm font-semibold"
                  style={{ backgroundColor: '#1C1208', color: '#FDFCF8', textDecoration: 'none', minHeight: '44px' }}
                >
                  {t('errReconnectCta')}
                </Link>
              </>
            ) : error === 'HMRC_BUSY' ? (
              <>
                <p className="font-semibold mb-1" style={{ color: '#991B1B' }}>{t('errGenericTitle')}</p>
                <p className="mb-3" style={{ color: '#7F1D1D', lineHeight: 1.6 }}>{t('errBusy')}</p>
                <button
                  type="button"
                  onClick={() => window.location.reload()}
                  className="px-5 py-2.5 rounded-full text-sm font-semibold"
                  style={{ backgroundColor: '#1C1208', color: '#FDFCF8', border: 'none', cursor: 'pointer', minHeight: '44px' }}
                >
                  {t('errRetry')}
                </button>
              </>
            ) : error === 'CLIENT_OR_AGENT_NOT_AUTHORISED' ? (
              // HMRC says only "not authorised". By far the usual reason is
              // that the customer isn't signed up for MTD yet (or signed up in
              // the last 72 hours), so that is said plainly; a wrong NINO is
              // offered only as the next thing to check, never stated as fact.
              <>
                <p className="font-semibold mb-1" style={{ color: '#991B1B' }}>{t('errNotAuthorisedTitle')}</p>
                <p className="mb-2" style={{ color: '#7F1D1D', lineHeight: 1.6 }}>
                  {t('errNotAuthorisedBody')}{' '}
                  <a
                    href="https://www.gov.uk/guidance/sign-up-for-making-tax-digital-for-income-tax"
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ color: '#A04E1C', fontWeight: 600 }}
                  >
                    {t('errNotAuthorisedSignUp')}
                  </a>
                </p>
                <p className="mb-3" style={{ color: '#7F1D1D', lineHeight: 1.6 }}>
                  {t('errNotAuthorisedWait')}
                </p>
                <button
                  type="button"
                  onClick={() => { trackClient('activation_cta_click', { placement: 'not_authorised_recheck', exp: 'E-261222-03' }); window.location.reload(); }}
                  className="mb-3 px-5 py-2.5 rounded-full text-sm font-semibold"
                  style={{ backgroundColor: '#1C1208', color: '#FDFCF8', border: 'none', cursor: 'pointer', minHeight: '44px' }}
                >
                  {t('errNotAuthorisedRecheck')}
                </button>
                <p style={{ color: '#7F1D1D', lineHeight: 1.6 }}>
                  {t('errNotAuthorisedElse')}{' '}
                  <Link href="/dashboard/individual" style={{ color: '#A04E1C', fontWeight: 600 }}>
                    {t('errNotAuthorisedCheckNino')}
                  </Link>
                </p>
              </>
            ) : (
              <>
                <p className="font-semibold mb-1" style={{ color: '#991B1B' }}>{t('errGenericTitle')}</p>
                {/* `error` is HMRC's own code (e.g. MATCHING_RESOURCE_NOT_FOUND) or
                    our sentinel for a dead connection — not prose, so it is not
                    translated. UNREACHABLE is ours and does have a message. */}
                <p style={{ color: '#7F1D1D' }}>{error === 'UNREACHABLE' ? t('errUnreachable') : error}</p>
              </>
            )}
          </div>
        </div>
      </div>
    );
  }

  if (tasks.length === 0) {
    return (
      <div className="p-6 rounded-2xl text-center" style={{ backgroundColor: '#F0EBE1', border: '1px solid #DDD5C8' }}>
        <CalendarClock size={32} color="#6B6256" className="mx-auto mb-3" />
        <p className="font-semibold mb-1" style={{ color: '#1C1208' }}>{t('emptyTitle')}</p>
        <p className="text-sm" style={{ color: '#6B6256' }}>{t('emptyBody')}</p>
      </div>
    );
  }

  return (
    <div>
      {toPrepare && (
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 p-4 mb-5 rounded-xl" style={{ backgroundColor: '#F0F5F0', border: '1px solid #C9D9C9' }}>
          <div className="flex-1 text-sm" style={{ color: '#4A4035', lineHeight: 1.55 }}>
            <p className="font-semibold mb-0.5" style={{ color: '#1C1208' }}>{t('prepareTitle')}</p>
            <p>{t('prepareBody', { end: fmtDate(toPrepare.periodEnd!, locale) })}</p>
            {toPrepare.businessName && <p className="mt-1 font-semibold" style={{ overflowWrap: 'anywhere' }}>{tQuarter('forBusiness', { name: toPrepare.businessName })}</p>}
          </div>
          <Link
            href={toPrepare.actionHref!}
            onClick={() => trackClient('activation_cta_click', { placement: 'overview_save_early', exp: toPrepare.incomeSource === 'uk-property' ? 'E-270101-10' : 'E-261224-10' })}
            className="inline-flex items-center justify-center px-5 py-2.5 rounded-full text-sm font-semibold flex-shrink-0"
            style={{ backgroundColor: '#1C1208', color: '#FDFCF8', textDecoration: 'none', minHeight: '44px' }}
          >
            {t('prepareCta')}
          </Link>
        </div>
      )}
      {firstUpdate && <FirstUpdateNote task={firstUpdate} />}
      {sandbox && (
        <div className="flex items-start gap-2 p-3 mb-5 rounded-xl text-xs" style={{ backgroundColor: '#FEF3C7', border: '1px solid #FDE68A', color: '#92400E', lineHeight: 1.5 }}>
          <FlaskConical size={14} className="flex-shrink-0 mt-0.5" />
          <span>{t('sandboxNote')}</span>
        </div>
      )}
      {showStats && (
        <div className="flex gap-4 mb-6">
          <div className="text-center">
            <p style={{ fontSize: '1.5rem', fontWeight: 700, color: '#1C1208', lineHeight: 1 }}>{overdue.length + dueSoon.length + upcoming.length}</p>
            <p style={{ fontSize: '0.65rem', color: '#6B6256' }}>{t('statUpcoming')}</p>
          </div>
          <div className="text-center">
            <p style={{ fontSize: '1.5rem', fontWeight: 700, color: '#4B6A4E', lineHeight: 1 }}>{completed.length}</p>
            <p style={{ fontSize: '0.65rem', color: '#6B6256' }}>{t('statDone')}</p>
          </div>
        </div>
      )}
      {paymentsFromHmrc && !tasks.some(x => x.type.startsWith('payment')) && (
        <p className="text-xs mb-3 flex items-center gap-1.5" style={{ color: '#4B6A4E' }}>
          <CheckCircle2 size={14} color="#4B6A4E" /> {t('nothingToPay')}
        </p>
      )}
      <Group title={t('groupUpcoming')} icon={<CalendarClock size={14} color="#6B6256" />} tasks={[...overdue, ...dueSoon, ...upcoming]} sandbox={sandbox} />
      <Group title={t('groupCompleted')} icon={<CheckCircle2 size={14} color="#4B6A4E" />} tasks={completed} sandbox={sandbox} defaultOpen={false} />
      <Group title={t('groupEarlier')}  icon={<History       size={14} color="#6B6256" />} tasks={earlier}   sandbox={sandbox} note={t('earlierNote')} defaultOpen={false} />
    </div>
  );
}
