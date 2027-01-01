import { useCallback, useState } from 'react';
import { Pressable, RefreshControl, Text, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as WebBrowser from 'expo-web-browser';
import { api, ApiError, type Me, type Task, type TasksResponse } from '@/lib/api';
import { Banner, Button, Card, Disclaimer, H1, H2, LinkText, Loading, Note, P, Screen } from '@/components/ui';
import { daysUntil, earlySubmissionOpensOn, fmtDate, gbp, isEarlySubmissionWindow, periodHasEnded, spansMoreThanAQuarter, submissionOpensOn, ukToday } from '@/lib/format';
import { WEB_BASE } from '@/lib/config';
import { colors, radius, space } from '@/lib/theme';
import { useLocale, useT, type T, type Locale } from '@/i18n';

// Home: the website's task list (components/TasksTimeline.tsx), from the same
// /api/hmrc/tasks handler. Quarterly updates (self-employment and UK
// property) open in the app; year end, VAT and payments open on the website.

const STATUS_KEY = { completed: 'statusCompleted', overdue: 'statusOverdue', due_soon: 'statusDueSoon', upcoming: 'statusUpcoming' } as const;
const STATUS_STYLE = {
  completed: { bg: '#E2EDE2', fg: '#4B6A4E' },
  overdue:   { bg: '#FEE2E2', fg: '#991B1B' },
  due_soon:  { bg: '#FEF3C7', fg: '#92400E' },
  upcoming:  { bg: '#F0EBE1', fg: '#6B6256' },
} as const;
const TITLE_KEY: Record<Task['type'], string> = {
  quarterly_mtd: 'titleQuarterly', sa_filing: 'titleSaFiling', vat_return: 'titleVat',
  payment_poa1: 'titlePoa1', payment_poa2: 'titlePoa2', payment_balancing: 'titleBalancing', payment_other: 'titleOtherCharge',
};

function taskTitle(task: Task, t: T, locale: Locale): string {
  if (task.type === 'payment_other') return task.title || t(TITLE_KEY[task.type]);
  if (task.type === 'quarterly_mtd' || task.type === 'vat_return') {
    const period = task.periodStart && task.periodEnd
      ? `${fmtDate(task.periodStart, locale, { month: 'short', year: false })} – ${fmtDate(task.periodEnd, locale, { month: 'short' })}` : '';
    // A period longer than a quarter (6 Apr – 5 Jan) is a year-to-date update.
    const k = task.type === 'quarterly_mtd' && spansMoreThanAQuarter(task.periodStart, task.periodEnd) ? 'titleCumulative' : TITLE_KEY[task.type];
    return period ? t(k, { period }) : t(k, { period: '' }).replace(/\s*·\s*$/, '');
  }
  return t(TITLE_KEY[task.type]);
}

function taskSubtitle(task: Task, t: T, locale: Locale): string | null {
  const date = fmtDate(task.dueDate, locale, { month: 'short' });
  switch (task.type) {
    case 'quarterly_mtd':
      if (!task.taxYear) return null;
      return task.incomeSource === 'uk-property' ? t('subProperty', { taxYear: task.taxYear }) : t('subQuarterly', { taxYear: task.taxYear });
    case 'sa_filing': return task.taxYear ? t('subSaFiling', { taxYear: task.taxYear, date }) : null;
    case 'vat_return': return t('subVat', { date });
    default:
      if (task.source === 'hmrc' && task.amount !== undefined) return t('subPaymentOwed', { taxYear: task.taxYear ?? '', amount: gbp(task.amount, locale) });
      return task.taxYear ? t('subPayment', { taxYear: task.taxYear, date }) : null;
  }
}

/** HMRC made this the customer's first update of the year, so the months
 *  before they signed up are included in it (website: isFirstOfYear). */
function isFirstOfYear(task: Task, all: Task[]): boolean {
  if (task.type !== 'quarterly_mtd' || !task.periodStart || !task.periodEnd) return false;
  const longer = new Date(task.periodEnd).getTime() - new Date(task.periodStart).getTime() > 120 * 86400000;
  return longer && !all.some(x => x.type === 'quarterly_mtd' && x.incomeSource === task.incomeSource && x.businessId === task.businessId && x.taxYear === task.taxYear && !!x.periodEnd && x.periodEnd < task.periodEnd!);
}

const isDateReminder = (task: Task) => task.type.startsWith('payment') && task.source !== 'hmrc';

function openTask(task: Task, first: boolean, sandbox: boolean) {
  const isPayment = task.type.startsWith('payment');
  if (task.type === 'quarterly_mtd' && task.periodStart && task.periodEnd) {
    const ended = periodHasEnded(task.periodEnd);
    if (task.earlySubmitted && !ended) return; // sent early: nothing to do until the period ends
    // One sent early keeps the start date it was sent with, which the server
    // puts in the link.
    const linked = task.earlySubmitted ? /[?&]start=(\d{4}-\d{2}-\d{2})/.exec(task.actionHref ?? '')?.[1] : undefined;
    router.push({
      pathname: task.incomeSource === 'uk-property' ? '/property-quarter' : '/quarter',
      params: {
        start: linked ?? task.periodStart, end: task.periodEnd,
        ...(first ? { first: '1' } : {}), ...(task.businessId ? { business: task.businessId } : {}), ...(task.earlySubmitted ? { resend: '1' } : {}),
      },
    });
    return;
  }
  if (isPayment && task.status !== 'completed') {
    if (sandbox && task.source === 'hmrc') return; // made-up test charge
    void WebBrowser.openBrowserAsync(task.source === 'hmrc' ? 'https://www.gov.uk/pay-self-assessment-tax-bill' : 'https://www.gov.uk/personal-tax-account');
    return;
  }
  if (task.actionHref) void WebBrowser.openBrowserAsync(`${WEB_BASE}${task.actionHref}`);
}

function TaskCard({ task, first, sandbox }: { task: Task; first: boolean; sandbox: boolean }) {
  const t = useT('dashboard.tasks');
  const tq = useT('quarter');
  const ta = useT('app');
  const locale = useLocale();
  const st = STATUS_STYLE[task.status];
  const days = daysUntil(task.dueDate);
  const isPayment = task.type.startsWith('payment');
  const owed = isPayment && task.source === 'hmrc';
  const inApp = task.type === 'quarterly_mtd';
  const today = ukToday();
  const ended = !!task.periodEnd && periodHasEnded(task.periodEnd, today);
  // Early sending is for self-employment only; property waits for the period end.
  const inEarlyWindow = inApp && task.incomeSource !== 'uk-property' && !!task.periodStart && !!task.periodEnd && task.periodStart <= today && isEarlySubmissionWindow(task.periodEnd, today);
  const notYetOpen = inApp && task.status !== 'completed' && !ended && !inEarlyWindow;
  const canResend = inApp && !!task.earlySubmitted && ended;
  const timing = task.completedDate
    ? t('completedOn', { date: fmtDate(task.completedDate, locale, { month: 'short' }) })
    : task.status === 'overdue'
    ? t('wasDue', { date: fmtDate(task.dueDate, locale, { month: 'short', year: false }), days: Math.abs(days) })
    : days >= 0 && days <= 90
    ? t('dueInDays', { date: fmtDate(task.dueDate, locale, { month: 'short' }), days })
    : t('due', { date: fmtDate(task.dueDate, locale, { month: 'short' }) });
  const subtitle = taskSubtitle(task, t, locale);
  const action = canResend ? tq('resendAction') : task.status === 'completed' ? (isPayment ? t('paid') : null)
    : owed && sandbox ? t('testCharge')
    : owed ? (task.amount !== undefined ? t('payAmount', { amount: gbp(task.amount, locale) }) : t('pay'))
    : isPayment ? t('checkOwed')
    : notYetOpen ? t('opensOn', { date: fmtDate(submissionOpensOn(task.periodEnd!), locale, { month: 'short', year: false }) })
    : !inApp ? ta('onWebOnly')
    : inEarlyWindow ? tq('earlyAction') : task.status === 'overdue' ? t('fixNow') : t('start');
  const strong = canResend || (!notYetOpen && inApp && task.status !== 'completed');

  return (
    <Pressable accessibilityRole="button" testID={`task-${task.id}`} onPress={() => openTask(task, first, sandbox)}
      style={({ pressed }) => [{
        backgroundColor: task.status === 'completed' ? '#FAFAF8' : colors.card,
        borderRadius: radius.md, padding: space(4), marginBottom: space(2.5),
        borderWidth: 1.5, borderColor: task.status === 'overdue' ? '#FCA5A5' : task.status === 'due_soon' ? '#FDE68A' : colors.line,
        opacity: pressed ? 0.85 : task.status === 'completed' ? 0.8 : 1,
      }]}>
      <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: space(2), marginBottom: space(1) }}>
        <Text style={{ fontSize: 15, fontWeight: '700', color: task.status === 'completed' ? colors.muted : colors.ink, flexShrink: 1 }}>{taskTitle(task, t, locale)}</Text>
        <View style={{ backgroundColor: st.bg, borderRadius: 999, paddingHorizontal: space(2), paddingVertical: 2 }}>
          <Text style={{ color: st.fg, fontSize: 12, fontWeight: '600' }}>{t(STATUS_KEY[task.status])}</Text>
        </View>
      </View>
      <Text style={{ color: colors.muted, fontSize: 13, lineHeight: 19 }}>{timing}</Text>
      {task.businessName ? <Text style={{ color: colors.ink, fontSize: 13, lineHeight: 19, fontWeight: '600' }}>{tq('forBusiness', { name: task.businessName })}</Text> : null}
      {subtitle ? <Text style={{ color: colors.muted, fontSize: 13, lineHeight: 19 }}>{subtitle}</Text> : null}
      {task.earlySubmitted && !ended ? <Text style={{ color: colors.muted, fontSize: 13, lineHeight: 19, marginTop: space(1) }}>{tq('earlyFollowUp')}</Text> : null}
      {action ? (
        <View style={{ alignSelf: 'flex-start', marginTop: space(2.5), borderRadius: 999, paddingHorizontal: space(3), paddingVertical: space(1.5),
          backgroundColor: strong ? (task.status === 'overdue' ? '#EF4444' : colors.ink) : owed && !sandbox ? '#7C3AED' : 'transparent',
          borderWidth: strong || (owed && !sandbox) ? 0 : 1, borderColor: '#DDD5C8' }}>
          <Text style={{ fontSize: 13, fontWeight: '600', color: strong || (owed && !sandbox) ? '#FDFCF8' : colors.muted }}>{action}</Text>
        </View>
      ) : null}
    </Pressable>
  );
}

