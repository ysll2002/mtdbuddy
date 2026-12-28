import { supabaseAdmin as supabase } from '@/lib/supabase-admin';
import { Resend } from 'resend';
import { nextQuarterDeadline, quartersForTaxYear, taxYearStartFor, type QuarterDeadline } from '@/lib/mtd-dates';
import { unsubscribeUrl, unsubscribeApiUrl } from '@/lib/unsubscribe';
import { MAIL_FROM } from '@/lib/brand';
import type { CronResult } from '@/lib/mtd-reminder';

// "Your MTD update can be sent now" — one email on the day a quarterly period
// closes (e.g. 6 January for the period ending 5 January).
//
// Why (2026-12-09): HMRC only accepts an update once its period has ended. The
// existing reminder goes out 10–18 days before the deadline (~20 January for
// the 7 February deadline), so on the day the window opens nobody hears from
// us. In January 2027 this is the first window most of our users can file in
// at all (people who joined mid-year have no earlier period), and getting the
// first real submissions through is milestone M4.
//
// Who gets it: individual accounts that have completed the HMRC connection
// (hmrc_connections.access_token is set) and have not opted out of reminders.
// Agents are left out: their clients' periods differ and they use the firm
// dashboard.
//
// There are two mailings per quarter (E-261222-04, 2026-12-22):
//   early  2–4 days into the early window: an update can be sent up to
//          10 days before the period ends if no more transactions are expected
//          (lib/period.ts). Also tells people they can save figures already.
//   open   the day after the period ends, as described above.
// Anyone who has already sent the update for the period gets neither.
//
// Same safety rules as lib/mtd-reminder.ts: opt-out respected, unsubscribe
// link + one-click header in every message, and a claim row in email_sends per
// (address, campaign) before sending so a repeated cron run cannot double-mail.

/** Days after the period ends during which the email may go out. The daily
 *  cron runs every morning, so day 1 is the normal case; days 2–3 cover a
 *  missed run. Dedupe stops a second send. */
const SEND_WINDOW_DAYS = { first: 1, last: 3 };

/** Whole days since the early window opened (10 days before the period ends) on
 *  which the early email may go out. For the period ending 5 January 2027 the
 *  window opens on Saturday 26 December; this sends on Monday the 28th, with
 *  the 29th and 30th as cover for a missed run. */
const EARLY_SEND_DAYS = { first: 2, last: 4 };

export type WindowPhase = 'early' | 'open';

const UNIQUE_VIOLATION = '23505';
const MISSING_RELATION = new Set(['PGRST205', '42P01', '42703']);
const DAY_MS = 86_400_000;

/** The quarter whose period closed 1–3 days before `now`, if any. */
export function justOpenedQuarter(now: Date = new Date()): QuarterDeadline | null {
  const start = taxYearStartFor(now);
  const candidates = [...quartersForTaxYear(start - 1), ...quartersForTaxYear(start)];
  for (const q of candidates) {
    // periodEnd is 23:59:59.999 on the last day; +1 ms is 00:00 on the day the
    // window opens.
    const opens = q.periodEnd.getTime() + 1;
    const days = Math.floor((now.getTime() - opens) / DAY_MS) + 1;
    if (days >= SEND_WINDOW_DAYS.first && days <= SEND_WINDOW_DAYS.last) return q;
  }
  return null;
}

/** The quarter whose early window opened 2–4 days before `now`, if any. */
export function earlyOpenQuarter(now: Date = new Date()): QuarterDeadline | null {
  const start = taxYearStartFor(now);
  for (const q of [...quartersForTaxYear(start - 1), ...quartersForTaxYear(start)]) {
    // 00:00 on the last day of the period, less 10 days.
    const opens = q.periodEnd.getTime() + 1 - DAY_MS - 10 * DAY_MS;
    const days = Math.floor((now.getTime() - opens) / DAY_MS);
    if (days >= EARLY_SEND_DAYS.first && days <= EARLY_SEND_DAYS.last) return q;
  }
  return null;
}

/** Which mailing to preview today: the early one on the day its window opens
 *  (two days before customers get it), the open one on the last day of the
 *  period (the day before). */
