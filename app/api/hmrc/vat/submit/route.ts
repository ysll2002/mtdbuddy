import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/auth';
import { supabaseAdmin as supabase } from '@/lib/supabase-admin';
import { getValidToken, submitVatReturn, hmrcFailure, type VatReturnPayload } from '@/lib/hmrc';
import { jsonObject } from '@/lib/json-body';
import { clientFilingContext, AgentError } from '@/lib/agent';

const BOXES = [
  'vatDueSales', 'vatDueAcquisitions', 'totalVatDue', 'vatReclaimedCurrPeriod', 'netVatDue',
  'totalValueSalesExVAT', 'totalValuePurchasesExVAT', 'totalValueGoodsSuppliedExVAT', 'totalAcquisitionsExVAT',
] as const;

/** A whole VAT return, or null: nothing incomplete is sent to HMRC. */
async function readReturn(req: NextRequest): Promise<VatReturnPayload | null> {
  const p = await jsonObject<VatReturnPayload>(req);
  const whole = typeof p.periodKey === 'string' && !!p.periodKey && p.finalised === true
    && BOXES.every(k => typeof p[k] === 'number' && Number.isFinite(p[k]));
  return whole ? p as VatReturnPayload : null;
}
const incomplete = () => NextResponse.json({ error: 'The VAT return is not complete. Fill in every box and try again.' }, { status: 400 });

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const profileId = session.user.profileId;

  // ?clientId= : an agent submitting an authorised client's VAT return.
  const clientId = req.nextUrl.searchParams.get('clientId');
  if (clientId) {
    try {
      const { client, token } = await clientFilingContext(profileId, clientId, 'vat');
      const payload = await readReturn(req);
      if (!payload) return incomplete();
      return NextResponse.json(await submitVatReturn(client.vrn!, payload, token));
    } catch (err) {
      if (err instanceof AgentError) return NextResponse.json({ error: err.message, code: err.code }, { status: err.status });
      const { status, ...body } = hmrcFailure(err);
      return NextResponse.json(body, { status });
    }
  }

  const { data: hmrc } = await supabase
    .from('hmrc_connections')
    .select('vrn')
    .eq('user_id', profileId)
    .single();

  const vrn = hmrc?.vrn ?? (process.env.HMRC_ENV !== 'production' ? '999999999' : null);
  if (!vrn) return NextResponse.json({ error: 'Add your VAT number in your profile first.', code: 'NO_VRN' }, { status: 400 });

  const payload = await readReturn(req);
  if (!payload) return incomplete();

  try {
    const token = await getValidToken(profileId);
    const result = await submitVatReturn(vrn, payload, token);
    return NextResponse.json(result);
  } catch (err) {
    const { status, ...body } = hmrcFailure(err);
    return NextResponse.json(body, { status });
  }
}
