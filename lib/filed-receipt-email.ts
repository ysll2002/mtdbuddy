import { supabaseAdmin as supabase } from '@/lib/supabase-admin';
import { Resend } from 'resend';
import { quartersForTaxYear, finalDeclarationFor } from '@/lib/mtd-dates';
import { unsubscribeUrl, unsubscribeApiUrl } from '@/lib/unsubscribe';
import { MAIL_FROM } from '@/lib/brand';
import { firstNameOf } from '@/lib/window-open-email';
import type { CronResult } from '@/lib/mtd-reminder';

// "HMRC has your update" (E-261231-01): one email the morning after a person's
// quarterly update was accepted. It says what was filed and when the next one
// is due, and carries a link to pass on to someone else who has to do MTD.
//
// sa_filings only gets a row after HMRC answered 2xx, so the claim holds. No
// figures go in the email. Individuals only: a firm's clients are not ours to
// write to. Same safety rules as lib/window-open-email.ts: opt-out respected,
// unsubscribe link and header, one claim row per (address, period).

/** Customers get this only once someone has looked at the test copy. While it
 *  is false the daily cron sends one copy to our own inbox and nothing else.
 *  The copy sent on 31 December 2026 was checked on 1 January 2027. */
export const FILED_RECEIPT_LIVE: boolean = true;

const TEST_INBOX = 'hello@mtdbuddy.com';
const UNIQUE_VIOLATION = '23505';
const DAY_MS = 86_400_000;

type Filing = { user_id: string; period_start: string; period_end: string };

const day = (d: Date) => d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
const isoDay = (iso: string) => day(new Date(`${iso.slice(0, 10)}T00:00:00Z`));

/** What comes after the period that was filed. Ten days of slack because
 *  calendar quarters end up to five days before the standard ones. */
export function whatIsNext(periodEnd: string): { text: string } {
  const end = new Date(`${periodEnd.slice(0, 10)}T00:00:00Z`);
  // The tax year the period sits in: 6 April onwards belongs to the new one.
  const y = end.getUTCFullYear();
  const taxYearStart = end.getTime() >= Date.UTC(y, 3, 6) ? y : y - 1;
  const next = quartersForTaxYear(taxYearStart).find(q => q.periodEnd.getTime() > end.getTime() + 10 * DAY_MS);
  return {
    text: next
      ? `Your next update covers 6 April ${taxYearStart} to ${day(next.periodEnd)}. It is due by <strong>${next.deadlineLabel}</strong>. Add income and expenses as they happen and there is less to do then.`
      : `That was the last update for this tax year. What is left is your tax return, due by <strong>${finalDeclarationFor(taxYearStart).deadlineLabel}</strong>.`,
  };
}

export function filedReceiptSubject(f: Pick<Filing, 'period_end'>): string {
  return `HMRC has your update for the period to ${isoDay(f.period_end)}`;
}

