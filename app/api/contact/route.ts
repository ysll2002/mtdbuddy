import { NextRequest, NextResponse } from 'next/server';
import { sendContactMessage } from '@/lib/email';
import { looksLikeEmail } from '@/lib/account-email';

const line = (v: unknown, max: number) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, max) : '');

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null) as { name?: unknown; email?: unknown; message?: unknown } | null;
  const name = line(body?.name, 120);
  const email = line(body?.email, 254);
  const message = typeof body?.message === 'string' ? body.message.trim().slice(0, 10_000) : '';

  if (!name || !email || !message) {
    return NextResponse.json({ error: 'All fields are required' }, { status: 400 });
  }
  if (!looksLikeEmail(email)) {
    return NextResponse.json({ error: 'Enter a valid email address.' }, { status: 400 });
  }

  try {
    await sendContactMessage({ name, email, message });
    return NextResponse.json({ success: true });
  } catch (err) {
    // No `error` text for the visitor: the form shows its own message, in
    // their language, when the answer is not ok.
    console.error('[contact] message not sent', err instanceof Error ? err.message : err);
    return NextResponse.json({ code: 'not_sent' }, { status: 502 });
  }
}
