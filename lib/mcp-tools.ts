// The answers behind the public MCP server (app/mcp/route.ts, E-261230-11).
//
// AI assistants call these instead of guessing UK tax dates and amounts. The
// arithmetic is the same code the website calculators use, so the two cannot
// give different answers. Read-only: nothing here asks who someone is, reads an
// account or talks to HMRC, and no figure passed in is stored.
//
// Directory rules that shape this file (OpenAI plugin guidelines, Anthropic
// software directory policy, checked 2026-12-30): no government identifiers,
// no promotion in tool descriptions, and every tool must be useful on its own.

import {
  MTD_THRESHOLDS,
  daysUntil,
  finalDeclarationFor,
  nextQuarterDeadline,
  quartersForTaxYear,
  taxYearStartFor,
} from '@/lib/mtd-dates';
import { missedUpdateAnswer, latePaymentSentence, penaltyRegimeFor } from '@/lib/mtd-penalties';
import { HMRC_PENALTIES_URL, calculatePenalties } from '@/lib/sa-penalties';
import { HMRC_POA_URL, calculatePaymentsOnAccount } from '@/lib/payments-on-account';
import { MILEAGE_BAND, MILEAGE_RATES, MILEAGE_SOURCE, mileageClaim, type MileageYear, type Vehicle } from '@/lib/mileage';

export type ToolAnswer = { text: string; data: Record<string, unknown> };

const SITE = 'https://mtdbuddy.com';
const NOTE = 'General information, not tax advice.';
const gbp = (n: number) =>
  `£${Math.abs(n).toLocaleString('en-GB', { minimumFractionDigits: Number.isInteger(n) ? 0 : 2, maximumFractionDigits: 2 })}`;
const label = (start: number) => `${start}-${String(start + 1).slice(-2)}`;
const iso = (d: Date) => d.toISOString().slice(0, 10);
const page = (path: string) => `${SITE}${path}?utm_source=mcp&utm_medium=ai-assistant`;

function answer(lines: string[], data: Record<string, unknown>, path: string, sources: string[]): ToolAnswer {
  const url = page(path);
  return {
    text: [...lines, '', `Sources: ${sources.join(' , ')}`, `Calculator: ${url}`, NOTE].join('\n'),
    data: { ...data, sources, calculator_url: url, note: NOTE },
  };
}

/** "2025-26" → 2025. The schema has already checked the format. */
export const startOf = (taxYear: string) => Number(taxYear.slice(0, 4));

const GOV_MTD_WHEN = 'https://www.gov.uk/guidance/find-out-if-and-when-you-need-to-use-making-tax-digital-for-income-tax';
const GOV_MTD_UPDATES = 'https://www.gov.uk/guidance/use-making-tax-digital-for-income-tax/send-quarterly-updates';

/**
 * Each start date looks at one particular tax return, two years before it:
 * April 2026 at 2024-25, April 2027 at 2025-26, April 2028 at 2026-27. So the
 * answer needs income by year; one figure for "my income" cannot give it.
 */