export default function Home() {
  const ta = useT('app');
  const t = useT('dashboard.tasks');
  const tq = useT('quarter');
  const tc = useT('connectHmrc');
  const locale = useLocale();
  const [me, setMe] = useState<Me | null>(null);
  const [tasks, setTasks] = useState<TasksResponse | null>(null);
  const [tasksError, setTasksError] = useState<ApiError | null>(null);
  const [error, setError] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [connecting, setConnecting] = useState(false);
  const [showDone, setShowDone] = useState(false);

  const load = useCallback(async () => {
    setError('');
    try {
      const m = await api<Me>('/me');
      setMe(m);
      if (m.hmrc.connected && m.hmrcFromApp) {
        try { setTasks(await api<TasksResponse>('/hmrc/tasks')); setTasksError(null); }
        catch (e) { setTasks(null); setTasksError(e instanceof ApiError ? e : new ApiError(0, 'UNREACHABLE', '')); }
      }
    } catch (e) { setError(e instanceof Error ? e.message : ta('errGeneric')); }
  }, [ta]);

  useFocusEffect(useCallback(() => { void load(); }, [load]));

  async function connectHmrc() {
    setConnecting(true); setError('');
    try {
      const { url, returnUrl } = await api<{ url: string; returnUrl: string }>('/hmrc/connect');
      const result = await WebBrowser.openAuthSessionAsync(url, returnUrl);
      if (result.type === 'success') {
        const status = new URL(result.url).searchParams.get('status');
        if (status !== 'connected') setError(ta('connectFailed'));
      }
      await load();
    } catch (e) { setError(e instanceof Error ? e.message : ta('connectFailed')); }
    finally { setConnecting(false); }
  }

  if (!me && !error) return <Loading />;

  const all = (tasks?.tasks ?? []).filter(x => !isDateReminder(x));
  const inWindow = all.filter(x => !x.earlier);
  const firstIds = new Set(inWindow.filter(x => isFirstOfYear(x, inWindow)).map(x => x.id));
  const firstUpdate = inWindow.find(x => firstIds.has(x.id) && x.status !== 'completed');
  // Figures can be saved while a period is still running; say so (website:
  // toPrepare in TasksTimeline).
  const today = ukToday();
  const toPrepare = inWindow.find(x => x.type === 'quarterly_mtd' && x.status !== 'completed' && !x.earlySubmitted && x.incomeSource !== 'uk-property'
    && !!x.periodStart && !!x.periodEnd && x.periodStart <= today && !periodHasEnded(x.periodEnd, today));
  const todo = [...inWindow.filter(x => x.status === 'overdue'), ...inWindow.filter(x => x.status === 'due_soon'), ...inWindow.filter(x => x.status === 'upcoming')];
  const done = inWindow.filter(x => x.status === 'completed');
  const earlier = all.filter(x => x.earlier);
  const setupDone = !!me?.hmrc.hasNino && !!me?.hmrc.connected;

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: colors.bg }}>
      <Screen refreshControl={<RefreshControl refreshing={refreshing} onRefresh={async () => { setRefreshing(true); await load(); setRefreshing(false); }} />}>
        <H1>{me?.user?.name ? ta('hi', { name: me.user.name.split(' ')[0] }) : ta('yourMtd')}</H1>
        {error ? <Banner tone="error">{error}</Banner> : null}

        {me && !setupDone ? (
          <Card>
            <H2>{ta('setupTitle')}</H2>
            <Text style={{ fontWeight: '700', color: colors.ink, marginTop: space(1) }}>{me.hmrc.hasNino ? '✓ ' : ''}{ta('step1')}</Text>
            <P muted>{ta('step1Body')}</P>
            {!me.hmrc.hasNino ? <LinkText title={`${ta('addNino')} →`} onPress={() => router.push('/(tabs)/account')} /> : null}
            <Text style={{ fontWeight: '700', color: colors.ink, marginTop: space(3) }}>{me.hmrc.connected ? '✓ ' : ''}{ta('step2')}</Text>
            <P muted style={{ marginBottom: space(2) }}>{ta('step2Body')}</P>
            {!me.hmrc.connected && me.hmrcFromApp ? ['n1', 'n2', 'n3', 'n4'].map((k, i) => <P key={k} muted style={{ fontSize: 13, marginBottom: space(1) }}>{i + 1}. {tc(k)}</P>) : null}
            {!me.hmrc.connected && me.hmrcFromApp ? <Button title={ta('connect')} onPress={connectHmrc} loading={connecting} disabled={!me.hmrc.hasNino} /> : null}
          </Card>
        ) : null}

        {me && !me.hmrcFromApp ? (
          <Card>
            <Banner>{ta('notInAppYet')}</Banner>
            <Button title={ta('openWeb')} variant="secondary" onPress={() => WebBrowser.openBrowserAsync(`${WEB_BASE}/dashboard/individual`)} />
          </Card>
        ) : null}

        {me?.hmrc.connected && me.hmrcFromApp ? (
          <>
            <H2>{ta('yourTasks')}</H2>
            {!tasks && !tasksError ? <Loading /> : null}
            {tasksError ? <TasksError err={tasksError} onRetry={load} onConnect={connectHmrc} connecting={connecting} /> : null}
            {tasks && all.length === 0 ? <Note title={t('emptyTitle')}>{t('emptyBody')}</Note> : null}
            {toPrepare ? (
              <Card style={{ backgroundColor: '#F0F5F0', borderColor: '#C9D9C9' }}>
                <Text style={{ fontWeight: '700', fontSize: 15, color: colors.ink, marginBottom: space(1) }}>{t('prepareTitle')}</Text>
                <P style={{ fontSize: 14 }}>{t('prepareBody', { end: fmtDate(toPrepare.periodEnd!, locale, { month: 'short' }) })}</P>
                {toPrepare.businessName ? <P style={{ fontSize: 14, fontWeight: '600' }}>{tq('forBusiness', { name: toPrepare.businessName })}</P> : null}
                <Button testID="prepare" title={t('prepareCta')} onPress={() => openTask(toPrepare, firstIds.has(toPrepare.id), !!tasks?.sandbox)} />
              </Card>
            ) : null}
            {firstUpdate ? (
              <Note title={t('firstNoteTitle', { start: fmtDate(firstUpdate.periodStart!, locale, { month: 'short' }), end: fmtDate(firstUpdate.periodEnd!, locale, { month: 'short' }) })}>
                {periodHasEnded(firstUpdate.periodEnd!)
                  ? t('firstNoteBodyOpen', { start: fmtDate(firstUpdate.periodStart!, locale, { month: 'short' }), due: fmtDate(firstUpdate.dueDate, locale, { month: 'short' }) })
                  : `${t('firstNoteBody', { start: fmtDate(firstUpdate.periodStart!, locale, { month: 'short' }), opens: fmtDate(submissionOpensOn(firstUpdate.periodEnd!), locale, { month: 'short' }), due: fmtDate(firstUpdate.dueDate, locale, { month: 'short' }) })}${firstUpdate.incomeSource !== 'uk-property' ? ` ${tq('earlyAvailableOn', { date: fmtDate(earlySubmissionOpensOn(firstUpdate.periodEnd!), locale, { month: 'short' }) })}` : ''}`}
              </Note>
            ) : null}
            {tasks?.sandbox ? <Note tone="warn">{t('sandboxNote')}</Note> : null}
            {tasks?.payments === 'hmrc' && !all.some(x => x.type.startsWith('payment')) ? <P style={{ color: colors.green, marginBottom: space(3) }}>✓ {t('nothingToPay')}</P> : null}
            {todo.length ? <GroupTitle title={t('groupUpcoming')} n={todo.length} /> : null}
            {todo.map(x => <TaskCard key={x.id} task={x} first={firstIds.has(x.id)} sandbox={!!tasks?.sandbox} />)}
            {done.length ? <GroupTitle title={t('groupCompleted')} n={done.length} open={showDone} onPress={() => setShowDone(v => !v)} /> : null}
            {showDone ? done.map(x => <TaskCard key={x.id} task={x} first={false} sandbox={!!tasks?.sandbox} />) : null}
            {earlier.length ? <GroupTitle title={t('groupEarlier')} n={earlier.length} /> : null}
            {earlier.length ? <P muted style={{ fontSize: 13, marginBottom: space(2) }}>{t('earlierNote')}</P> : null}
            {earlier.map(x => <TaskCard key={x.id} task={x} first={false} sandbox={!!tasks?.sandbox} />)}
          </>
        ) : null}
        {me && !setupDone && me.hmrcFromApp ? <P muted style={{ marginTop: space(2) }}>{ta('setupFirst')}</P> : null}
        <Disclaimer />
      </Screen>
    </SafeAreaView>
  );
}

