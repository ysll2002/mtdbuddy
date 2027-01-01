// Corrections to published articles, made when an article is shown. The rows in
// the database are left as they were written, so every correction is visible
// here. All links below were opened on 2027-01-01.

const GUIDANCE = 'https://www.gov.uk/guidance';

// Source links to GOV.UK pages that do not exist.
const LINKS: Record<string, string> = {
  [`${GUIDANCE}/check-if-you-can-get-an-exemption-from-making-tax-digital-for-income-tax`]:
    `${GUIDANCE}/find-out-if-you-can-get-an-exemption-from-making-tax-digital-for-income-tax`,
  [`${GUIDANCE}/vat-registration-thresholds-notice-7001`]:
    'https://www.gov.uk/government/publications/vat-notice-7001-should-i-be-registered-for-vat',
  [`${GUIDANCE}/vat-flat-rate-scheme`]: `${GUIDANCE}/flat-rate-scheme-for-small-businesses-vat-notice-733--2`,
  [`${GUIDANCE}/vat-registration-penalties`]: `${GUIDANCE}/late-registration-penalty-for-vat-notice-70041`,
};

// HMRC recognises software. It does not approve it, and its rules for software
// companies do not let us say that it does.
const WORDING: [string, string][] = [
  ['a bridging tool that is also HMRC-approved', 'a bridging tool that is also HMRC-recognised'],
  ['used alongside approved bridging software. Check the HMRC approved software list before filing.',
   'used alongside HMRC-recognised bridging software. Check HMRC&#39;s list of compatible software before filing.'],
  ["you must use software that is listed on HMRC's approved software list.", 'you must use software that HMRC lists as compatible.'],
  ['HMRC publishes a list of approved software products.', 'HMRC publishes a list of compatible software.'],
  ['HMRC maintains an approved software list on GOV.UK.', 'HMRC keeps a list of compatible software on GOV.UK.'],
  ['HMRC maintains a list of approved software providers on GOV.UK.', 'HMRC keeps a list of compatible software on GOV.UK.'],
  ['HMRC maintains a list of approved software providers on its website.', 'HMRC keeps a list of compatible software on GOV.UK.'],
];

// Dates and figures that were wrong when written, or that changed in April
// 2025. Sources: GOV.UK, "Use Making Tax Digital for Income Tax" and
// "Penalties for Making Tax Digital for Income Tax", read on 2027-01-01.
const FIGURES: [string, string][] = [
  // Updates are due on the 7th, not one month after the period ends.
  ['<strong>5 August 2026</strong> – Deadline for Quarter 1', '<strong>7 August 2026</strong> – Deadline for Quarter 1'],
  ['<strong>5 November 2026</strong> – Deadline for Quarter 2', '<strong>7 November 2026</strong> – Deadline for Quarter 2'],
  ['<strong>5 February 2027</strong> – Deadline for Quarter 3', '<strong>7 February 2027</strong> – Deadline for Quarter 3'],
  ['<strong>5 May 2027</strong> – Deadline for Quarter 4', '<strong>7 May 2027</strong> – Deadline for Quarter 4'],
  ['must be submitted by 5 August 2026.', 'must be submitted by 7 August 2026.'],
  ['with submissions due one month after each period ends.', 'with submissions due by 7 August, 7 November, 7 February and 7 May.'],
  // Late payment: 3%, 3% and 10% a year for 2026/27.
  ['<strong>First penalty:</strong> 2% of the unpaid tax', '<strong>First penalty:</strong> 3% of the unpaid tax'],
  ['<strong>Second penalty:</strong> A further 2% (making 4% total)', '<strong>Second penalty:</strong> A further 3% (making 6% total)'],
  ['an additional penalty of 4% per year accrues daily', 'an additional penalty of 10% per year accrues daily'],
  ['would already attract a £200 penalty before the daily rate begins', 'would already attract £300 in penalties before the daily rate begins'],
  ['starting at 2% of the outstanding amount after 15 days', 'starting at 3% of the outstanding amount after 15 days'],
  ['<li><strong>2% of the outstanding VAT</strong> if paid between 16 and 30 days late</li><li><strong>4% of the outstanding VAT</strong> if still unpaid after 30 days</li><li>A further <strong>daily rate of 4% per annum</strong>',
   '<li><strong>3% of the outstanding VAT</strong> if paid between 16 and 30 days late</li><li><strong>6% of the outstanding VAT</strong> if still unpaid after 30 days</li><li>A further <strong>daily rate of 10% per annum</strong>'],
  // Under Making Tax Digital a late tax return earns a point, like an update.
  ['<li><strong>Quarterly updates:</strong> The threshold is 4 points before a financial penalty applies.</li><li><strong>Annual end-of-period statement:</strong> The threshold is 2 points.</li><li><strong>Final declaration:</strong> The threshold is 2 points.</li>',
   '<li><strong>Quarterly updates and the tax return:</strong> The threshold is 4 points before a financial penalty applies.</li>'],
  ['Late final declarations are subject to the same penalty regime that applied to late Self Assessment returns: a £100 fixed penalty immediately after the 31 January deadline, with further daily and percentage-based penalties beyond three months.',
   'A late tax return earns a penalty point too, from your first year.'],
  // A summary, so no note can stand next to it.
  ['Yes, but the annual return is replaced by an End of Period Statement and a Final Declaration — not a traditional SA return.',
   'Yes. You send four quarterly updates during the year, then one tax return by 31 January, all through your software.'],
];

