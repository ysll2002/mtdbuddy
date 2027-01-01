import { NextResponse } from 'next/server';
import { auth } from '@/auth';
import { supabaseAdmin as supabase } from '@/lib/supabase-admin';
import { allRows } from '@/lib/all-rows';

// GET /api/profile/export — the customer downloads everything MTD Buddy holds on
// them: profile, tax IDs, business records, HMRC filings and any bank
// connections made before bank linking was removed. Access tokens are
// redacted (they belong to MTD Buddy's OAuth session, not the customer's own
// records) but every field that represents their business data is included so
// they can migrate elsewhere. Required by the HMRC MTD-ITSA production checklist
// item on customer record ownership + export. An accounting firm also gets its
// client list, which the client_id on its records and filings refers to.
export async function GET() {
  const session = await auth();
  if (!session?.user?.profileId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const profileId = session.user.profileId;

  const [profileRes, hmrcRes, banksRes, clientsRes, filingsRes, recordsRes] = await Promise.all([
    supabase.from('profiles').select('id, name, email, account_type, firm_name, created_at').eq('id', profileId).maybeSingle(),
    supabase.from('hmrc_connections').select('nino, vrn, business_id, connected_at, token_expires_at').eq('user_id', profileId).maybeSingle(),
    supabase.from('bank_connections').select('provider, account_id, account_name, connected_at').eq('user_id', profileId),
    allRows((a, b) => supabase.from('agent_clients').select('id, display_name, client_type, nino, postcode, vrn, vat_reg_date, itsa_status, vat_status, created_at').eq('agent_user_id', profileId).order('created_at').order('id').range(a, b)),
    allRows((a, b) => supabase.from('sa_filings').select('*').eq('user_id', profileId).order('created_at', { ascending: false }).order('id').range(a, b)),
    allRows((a, b) => supabase.from('business_records').select('client_id, txn_date, description, amount, category, expense_bucket, income_source, property_bucket, property_id, business_id, source, created_at').eq('user_id', profileId).order('txn_date', { ascending: true }).order('id').range(a, b)),
  ]);
  // The file says it holds everything, so a part that could not be read must
  // not leave as an empty list.
  const failed = [profileRes, hmrcRes, banksRes, clientsRes, filingsRes, recordsRes].find(r => r.error);
  if (failed) {
    console.error('[export] could not read everything', failed.error?.message);
    return NextResponse.json({ error: 'export_failed' }, { status: 500 });
  }

  const bundle = {
    exported_at:  new Date().toISOString(),
    exported_by:  'MTD Buddy (https://mtdbuddy.com)',
    schema_version: 2,
    notice: 'This file contains every record MTD Buddy holds on your behalf. OAuth access tokens are omitted intentionally — they are session credentials, not your business data.',
    profile:            profileRes.data ?? null,
    hmrc_connection:    hmrcRes.data ?? null,
    business_records:   recordsRes.data ?? [],
    bank_connections:   banksRes.data ?? [],
    sa_filings:         filingsRes.data ?? [],
    ...(clientsRes.data?.length ? { clients: clientsRes.data } : {}),
  };

  const filename = `mtdbuddy-export-${new Date().toISOString().slice(0, 10)}.json`;
  return new NextResponse(JSON.stringify(bundle, null, 2), {
    headers: {
      'Content-Type':        'application/json; charset=utf-8',
      'Content-Disposition': `attachment; filename="${filename}"`,
      'Cache-Control':       'no-store',
    },
  });
}