export function filedReceiptHtml({ firstName, filing, optOutUrl }: { firstName: string; filing: Pick<Filing, 'period_start' | 'period_end'>; optOutUrl: string }): string {
  const p = 'margin:0 0 12px;font-size:15px;color:#4A4035;line-height:1.6';
  const friend = 'https://mtdbuddy.com/?utm_source=friend&utm_medium=email&utm_campaign=exp-e-261231-01';
  return `<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:0;background:#F0EBE1;font-family:'DM Sans',Arial,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#F0EBE1;padding:40px 20px">
    <tr><td align="center">
      <table width="560" cellpadding="0" cellspacing="0" style="max-width:100%;background:#FDFCF8;border-radius:16px;border:1px solid #DDD5C8;overflow:hidden">
        <tr><td style="background:#1C1208;padding:28px 40px">
          <p style="margin:0;font-size:22px;font-weight:700;color:#E0A070;font-family:Georgia,serif">MTD Buddy</p>
        </td></tr>
        <tr><td style="padding:40px">
          <p style="margin:0 0 12px;font-size:22px;font-weight:700;color:#1C1208;font-family:Georgia,serif">Hi ${firstName}, HMRC has your update.</p>
          <p style="${p}">HMRC accepted your quarterly update for ${isoDay(filing.period_start)} to <strong>${isoDay(filing.period_end)}</strong>. There is nothing more to do for this period, and nothing to pay because of it.</p>
          <p style="${p}">${whatIsNext(filing.period_end).text}</p>
          <p style="margin:0 0 24px;font-size:15px;color:#4A4035;line-height:1.6">Spotted a mistake? Correct your records. Each update covers the whole tax year so far, so the correction goes to HMRC with your next one.</p>
          <a href="https://mtdbuddy.com/dashboard/individual/history?utm_source=email&utm_medium=product&utm_campaign=filed-receipt" style="display:inline-block;background:#A04E1C;color:#FDFCF8;text-decoration:none;font-size:14px;font-weight:600;padding:14px 28px;border-radius:50px">See what was sent</a>
          <p style="margin:28px 0 0;padding-top:20px;border-top:1px solid #F0EBE1;font-size:14px;color:#4A4035;line-height:1.6">Know another sole trader or landlord who has to do this? Forward them this link: <a href="${friend}" style="color:#A04E1C;font-weight:600">mtdbuddy.com</a>. It is free for people who file their own tax.</p>
        </td></tr>
        <tr><td style="padding:20px 40px;border-top:1px solid #F0EBE1">
          <p style="margin:0 0 6px;font-size:12px;color:#6B6256">MTD Buddy is a product of Finance Panda Limited · <a href="https://mtdbuddy.com" style="color:#6B6256">mtdbuddy.com</a></p>
          <p style="margin:0;font-size:12px;color:#6B6256">You are receiving this because you sent an update with MTD Buddy. <a href="${optOutUrl}" style="color:#6B6256;text-decoration:underline">Unsubscribe from these emails</a>.</p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;
}

/** One claim row, one send. The claim is what stops a repeated cron run from
 *  mailing twice; a failed send keeps its row, marked failed. */
async function sendOnce(to: string, campaign: string, subject: string, html: string): Promise<'sent' | 'skipped' | 'failed'> {
  const claim = await supabase.from('email_sends').insert({ email: to, campaign, status: 'sent' });
  if (claim.error) {
    if (claim.error.code === UNIQUE_VIOLATION) return 'skipped';
    throw new Error(`Could not claim the send: ${claim.error.message}`);
  }
  try {
    const res = await new Resend(process.env.RESEND_API_KEY).emails.send({
      from: MAIL_FROM, to, subject, html,
      headers: {
        'List-Unsubscribe': `<${unsubscribeApiUrl(to)}>, <mailto:hello@mtdbuddy.com?subject=Unsubscribe>`,
        'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click',
      },
    });
    if (res.error) throw new Error(res.error.message);
    return 'sent';
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.error(`[filed-receipt] send failed: ${message}`);
    await supabase.from('email_sends').update({ status: 'failed', error: message.slice(0, 500) }).eq('email', to).eq('campaign', campaign);
    return 'failed';
  }
}

export async function runFiledReceipts(now: Date = new Date()): Promise<CronResult> {
  if (!FILED_RECEIPT_LIVE) {
    const sample = { period_start: '2026-04-06', period_end: '2027-01-05' };
    const outcome = await sendOnce(TEST_INBOX, 'filed-receipt-test', `[Test] ${filedReceiptSubject(sample)}`,
      filedReceiptHtml({ firstName: 'there', filing: sample, optOutUrl: unsubscribeUrl(TEST_INBOX) }));
    return { status: outcome === 'failed' ? 502 : 200, body: { live: false, test: outcome } };
  }

  const filings = await supabase
    .from('sa_filings')
    .select('user_id, period_start, period_end')
    .eq('filing_type', 'quarterly')
    .is('client_id', null)
    .gte('submitted_at', new Date(now.getTime() - 3 * DAY_MS).toISOString());
  if (filings.error) return { status: 500, body: { error: 'Failed to read filings' } };
  const list = (filings.data ?? []) as Filing[];
  if (list.length === 0) return { status: 200, body: { sent: 0 } };

  const people = await supabase
    .from('profiles')
    .select('id, email, name, account_type')
    .in('id', Array.from(new Set(list.map(f => f.user_id))))
    .eq('reminder_opt_out', false)
    .not('email', 'is', null);
  if (people.error) return { status: 500, body: { error: 'Failed to read profiles' } };

  const count = { sent: 0, skipped: 0, failed: 0 };
  for (const p of people.data ?? []) {
    const email = (p.email ?? '').trim();
    if (!email || p.account_type === 'agent') continue;
    for (const f of list.filter(x => x.user_id === p.id)) {
      // Two businesses share a period, and so one email.
      const outcome = await sendOnce(email, `filed-receipt:${f.period_end}`, filedReceiptSubject(f),
        filedReceiptHtml({ firstName: firstNameOf(p.name), filing: f, optOutUrl: unsubscribeUrl(email) }));
      count[outcome]++;
    }
  }
  return { status: 200, body: { live: true, ...count } };
}