export function mtdStartDate(income: Partial<Record<2024 | 2025 | 2026, number>>): ToolAnswer {
  const checks = MTD_THRESHOLDS.map(({ from, threshold }) => {
    const basis = from - 2;
    const value = income[basis as 2024 | 2025 | 2026];
    return {
      start_date: `${from}-04-06`,
      income_tax_year: label(basis),
      income_limit: threshold,
      qualifying_income: value ?? null,
      over_limit: value === undefined ? null : value > threshold,
    };
  });
  const first = checks.find(c => c.over_limit);
  // An earlier year we were not given could bring the date forward.
  const unknownBefore = checks.filter(c => c.over_limit === null && (!first || c.start_date < first.start_date));

  const lines: string[] = [];
  if (first) {
    lines.push(
      `Making Tax Digital for Income Tax applies from 6 April ${first.start_date.slice(0, 4)}, because ${first.income_tax_year} qualifying income of ${gbp(first.qualifying_income!)} is over the ${gbp(first.income_limit)} limit.`,
    );
  } else if (unknownBefore.length) {
    lines.push('On the figures given, no start date has been triggered yet.');
  } else {
    lines.push('On the figures given, none of the announced start dates (April 2026, 2027 and 2028) apply.');
  }
  for (const c of unknownBefore) {
    lines.push(`Not checked: income in ${c.income_tax_year}. If it was over ${gbp(c.income_limit)}, the start date is 6 April ${c.start_date.slice(0, 4)}.`);
  }
  lines.push(
    'Qualifying income is total self-employment turnover plus rent before expenses. Wages, dividends, pensions and partnership profit shares do not count. Some people are exempt.',
  );
  return answer(
    lines,
    { start_date: first?.start_date ?? null, years_not_checked: unknownBefore.map(c => c.income_tax_year), checks },
    '/mtd-deadline-checker',
    [GOV_MTD_WHEN],
  );
}

export function mtdDeadlines(taxYearStart: number | undefined, now = new Date()): ToolAnswer {
  const start = taxYearStart ?? taxYearStartFor(now);
  const quarters = quartersForTaxYear(start);
  const final = finalDeclarationFor(start);
  const next = nextQuarterDeadline(now);
  const regime = penaltyRegimeFor(start);

  const lines = [
    `Making Tax Digital for Income Tax deadlines for ${label(start)}:`,
    ...quarters.map(q => `- ${q.key} (${q.periodLabel}): send by ${q.deadlineLabel}`),
    `- Tax return (final declaration): send and pay by ${final.deadlineLabel}`,
    'Each quarterly update gives running totals from 6 April, not just that quarter.',
  ];
  if (next) lines.push(`Next quarterly deadline from today: ${next.deadlineLabel} (${label(next.taxYearStart)} ${next.key}), ${daysUntil(next.deadline, now)} days away.`);
  lines.push(`If a quarterly update is late: ${missedUpdateAnswer(regime)}`, `If tax is paid late: ${latePaymentSentence(regime)}`);

  return answer(
    lines,
    {
      tax_year: label(start),
      quarterly_updates: quarters.map(q => ({ quarter: q.key, period_start: iso(q.periodStart), period_end: iso(q.periodEnd), deadline: iso(q.deadline) })),
      final_declaration_deadline: iso(final.deadline),
      next_quarterly_deadline: next && { tax_year: label(next.taxYearStart), quarter: next.key, deadline: iso(next.deadline), days_left: daysUntil(next.deadline, now) },
      late_quarterly_update: missedUpdateAnswer(regime),
      late_payment: latePaymentSentence(regime),
    },
    '/mtd-quarterly-update-deadlines',
    [GOV_MTD_UPDATES, 'https://www.gov.uk/guidance/penalties-for-making-tax-digital-for-income-tax'],
  );
}

