import { after } from 'next/server';
import { createMcpHandler } from 'mcp-handler';
import { z } from 'zod';
import { track } from '@/lib/analytics';
import {
  mileage,
  mtdDeadlines,
  mtdStartDate,
  paymentsOnAccount,
  selfAssessmentPenalties,
  startOf,
  type ToolAnswer,
} from '@/lib/mcp-tools';

// The public MCP server: https://mtdbuddy.com/mcp (E-261230-11).
//
// Lets ChatGPT, Claude and other assistants use our calculators in a chat. No
// sign-in, read-only, no personal data. Not under /api, which robots.ts blocks.
// Setup steps for people are on /ai-assistants.

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const TOOL_NAMES = new Set([
  'check_mtd_start_date',
  'get_mtd_deadlines',
  'calculate_self_assessment_penalties',
  'calculate_payments_on_account',
  'calculate_mileage_claim',
]);

const READ_ONLY = { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false };

const money = z.number().min(0).max(100_000_000);
const date = z.iso.date();
const utc = (s: string) => new Date(`${s}T00:00:00Z`);

const reply = (a: ToolAnswer) => ({ content: [{ type: 'text' as const, text: a.text }], structuredContent: a.data });

const handler = createMcpHandler(
  server => {
    server.registerTool(
      'check_mtd_start_date',
      {
        title: 'Check when Making Tax Digital starts',
        description:
          'Work out from which date a UK sole trader or landlord must use Making Tax Digital (MTD) for Income Tax. Each start date depends on qualifying income in one particular tax year. Qualifying income is self-employment turnover plus rent, before expenses. Works from one, two or three years of income.',
        inputSchema: z
          .object({
            income_2024_25: money.optional().describe('Qualifying income in pounds for 6 April 2024 to 5 April 2025. Decides the April 2026 start.'),
            income_2025_26: money.optional().describe('Qualifying income in pounds for 6 April 2025 to 5 April 2026. Decides the April 2027 start.'),
            income_2026_27: money.optional().describe('Qualifying income in pounds for 6 April 2026 to 5 April 2027. Decides the April 2028 start.'),
          })
          .refine(v => Object.values(v).some(x => x !== undefined), 'Give qualifying income for at least one tax year.'),
        annotations: { title: 'Check when Making Tax Digital starts', ...READ_ONLY },
      },
      async v => reply(mtdStartDate({ 2024: v.income_2024_25, 2025: v.income_2025_26, 2026: v.income_2026_27 })),
    );

    server.registerTool(
      'get_mtd_deadlines',
      {
        title: 'Get Making Tax Digital deadlines',
        description:
          'Get the four quarterly update deadlines and the tax return deadline for Making Tax Digital for Income Tax in the UK, the next deadline from today, and what happens if one is missed.',
        inputSchema: z.object({
          tax_year: z.enum(['2026-27', '2027-28', '2028-29']).optional().describe('UK tax year. Leave out for the current one.'),
        }),
        annotations: { title: 'Get Making Tax Digital deadlines', ...READ_ONLY },
      },
      async v => reply(mtdDeadlines(v.tax_year ? startOf(v.tax_year) : undefined)),
    );

    server.registerTool(
      'calculate_self_assessment_penalties',
      {
        title: 'Calculate late Self Assessment penalties',
        description:
          'Estimate HMRC penalties for sending an online Self Assessment tax return late, paying the tax late, or both. Interest is not included. Covers tax years 2021-22 to 2025-26.',
        inputSchema: z.object({
          tax_year: z.enum(['2021-22', '2022-23', '2023-24', '2024-25', '2025-26']).describe('Tax year of the return. 2025-26 is due by 31 January 2027.'),
          filing_date: date.describe('Date the return was or will be sent, as YYYY-MM-DD.'),
          tax_due: money.describe('Tax owed for the year in pounds. Use 0 if none.'),
          payment_date: date.optional().describe('Date the tax was or will be paid, as YYYY-MM-DD. Leave out only if it was paid on time or no tax was owed.'),
        }),
        annotations: { title: 'Calculate late Self Assessment penalties', ...READ_ONLY },
      },
      async v =>
        reply(
          selfAssessmentPenalties({
            taxYearStart: startOf(v.tax_year),
            filed: utc(v.filing_date),
            paid: v.payment_date ? utc(v.payment_date) : null,
            taxDue: v.tax_due,
          }),
        ),
    );

    server.registerTool(
      'calculate_payments_on_account',
      {
        title: 'Calculate payments on account',
        description:
          'Work out what a UK Self Assessment taxpayer pays on 31 January and 31 July, including payments on account towards the next year.',
        inputSchema: z.object({
          tax_year: z.enum(['2022-23', '2023-24', '2024-25', '2025-26', '2026-27']).describe('Tax year the bill is for.'),
          tax_bill: money.describe('Income Tax and Class 4 National Insurance owed through Self Assessment for that year, in pounds, before taking off payments on account already made. Leave out Capital Gains Tax and Student Loan.'),
          tax_taken_at_source: money.default(0).describe('Tax already taken for that year, for example through PAYE or CIS, in pounds.'),
          capital_gains_tax_and_student_loan: money.default(0).describe('Capital Gains Tax and Student Loan repayments due through Self Assessment, in pounds.'),
          payments_on_account_made: money.default(0).describe('Payments on account already made towards that year, in pounds.'),
        }),
        annotations: { title: 'Calculate payments on account', ...READ_ONLY },
      },
      async v =>
        reply(
          paymentsOnAccount({
            taxYearStart: startOf(v.tax_year),
            liability: v.tax_bill,
            deductedAtSource: v.tax_taken_at_source,
            cgtAndStudentLoan: v.capital_gains_tax_and_student_loan,
            poaAlreadyMade: v.payments_on_account_made,
          }),
        ),
    );

    server.registerTool(
      'calculate_mileage_claim',
      {
        title: 'Calculate a mileage claim',
        description:
          'Work out the flat rate mileage expense a self-employed person in the UK can claim. The car and van rate changed from 45p to 55p a mile on 6 April 2026.',
        inputSchema: z.object({
          tax_year: z.enum(['2025-26', '2026-27']).describe('Tax year the miles were driven in.'),
          vehicle: z.enum(['car_or_van', 'motorcycle']),
          business_miles: z.number().min(0).max(1_000_000).describe('Business miles driven in that tax year.'),
        }),
        annotations: { title: 'Calculate a mileage claim', ...READ_ONLY },
      },
      async v => reply(mileage(startOf(v.tax_year) as 2025 | 2026, v.vehicle === 'motorcycle' ? 'motorcycle' : 'car', v.business_miles)),
    );
  },
  {
    serverInfo: { name: 'mtd-buddy', version: '1.0.0' },
    // The tools only change when we deploy. Offering to announce changes made
    // assistants hold a connection open until Vercel cut it off after 300
    // seconds, as an error.
    capabilities: { tools: { listChanged: false } },
    maxSubscriptions: 0,
  },
);

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Accept, Authorization, Mcp-Session-Id, Mcp-Protocol-Version, Mcp-Method, Mcp-Name, Last-Event-ID',
};