export function previewPhase(now: Date = new Date()): WindowPhase | null {
  const start = taxYearStartFor(now);
  for (const q of [...quartersForTaxYear(start - 1), ...quartersForTaxYear(start)]) {
    const lastDay = q.periodEnd.getTime() + 1 - DAY_MS;
    const days = Math.floor((now.getTime() - lastDay) / DAY_MS);
    if (days === -10) return 'early';
    if (days === 0) return 'open';
  }
  return null;
}

/** Daily cron: put a real copy in our own inbox before customers get theirs. */
export async function runPreviewCopy(): Promise<CronResult> {
  const phase = previewPhase();
  if (!phase) return { status: 200, body: { skipped: true, reason: 'No mailing to preview today' } };
  return sendTestCopy(phase);
}

/** People who have sent this update for one self-employment but not for all the
 *  ones HMRC listed when they last opened their tasks (hmrc_obligation_log).
 *  If the log cannot be read, nobody: a missed reminder is better than telling
 *  someone to send what they have sent. */
async function withUnsentBusiness(filed: { user_id: string; income_source: string | null; business_id: string | null }[], periodEnd: string): Promise<string[]> {
  const sent = new Map<string, Set<string>>();
  for (const f of filed) {
    if ((f.income_source ?? 'self-employment') !== 'self-employment' || !f.business_id) continue;
    sent.set(f.user_id, (sent.get(f.user_id) ?? new Set()).add(f.business_id));
  }
  const out: string[] = [];
  for (const [userId, ids] of sent) {
    const { data, error } = await supabase.from('hmrc_obligation_log').select('obligations')
      .eq('user_id', userId).order('created_at', { ascending: false }).limit(1).maybeSingle();
    if (error || !Array.isArray(data?.obligations)) continue;
    const open = (data.obligations as { end?: string; status?: string; businessId?: string | null }[])
      .some(o => o.end === periodEnd && o.status === 'Open' && !!o.businessId && !ids.has(o.businessId));
    if (open) out.push(userId);
  }
  return out;
}

type Recipient = { id: string; email: string; name: string | null };

async function recipients(quarter: QuarterDeadline): Promise<{ list: Recipient[] } | { error: CronResult }> {
  const conns = await supabase
    .from('hmrc_connections')
    .select('user_id')
    .not('access_token', 'is', null);
  if (conns.error) {
    console.error('[window-open] failed to read hmrc_connections', conns.error);
    return { error: { status: 500, body: { error: 'Failed to read HMRC connections' } } };
  }
  // Skip anyone who has already sent this update. If the check fails, send
  // nothing: "send your update" to someone who has sent it is worse than late.
  // With several self-employments each one has its own update, so they are
  // done only when all of them are sent.
  const filed = await supabase
    .from('sa_filings')
    .select('user_id, income_source, business_id')
    .eq('filing_type', 'quarterly')
    .is('client_id', null)
    .eq('period_end', quarter.periodEnd.toISOString().slice(0, 10));
  if (filed.error) {
    console.error('[window-open] failed to read sa_filings', filed.error);
    return { error: { status: 500, body: { error: 'Failed to read filings' } } };
  }
  const done = new Set((filed.data ?? []).map(f => f.user_id));
  for (const id of await withUnsentBusiness(filed.data ?? [], quarter.periodEnd.toISOString().slice(0, 10))) done.delete(id);
  const ids = Array.from(new Set((conns.data ?? []).map(r => r.user_id).filter(id => id && !done.has(id))));
  if (ids.length === 0) return { list: [] };

  const profiles = await supabase
    .from('profiles')
    .select('id, email, name, account_type')
    .in('id', ids)
    .eq('reminder_opt_out', false)
    .not('email', 'is', null);
  if (profiles.error) {
    if (MISSING_RELATION.has(profiles.error.code ?? '')) {
      console.error('[window-open] profiles.reminder_opt_out missing. Refusing to send.');
      return { error: { status: 503, body: { error: 'Opt-out column missing; refusing to send without it' } } };
    }
    console.error('[window-open] failed to read profiles', profiles.error);
    return { error: { status: 500, body: { error: 'Failed to read profiles' } } };
  }

  const list = (profiles.data ?? [])
    .filter(p => p.account_type !== 'agent')
    .map(p => ({ id: p.id as string, email: (p.email ?? '').trim(), name: p.name }))
    .filter(p => p.email);
  return { list };
}