function GroupTitle({ title, n, open, onPress }: { title: string; n: number; open?: boolean; onPress?: () => void }) {
  return (
    <Pressable disabled={!onPress} onPress={onPress} accessibilityRole={onPress ? 'button' : 'header'} accessibilityState={onPress ? { expanded: !!open } : undefined}
      style={{ flexDirection: 'row', alignItems: 'center', marginTop: space(3), marginBottom: space(2), minHeight: 32 }}>
      <Text style={{ fontSize: 12, fontWeight: '700', letterSpacing: 0.8, color: colors.muted, textTransform: 'uppercase' }}>{title}</Text>
      <Text style={{ fontSize: 12, color: colors.muted, marginStart: space(2) }}>{n}</Text>
      {onPress ? <Text style={{ marginStart: 'auto', color: colors.muted }}>{open ? '▲' : '▼'}</Text> : null}
    </Pressable>
  );
}

function TasksError({ err, onRetry, onConnect, connecting }: { err: ApiError; onRetry: () => void; onConnect: () => void; connecting: boolean }) {
  const t = useT('dashboard.tasks');
  const ta = useT('app');
  if (err.code === 'No HMRC connection') return <Note tone="warn" title={t('errNotConnectedTitle')}>{t('errNotConnectedBody')}</Note>;
  if (err.code === 'HMRC_RECONNECT') {
    return (
      <Note tone="warn" title={t('errReconnectTitle')}>
        <Text style={{ color: '#92400E', fontSize: 14, lineHeight: 21 }}>{t('errReconnectBody')}</Text>
        <Button testID="reconnect" title={t('errReconnectCta')} onPress={onConnect} loading={connecting} />
      </Note>
    );
  }
  if (err.code === 'CLIENT_OR_AGENT_NOT_AUTHORISED') {
    return (
      <Note tone="warn" title={t('errNotAuthorisedTitle')}>
        <Text style={{ color: '#92400E', fontSize: 14, lineHeight: 21 }}>{t('errNotAuthorisedBody')}</Text>
        <LinkText title={t('errNotAuthorisedSignUp')} onPress={() => WebBrowser.openBrowserAsync('https://www.gov.uk/guidance/sign-up-for-making-tax-digital-for-income-tax')} />
        <Text style={{ color: '#92400E', fontSize: 14, lineHeight: 21 }}>{t('errNotAuthorisedWait')}</Text>
        <Button title={t('errNotAuthorisedRecheck')} onPress={onRetry} />
        <Text style={{ color: '#92400E', fontSize: 14, marginTop: space(3) }}>{t('errNotAuthorisedElse')}</Text>
        <LinkText title={t('errNotAuthorisedCheckNino')} onPress={() => router.push('/(tabs)/account')} />
      </Note>
    );
  }
  if (err.code === 'HMRC_BUSY') {
    return (
      <Note tone="warn" title={t('errGenericTitle')}>
        <Text style={{ color: '#92400E', fontSize: 14, lineHeight: 21 }}>{t('errBusy')}</Text>
        <Button title={t('errRetry')} onPress={onRetry} />
      </Note>
    );
  }
  if (err.code === 'hmrc_from_app_not_enabled') return <Banner>{ta('notInAppYet')}</Banner>;
  return <Note tone="warn" title={t('errGenericTitle')}>{err.code === 'network' || err.code === 'UNREACHABLE' ? t('errUnreachable') : err.message}</Note>;
}