const MAX_BODY = 64 * 1024;

/** Which tool was used and by which assistant. Never the figures. */
function record(body: string, req: Request) {
  let messages: unknown;
  try { messages = JSON.parse(body); } catch { return; }
  for (const m of (Array.isArray(messages) ? messages : [messages]).slice(0, 10)) {
    if (m?.method !== 'tools/call' || !TOOL_NAMES.has(m?.params?.name)) continue;
    const tool = m.params.name as string;
    const agent = (req.headers.get('user-agent') ?? '').slice(0, 120);
    // scripts/check-mcp.mjs announces itself; keep our own checks out of the count.
    const props = agent === 'mtdbuddy-check' ? { tool, agent, bot: true } : { tool, agent };
    after(() => track({ name: 'mcp_tool_called', path: '/mcp', props }));
  }
}

async function serve(req: Request): Promise<Response> {
  // Someone opened the address in a browser: show them the setup page. Assistants
  // never ask for text/html, and still get the protocol's 405 on GET.
  if (req.method === 'GET' && req.headers.get('accept')?.includes('text/html')) {
    return new Response(null, { status: 307, headers: { Location: '/ai-assistants', 'Cache-Control': 'no-store', Vary: 'Accept' } });
  }
  let forwarded = req;
  if (req.method === 'POST') {
    const body = await req.text();
    if (body.length > MAX_BODY) return new Response('Request too large', { status: 413, headers: CORS });
    record(body, req);
    forwarded = new Request(req.url, { method: 'POST', headers: req.headers, body });
  }
  const res = await handler(forwarded);
  const headers = new Headers(res.headers);
  for (const [k, v] of Object.entries(CORS)) headers.set(k, v);
  return new Response(res.body, { status: res.status, headers });
}

export { serve as GET, serve as POST, serve as DELETE };
export const OPTIONS = () => new Response(null, { status: 204, headers: CORS });