/** Has this person already saved self-employment figures for the period? They
 *  get "your figures are saved" instead of "put your figures in" (2026-12-25).
 *  Rental income alone does not count: it cannot be sent before the period
 *  ends. If the check fails, fall back to the general wording. */
async function hasSavedFigures(userId: string, quarter: QuarterDeadline): Promise<boolean> {
  const { count, error } = await supabase
    .from('business_records')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', userId)
    .is('client_id', null)
    .or('income_source.is.null,income_source.eq.self-employment')
    .gte('txn_date', `${quarter.taxYearStart}-04-06`)
    .lte('txn_date', quarter.periodEnd.toISOString().slice(0, 10));
  if (error) {
    console.error('[window-open] failed to check saved figures', error);
    return false;
  }
  return (count ?? 0) > 0;
}

/**
 * @param opts.dryRun  count recipients and return the subject line, send nothing
 * @param opts.phase   'early' (before the period ends) or 'open' (after; the default)
 * @param opts.now     only honoured with dryRun, to preview a future window
 */
export async function runWindowOpenEmail(opts: { dryRun?: boolean; now?: Date; phase?: WindowPhase } = {}): Promise<CronResult> {
  const now = opts.dryRun && opts.now ? opts.now : new Date();
  const phase = opts.phase ?? 'open';
  const quarter = phase === 'early' ? earlyOpenQuarter(now) : justOpenedQuarter(now);
  if (!quarter) {
    return { status: 200, body: { skipped: true, reason: `Not a sending day for the '${phase}' email` } };
  }

  const campaign = `window-${phase}:${quarter.taxYearStart}-${quarter.key}`;
  const subject = phase === 'early' ? earlyOpenSubject(quarter) : windowOpenSubject(quarter);
  const figuresSaved = (id: string) => (phase === 'early' ? hasSavedFigures(id, quarter) : Promise.resolve(false));

  const r = await recipients(quarter);
  if ('error' in r) return r.error;

  if (opts.dryRun) {
    let withFigures = 0;
    for (const p of r.list) if (await figuresSaved(p.id)) withFigures++;
    return {
      status: 200,
      body: { dryRun: true, campaign, subject, period: quarter.periodLabel, deadline: quarter.deadlineLabel, recipients: r.list.length, withFigures },
    };
  }

  const resend = new Resend(process.env.RESEND_API_KEY);
  let sent = 0;
  let skipped = 0;
  let failed = 0;

  for (const { id, email, name } of r.list) {
    const claim = await supabase.from('email_sends').insert({ email, campaign, status: 'sent' });
    if (claim.error) {
      if (claim.error.code === UNIQUE_VIOLATION) { skipped++; continue; }
      if (MISSING_RELATION.has(claim.error.code ?? '')) {
        console.error('[window-open] email_sends missing. Refusing to send.');
        return { status: 503, body: { error: 'Send log missing; refusing to send without dedupe' } };
      }
      console.error('[window-open] could not claim send', claim.error);
      failed++;
      continue;
    }

    let optOutUrl: string;
    let optOutPostUrl: string;
    try {
      optOutUrl = unsubscribeUrl(email);
      optOutPostUrl = unsubscribeApiUrl(email);
    } catch (err) {
      console.error('[window-open] cannot build unsubscribe link', err);
      await supabase.from('email_sends').delete().eq('email', email).eq('campaign', campaign);
      return { status: 503, body: { error: 'UNSUBSCRIBE_SECRET not configured; refusing to send' } };
    }

    const saved = await figuresSaved(id);
    try {
      const res = await resend.emails.send({
        from: MAIL_FROM,
        to: email,
        subject: saved ? earlySavedSubject(quarter) : subject,
        headers: {
          'List-Unsubscribe': `<${optOutPostUrl}>, <mailto:hello@mtdbuddy.com?subject=Unsubscribe>`,
          'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click',
        },
        html: windowOpenHtml({ firstName: firstNameOf(name), quarter, optOutUrl, phase, figuresSaved: saved }),
      });
      if (res.error) throw new Error(res.error.message);
      sent++;
    } catch (err) {
      failed++;
      const message = err instanceof Error ? err.message : String(err);
      console.error(`[window-open] send failed: ${message}`);
      await supabase
        .from('email_sends')
        .update({ status: 'failed', error: message.slice(0, 500) })
        .eq('email', email)
        .eq('campaign', campaign);
    }
  }

  return {
    status: 200,
    body: { ok: true, campaign, period: quarter.periodLabel, deadline: quarter.deadlineLabel, recipients: r.list.length, sent, skipped, failed },
  };
}

