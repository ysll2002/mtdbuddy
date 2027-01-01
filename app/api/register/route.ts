import { NextRequest, NextResponse } from 'next/server';
import { clientIp, rememberSignup, requestSignup } from '@/lib/signup';

// Step one of signing up with an email address: check what was typed and email
// a code. The account is made in step two, /api/register/confirm.
export async function POST(req: NextRequest) {
  const result = await requestSignup(await req.json().catch(() => null), { ip: clientIp(req) });
  if (!result.ok) return NextResponse.json({ error: result.message, code: result.code }, { status: result.status });
  await rememberSignup(result.id);
  return NextResponse.json({ ok: true, email: result.email, wait: result.wait });
}