const corrected = (text: string) => [...WORDING, ...FIGURES].reduce((t, [from, to]) => t.replaceAll(from, to), text);

/** Takes a whole row or only some of its columns. */
export function correctedArticle<T extends object>(article: T): T {
  const row = { ...article } as Record<string, unknown>;
  for (const field of ['excerpt', 'content']) {
    if (typeof row[field] === 'string') row[field] = corrected(row[field]);
  }
  if (Array.isArray(row.sources)) {
    row.sources = row.sources.map(s => (s?.url && LINKS[s.url] ? { ...s, url: LINKS[s.url] } : s));
  }
  return row as T;
}

export type ArticleNote = { title: string; text: string; href: string; link: string };

// What changed since an article was written, for statements that run through a
// whole article and cannot be swapped for another phrase. Shown above the text.
const NOTES: (ArticleNote & { when: (text: string) => boolean })[] = [
  {
    // The car and van rate went from 45p to 55p on 6 April 2026.
    when: text => /45p/.test(text),
    title: 'The mileage rate has changed.',
    text: 'From 6 April 2026 it is 55p a mile, not 45p, for the first 10,000 business miles in a car or van. The 45p in this article applies to miles driven before that date.',
    href: '/mileage-allowance-calculator', link: 'Work out your claim',
  },
  {
    when: text => /end[- ]of[- ]period statement|\bEOPS\b/i.test(text),
    title: 'You do not have to send an end of period statement.',
    text: 'HMRC dropped it before Making Tax Digital for Income Tax started. After the four quarterly updates you send one tax return, by 31 January.',
    href: '/mtd-quarterly-update-deadlines', link: 'What to send and when',
  },
  {
    when: text => /penalty points?|points-based/i.test(text) && /MTD ITSA|(?:MTD|Making Tax Digital) for I(?:T|ncome)/i.test(text),
    title: 'No penalty points for late quarterly updates in your first tax year.',
    text: 'That is the rule if you had to start in April 2026 or April 2027. You still have to send the updates before your tax return, and a late tax return earns a point from the first year.',
    href: '/mtd-quarterly-update-deadlines', link: 'How the points work',
  },
  {
    when: text => /base rate plus 2\.5/i.test(text),
    title: 'HMRC charges more interest now.',
    text: 'Since 6 April 2025 the rate on tax paid late is the Bank of England base rate plus 4 percentage points, not 2.5. Work out amounts with the current rate.',
    href: 'https://www.gov.uk/government/publications/rates-and-allowances-hmrc-interest-rates-for-late-and-early-payments/rates-and-allowances-hmrc-interest-rates', link: 'HMRC’s current rates',
  },
];

export function articleNotes(content: string | null | undefined): ArticleNote[] {
  return NOTES.filter(n => n.when(content ?? '')).map(({ title, text, href, link }) => ({ title, text, href, link }));
}