/** Send one copy of the next mailing to our own inbox, so the real rendering can
 *  be checked before customers get it. Never touches customers or email_sends. */
export async function sendTestCopy(phase: WindowPhase): Promise<CronResult> {
  const quarter = nextQuarterDeadline();
  if (!quarter) return { status: 200, body: { skipped: true, reason: 'No upcoming quarter' } };
  const to = 'hello@mtdbuddy.com';
  const resend = new Resend(process.env.RESEND_API_KEY);
  // The early mailing has two versions; send both.
  const versions = phase === 'early' ? [false, true] : [false];
  for (const figuresSaved of versions) {
    const subject = phase === 'open' ? windowOpenSubject(quarter)
      : figuresSaved ? earlySavedSubject(quarter) : earlyOpenSubject(quarter);
    const res = await resend.emails.send({
      from: MAIL_FROM,
      to,
      subject: `[Test] ${subject}`,
      html: windowOpenHtml({ firstName: 'there', quarter, optOutUrl: unsubscribeUrl(to), phase, figuresSaved }),
    });
    if (res.error) return { status: 502, body: { error: res.error.message } };
  }
  return { status: 200, body: { ok: true, test: true, phase, copies: versions.length } };
}

/** "Lin" from "Lin Li"; nothing usable (empty, or an email address) → "there". */
export function firstNameOf(name: string | null): string {
  const first = (name ?? '').trim().split(/\s+/)[0] ?? '';
  if (!first || first.includes('@')) return 'there';
  return first.replace(/[<>&"]/g, '');
}

function periodEndLabel(q: QuarterDeadline): string {
  const d = q.periodEnd;
  const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  return `${d.getUTCDate()} ${months[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}

export function windowOpenSubject(q: QuarterDeadline): string {
  return `You can now send your MTD update to HMRC — due ${q.deadlineLabel}`;
}

export function earlyOpenSubject(q: QuarterDeadline): string {
  return `Your next MTD update: save your figures now, due ${q.deadlineLabel}`;
}

/** For people who have already saved figures for the period. */
export function earlySavedSubject(q: QuarterDeadline): string {
  return `Your MTD figures are saved: check them and send, due ${q.deadlineLabel}`;
}

export function windowOpenHtml({
  firstName,
  quarter,
  optOutUrl,
  phase = 'open',
  figuresSaved = false,
}: {
  firstName: string;
  quarter: QuarterDeadline;
  optOutUrl: string;
  phase?: WindowPhase;
  figuresSaved?: boolean;
}): string {
  const ended = periodEndLabel(quarter);
  const taxYearStartLabel = `6 April ${quarter.taxYearStart}`;
  const openCopy = `            <p style="margin:0 0 12px;font-size:22px;font-weight:700;color:#1C1208;font-family:Georgia,serif">
              Hi ${firstName}, your MTD update can be sent now.
            </p>
            <p style="margin:0 0 12px;font-size:15px;color:#4A4035;line-height:1.6">
              The period ending <strong>${ended}</strong> has closed, so HMRC now accepts your
              quarterly update for it. It is due by <strong>${quarter.deadlineLabel}</strong>.
            </p>
            <p style="margin:0 0 12px;font-size:15px;color:#4A4035;line-height:1.6">
              The update covers your income and expenses from ${taxYearStartLabel} up to ${ended}.
              If this is your first update, the earlier months are included in it. There is nothing
              separate to catch up on.
            </p>
            <p style="margin:0 0 24px;font-size:15px;color:#4A4035;line-height:1.6">
              Check your figures, then send. It takes a few minutes.
            </p>`;
  const earlyCopy = `            <p style="margin:0 0 12px;font-size:22px;font-weight:700;color:#1C1208;font-family:Georgia,serif">
              Hi ${firstName}, you can get your next MTD update ready now.
            </p>
            <p style="margin:0 0 12px;font-size:15px;color:#4A4035;line-height:1.6">
              Your next quarterly update covers your income and expenses from ${taxYearStartLabel} to
              <strong>${ended}</strong>. It is due by <strong>${quarter.deadlineLabel}</strong>.
            </p>
            <p style="margin:0 0 12px;font-size:15px;color:#4A4035;line-height:1.6">
              <strong>Put your figures in today.</strong> Type them in or upload a bank statement as a CSV.
              MTD Buddy keeps them, and you can change them until you send.
            </p>
            <p style="margin:0 0 24px;font-size:15px;color:#4A4035;line-height:1.6">
              <strong>Finished for the period?</strong> If you don&rsquo;t expect any more income or expenses
              before ${ended}, you can try sending a self-employment update now: HMRC takes them up to 10 days
              early. If HMRC says it is too soon, your figures stay saved and you can send after that date.
              Updates for rental income can be sent once the period has ended.
            </p>`;
  const savedCopy = `            <p style="margin:0 0 12px;font-size:22px;font-weight:700;color:#1C1208;font-family:Georgia,serif">
              Hi ${firstName}, your figures are saved.
            </p>
            <p style="margin:0 0 12px;font-size:15px;color:#4A4035;line-height:1.6">
              You have started your quarterly update for ${taxYearStartLabel} to <strong>${ended}</strong>.
              It is due by <strong>${quarter.deadlineLabel}</strong>. It has not been sent to HMRC yet.
            </p>
            <p style="margin:0 0 12px;font-size:15px;color:#4A4035;line-height:1.6">
              <strong>Nothing more to add before ${ended}?</strong> You can try sending your self-employment
              update now: HMRC takes them up to 10 days early. Open it from your dashboard, check the figures,
              tick the box to confirm, and send. If HMRC says it is too soon, your figures stay saved.
            </p>
            <p style="margin:0 0 24px;font-size:15px;color:#4A4035;line-height:1.6">
              <strong>More income or expenses to come?</strong> Add them as they happen and send after
              ${ended}. Updates for rental income can be sent once the period has ended.
            </p>`;
  const saved = phase === 'early' && figuresSaved;
  // Links to the dashboard, not the quarter page: that page needs the period's
  // dates in its URL, and the dashboard's task card adds them.
  const link = `https://mtdbuddy.com/dashboard/individual?utm_source=email&utm_medium=product&utm_campaign=window-${phase}${saved ? '-saved' : ''}`;
  return `<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:0;background:#F0EBE1;font-family:'DM Sans',Arial,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#F0EBE1;padding:40px 20px">
    <tr><td align="center">
      <table width="560" cellpadding="0" cellspacing="0" style="background:#FDFCF8;border-radius:16px;border:1px solid #DDD5C8;overflow:hidden">
        <tr>
          <td style="background:#1C1208;padding:28px 40px">
            <p style="margin:0;font-size:22px;font-weight:700;color:#A04E1C;font-family:Georgia,serif">MTD Buddy</p>
          </td>
        </tr>
        <tr>
          <td style="padding:40px">
${saved ? savedCopy : phase === 'early' ? earlyCopy : openCopy}
            <a href="${link}"
              style="display:inline-block;background:#A04E1C;color:#FDFCF8;text-decoration:none;font-size:14px;font-weight:600;padding:14px 28px;border-radius:50px">
              Open my dashboard →
            </a>
            <p style="margin:24px 0 0;font-size:14px;color:#6B6256;line-height:1.6">
              Not sure about a figure, or stuck on a step? Reply to this email and we will help you
              one to one.
            </p>
          </td>
        </tr>
        <tr>
          <td style="padding:20px 40px;border-top:1px solid #F0EBE1">
            <p style="margin:0 0 6px;font-size:12px;color:#6B6256">
              MTD Buddy is a product of Finance Panda Limited · <a href="https://mtdbuddy.com" style="color:#6B6256">mtdbuddy.com</a>
            </p>
            <p style="margin:0;font-size:12px;color:#6B6256">
              You are receiving this because your MTD Buddy account is connected to HMRC.
              <a href="${optOutUrl}" style="color:#6B6256;text-decoration:underline">Unsubscribe from deadline reminders</a>.
            </p>
          </td>
        </tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;
}