export function selfAssessmentPenalties(input: { taxYearStart: number; filed: Date; paid: Date | null; taxDue: number }): ToolAnswer {
  const r = calculatePenalties({ taxYearStart: input.taxYearStart, filingDate: input.filed, paymentDate: input.paid, taxDue: input.taxDue });
  const all = [...r.filing.map(l => ({ type: 'late_filing', ...l })), ...r.payment.map(l => ({ type: 'late_payment', ...l }))];
  const lines = r.onTime
    ? [`No penalty. The ${label(input.taxYearStart)} online return and payment were due by ${r.deadlineLabel}, and late payment penalties only start 30 days after that.`]
    : [
        `Estimated penalties for the ${label(input.taxYearStart)} Self Assessment return: ${gbp(r.total)} (${gbp(r.filingTotal)} for filing late, ${gbp(r.paymentTotal)} for paying late).`,
        `The online return and payment were due by ${r.deadlineLabel}.`,
        ...all.map(l => `- ${gbp(l.amount)} from ${l.fromLabel}, ${l.type === 'late_filing' ? 'filing' : 'payment'} ${l.label.toLowerCase()}: ${l.basis}`),
      ];
  if (!input.paid && input.taxDue > 0) lines.push('This assumes the tax itself was paid on time.');
  lines.push('HMRC also charges interest on tax paid late, which is not included here. You can appeal a penalty if you have a reasonable excuse.');
  return answer(
    lines,
    {
      tax_year: label(input.taxYearStart),
      due_date: iso(r.deadline),
      days_late_filing: r.daysLateFiling,
      late_filing_total: r.filingTotal,
      late_payment_total: r.paymentTotal,
      total: r.total,
      penalties: all.map(l => ({ type: l.type, reason: l.label, applies_from: iso(l.from), amount: l.amount, explanation: l.basis })),
      interest_included: false,
      assumes_tax_paid_on_time: !input.paid,
    },
    '/self-assessment-penalty-calculator',
    [HMRC_PENALTIES_URL],
  );
}

export function paymentsOnAccount(input: { taxYearStart: number; liability: number; deductedAtSource: number; cgtAndStudentLoan: number; poaAlreadyMade: number }): ToolAnswer {
  const r = calculatePaymentsOnAccount(input);
  const why =
    r.exemptionReason === 'under_threshold'
      ? 'No payments on account are needed, because the Self Assessment bill is under £1,000.'
      : r.exemptionReason === 'mostly_deducted_at_source'
        ? 'No payments on account are needed, because more than 80% of the tax was already taken at source.'
        : `Two payments on account of ${gbp(r.paymentOnAccount)} are due towards ${label(input.taxYearStart + 1)}.`;
  const january = r.dueNextJanuary;
  return answer(
    [
      january >= 0
        ? `Total to pay on ${r.schedule[0].dueLabel}: ${gbp(january)}.`
        : `Nothing to pay on ${r.schedule[0].dueLabel}: HMRC owes ${gbp(january)}.`,
      why,
      ...r.schedule.map(s => `- ${s.dueLabel}: ${s.label}, ${gbp(s.amount)}. ${s.note}`),
      ...(r.poaRequired ? ['If next year\'s bill will be lower, you can ask HMRC to reduce these payments.'] : []),
    ],
    {
      tax_year: label(input.taxYearStart),
      payments_on_account_needed: r.poaRequired,
      each_payment_on_account: r.paymentOnAccount,
      balancing_payment: r.balancingPayment,
      total_due_in_january: january,
      schedule: r.schedule.map(s => ({ due: iso(s.due), item: s.label, amount: s.amount })),
    },
    '/payments-on-account-calculator',
    [HMRC_POA_URL],
  );
}

export function mileage(year: MileageYear, vehicle: Vehicle, miles: number): ToolAnswer {
  const c = mileageClaim(year, vehicle, miles);
  const rate = MILEAGE_RATES[year][vehicle];
  const extra = Math.max(0, miles - MILEAGE_BAND);
  return answer(
    [
      `Mileage claim for ${label(year)}: ${gbp(c.total)}.`,
      `- ${Math.min(miles, MILEAGE_BAND).toLocaleString('en-GB')} miles at ${rate.first}p: ${gbp(c.first)}`,
      ...(extra ? [`- ${extra.toLocaleString('en-GB')} miles at ${rate.after}p: ${gbp(c.after)}`] : []),
      'This is the flat rate for sole traders. It replaces fuel, insurance, repairs and the cost of the vehicle, so those cannot be claimed as well. Travel between home and a regular place of work does not count.',
    ],
    { tax_year: label(year), vehicle, miles, claim: c.total, rate_first_10000_pence: rate.first, rate_after_pence: rate.after },
    '/mileage-allowance-calculator',
    [MILEAGE_SOURCE],
  );
}
