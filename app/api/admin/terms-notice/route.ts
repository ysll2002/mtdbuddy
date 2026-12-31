import { NextRequest, NextResponse } from 'next/server';
import { Resend } from 'resend';
import { supabaseAdmin as supabase } from '@/lib/supabase-admin';
import { MAIL_FROM } from '@/lib/brand';
import {
  TERMS_CAMPAIGN, TERMS_LIVE_AT, TERMS_SEND_BY, TERMS_SUBJECT,
  isTestAddress, termsNoticeHtml, termsNoticeText,
} from '@/lib/terms-notice-email';

// One-off notice of the 30 December 2026 Terms change (lib/terms-notice-email.ts).
//
//   GET  ?key=<AGENT_METRICS_KEY>                     counts only, sends nothing
//   POST ?key=…  { "test": true }                     one copy to hello@
//   POST ?key=…  { "confirm": "SEND-<remaining>" }    sends to everyone left
//
// The token carries the number still to send, so it stops matching if the list
// changes after the dry run. Nobody can get it twice: a row in email_sends is
// claimed before each send.

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 300;

/** Resend accepts a limited number of requests a second. */
const GAP_MS = 600;

function unauthorised(req: NextRequest): NextResponse | null {
  const expected = process.env.AGENT_METRICS_KEY;
  if (!expected) return NextResponse.json({ error: 'AGENT_METRICS_KEY is not configured.' }, { status: 503 });
  if (req.nextUrl.searchParams.get('key') !== expected) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  return null;
}

type Person = { email: string; name: string | null };

async function audience(): Promise<{ all: number; testAccounts: number; alreadySent: number; remaining: Person[] }> {
  const profiles = await supabase
    .from('profiles').select('email, name')
    .lt('created_at', TERMS_LIVE_AT).not('email', 'is', null);
  if (profiles.error) throw new Error(`profiles: ${profiles.error.message}`);
  const sends = await supabase.from('email_sends').select('email').eq('campaign', TERMS_CAMPAIGN);
  if (sends.error) throw new Error(`email_sends: ${sends.error.message}`);

  const claimed = new Set((sends.data ?? []).map(r => String(r.email).toLowerCase()));
  const people = (profiles.data ?? [])
    .map(p => ({ email: String(p.email).trim(), name: p.name as string | null }))
    .filter(p => p.email);
  const real = people.filter(p => !isTestAddress(p.email));
  const remaining = real.filter(p => !claimed.has(p.email.toLowerCase()));
  return {
    all: people.length,
    testAccounts: people.length - real.length,
    alreadySent: real.length - remaining.length,
    remaining,
  };
}

function message(to: string, name: string | null, subject = TERMS_SUBJECT) {
  return { from: MAIL_FROM, to, subject, html: termsNoticeHtml(name), text: termsNoticeText(name) };
}

export async function GET(req: NextRequest) {
  const denied = unauthorised(req);
  if (denied) return denied;
  try {
    const { remaining, ...counts } = await audience();
    return NextResponse.json({ dryRun: true, subject: TERMS_SUBJECT, ...counts, remaining: remaining.length, confirm: `SEND-${remaining.length}` });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : String(err) }, { status: 503 });
  }
}

export async function POST(req: NextRequest) {
  const denied = unauthorised(req);
  if (denied) return denied;
  if (!process.env.RESEND_API_KEY) return NextResponse.json({ error: 'RESEND_API_KEY is not configured.' }, { status: 503 });
  const body = await req.json().catch(() => ({})) as { test?: boolean; confirm?: string };
  const resend = new Resend(process.env.RESEND_API_KEY);

  if (body.test === true) {
    const res = await resend.emails.send(message('hello@mtdbuddy.com', null, `[Test] ${TERMS_SUBJECT}`));
    if (res.error) return NextResponse.json({ error: res.error.message }, { status: 502 });
    return NextResponse.json({ ok: true, test: true });
  }

  if (Date.now() >= Date.parse(TERMS_SEND_BY)) {
    return NextResponse.json({ error: 'Too late: the effective date in the email would be under 14 days away.' }, { status: 409 });
  }

  let remaining: Person[];
  try {
    ({ remaining } = await audience());
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : String(err) }, { status: 503 });
  }
  if (remaining.length === 0) return NextResponse.json({ ok: true, sent: 0, remaining: 0 });
  if (body.confirm !== `SEND-${remaining.length}`) {
    return NextResponse.json({ error: 'confirm does not match the current list. Run the GET first.' }, { status: 409 });
  }

  let sent = 0;
  let skipped = 0;
  const errors: string[] = [];
  for (const { email, name } of remaining) {
    const claim = await supabase.from('email_sends').insert({ email, campaign: TERMS_CAMPAIGN, status: 'sent' });
    if (claim.error) {
      if (claim.error.code === '23505') { skipped++; continue; }
      errors.push(`claim: ${claim.error.message}`);
      continue;
    }
    try {
      const res = await resend.emails.send(message(email, name));
      if (res.error) throw new Error(res.error.message);
      sent++;
    } catch (err) {
      const text = (err instanceof Error ? err.message : String(err)).slice(0, 500);
      errors.push(text);
      await supabase.from('email_sends').update({ status: 'failed', error: text })
        .eq('email', email).eq('campaign', TERMS_CAMPAIGN);
    }
    await new Promise(r => setTimeout(r, GAP_MS));
  }
  console.log(`[terms-notice] sent ${sent}, skipped ${skipped}, failed ${errors.length}`);
  return NextResponse.json({ ok: errors.length === 0, sent, skipped, failed: errors.length, errors: Array.from(new Set(errors)) });
}
