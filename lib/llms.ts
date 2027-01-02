// The machine-readable index of what this site can answer.
//
// Why it exists, from the 2026-09-12 numbers. Over the nine days the analytics
// table has been recording production traffic, organic search sent ten
// referred visits in total and none at all in the last seventy-two hours. Over
// the same window the AI crawlers were the one channel with a pulse:
// ClaudeBot, GPTBot, PerplexityBot, meta-externalagent and AhrefsBot between
// them fetched the feeds, the .ics calendar and the topic hubs twenty times in
// forty-eight hours, and meta-externalagent was reading the articles
// themselves. Every human page view that the bot filter labelled in that
// window — all five of them — landed on `/`.
//
// So the readers this archive actually has are answer engines, and what they
// want is not an RSS item or an HTML page carrying a nav, a footer and a cookie
// notice. `llms.txt` is the emerging convention for handing them the content
// directly: a Markdown index at a well-known path, with an optional
// `llms-full.txt` carrying the bodies. It is not a standard anybody is obliged
// to honour, which is the honest caveat — but it costs one route to publish and
// the crawlers that ignore it are no worse off than they are today.
//
// Two rules this file holds to, both learned elsewhere in this project:
//
//  - Published only. The review gate exists so that an unreviewed draft is not
//    a page; handing it to a crawler through a side door would defeat the gate
//    exactly as putting it in the sitemap would.
//  - Never claim more than we can support. SITE_SUMMARY lists what can and
//    cannot be filed. Keep it current: an answer engine repeating a claim
//    we cannot back is worse for us than one that does not cite us at all.

import { supabaseAdmin as supabase } from '@/lib/supabase-admin';
import { hasSupabaseEnv, type ArticleSummary } from '@/app/tax-tips/_lib/articles';
import { selectPublished } from '@/app/tax-tips/_lib/review';
import { track } from '@/lib/analytics';
import { botProps } from '@/lib/bot-detection';

export const SITE = 'https://mtdbuddy.com';

/** Cache hard enough that a crawler polling us cannot turn into a Supabase
 *  bill, loosely enough that the morning's article is there by lunchtime.
 *  Same reasoning, and same numbers, as the feeds. */
export const LLMS_CACHE = 'public, max-age=1800, s-maxage=3600';

/** The full-text file is the expensive one — it reads every published body.
 *  An hour of browser cache and six of CDN keeps it to a handful of real
 *  queries a day however often it is asked for. */
export const LLMS_FULL_CACHE = 'public, max-age=3600, s-maxage=21600';

/** Bodies are sent for this many articles at most. The archive is 113 pages of
 *  roughly 4kB each; sending all of them is a ~500kB response, which is within
 *  reason today and would not be at 500 pages. Newest first, so the cut always
 *  keeps the most current guidance. */
export const FULL_TEXT_LIMIT = 120;

/**
 * What the site is, in the words we would want quoted back.
 *
 * Deliberately short. Keep it in step with what production can file: an answer
 * engine repeats this, whether it undersells the product or oversells it.
 */
export const SITE_SUMMARY = [
  'MTD Buddy is a UK tax filing and record-keeping app for self-employed sole',
  'traders, built against HMRC Making Tax Digital (MTD) APIs by Finance Panda',
  'Limited. It files MTD ITSA quarterly updates for self-employment and UK',
  'property, the MTD year-end final declaration, and MTD VAT returns. It is free',
  'for individuals. Accounting firms can file for their clients.',
  '',
  'Status: HMRC granted production access on 11 November 2026, covering MTD ITSA',
  'quarterly updates and VAT returns. Filing is open to the public. The',
  'user must be signed up for Making Tax Digital with HMRC in their own right.',
  'The 2026/27 final declaration can be sent once that tax year ends on 5 April',
  '2027. Not supported: the older SA100 return, foreign property quarterly',
  'updates and Corporation Tax (CT600). The free calculators, the deadline',
  'checker and the Tax Tips archive remain free and need no account.',
].join('\n');

export type LlmsArticle = ArticleSummary & { content?: string };

/**
 * Published articles, newest first.
 *
 * `withContent` is what separates the index from the full-text file. Asking for
 * bodies costs roughly a hundred times the bytes, so the index — which is the
 * file most crawlers will actually fetch — never pays for them.
 *
 * Returns empty rather than throwing on a preview build with no Supabase
 * credentials, for the same reason the feeds do: an empty file is a valid file
 * and a 500 on a URL polled unattended is not.
 */
export async function publishedArticles(
  withContent: boolean,
  limit = FULL_TEXT_LIMIT,
): Promise<LlmsArticle[]> {
  if (!hasSupabaseEnv()) return [];

  const columns = withContent
    ? 'title, slug, excerpt, published_at, content'
    : 'title, slug, excerpt, published_at';

  const { data } = await selectPublished(gated => {
    const q = supabase.from('tax_articles').select(columns);
    return (gated ? q.eq('review_status', 'published') : q)
      .order('published_at', { ascending: false })
      .limit(limit);
  });

  return (data ?? []) as unknown as LlmsArticle[];
}

/**
 * HTML to plain text, for the full-text file.
 *
 * The article bodies are stored as HTML fragments written by the daily cron and
 * sanitised by lib/article-quality. Handing that HTML to a model is wasteful
 * (tags are most of the tokens) and lossy in the way that matters (a `<h2>`
 * question and the paragraph answering it run together). So: block-level tags
 * become newlines, `<li>` becomes a bullet, everything else is dropped, and the
 * five HTML entities the cron can emit are decoded.
 *
 * `&amp;` is decoded last on purpose. Decoding it first would turn the literal
 * text `&amp;lt;` — which is how an article quotes an entity — into `<`.
 */
export function htmlToText(html: string): string {
  return html
    .replace(/<\s*(h[1-6]|p|div|section|tr|blockquote)\b[^>]*>/gi, '\n\n')
    .replace(/<\s*br\s*\/?\s*>/gi, '\n')
    .replace(/<\s*li\b[^>]*>/gi, '\n- ')
    .replace(/<\/\s*(h[1-6]|p|div|section|tr|blockquote|li|ul|ol|table)\s*>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;|&apos;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/**
 * Record a fetch of one of the llms files.
 *
 * Server-side only and not in /api/track's allowlist, for the same reason
 * `feed_fetched` is not: this event is evidence that something off this site
 * read our content, and evidence a browser can forge is not evidence.
 *
 * The user-agent is the whole point — one fetch is a crawl, the same agent
 * returning for a fortnight is a subscription, and the mix changing is the
 * first sign that a channel has opened or closed.
 */
export function recordLlmsFetch(file: 'index' | 'full', req: Request, path: string): void {
  void track({
    name: 'llms_fetched',
    path,
    referrer: req.headers.get('referer'),
    props: {
      file,
      agent: (req.headers.get('user-agent') ?? '').slice(0, 120),
      ...botProps(req.headers.get('user-agent')),
    },
  }).catch(() => {});
}

/** The fixed pages, as (url, one-line description) pairs. Written out rather
 *  than derived from the sitemap because the description is the part that
 *  decides whether a model picks the right page, and a sitemap has none. */
export const KEY_PAGES: readonly { url: string; title: string; note: string }[] = [
  {
    url: `${SITE}/mtd-deadline-checker`,
    title: 'MTD deadline checker',
    note: 'Whether a sole trader or landlord is inside Making Tax Digital for Income Tax, from which April, and the date of their next quarterly update.',
  },
  {
    url: `${SITE}/self-assessment-penalty-calculator`,
    title: 'Self Assessment penalty calculator',
    note: 'Late filing and late payment penalties and interest for a Self Assessment return, by date.',
  },
  {
    url: `${SITE}/payments-on-account-calculator`,
    title: 'Payments on account calculator',
    note: 'What the two payments on account will be, when they fall due, and when they can be reduced.',
  },
  {
    url: `${SITE}/ai-assistants`,
    title: 'Tax tools for AI assistants (MCP server)',
    note: 'A public, read-only MCP server at https://mtdbuddy.com/mcp with no sign-in. Also in the Claude directory: https://claude.ai/directory/mtd-buddy. Tools: MTD start date, MTD deadlines, Self Assessment penalties, payments on account and mileage.',
  },
  // The two demand-anchored answer pages. They belong near the top of this
  // list rather than in the archive section: they are the pages most likely to
  // be the correct answer to a question someone is asking an answer engine
  // right now, and both correct a widely-repeated wrong answer, which is the
  // only real reason to cite a small site over GOV.UK.
  {
    url: `${SITE}/hmrc-signed-me-up-for-mtd`,
    title: 'HMRC signed me up for Making Tax Digital — what now',
    note: 'What HMRC\'s automatic sign-up letter means, whether it can be opted out of, and why qualifying income is gross turnover plus gross rents before expenses rather than profit.',
  },
  {
    url: `${SITE}/mtd-quarterly-update-deadlines`,
    title: 'MTD quarterly update deadlines and late submission penalties',
    note: 'The four quarterly update deadlines, what goes in an update, and what a late one actually costs. Note that HMRC is not charging late submission penalties for missed quarterly updates in 2026/27; the points regime still applies to the tax return, and late payment is charged separately.',
  },
  {
    url: `${SITE}/how-to-sign-up-for-making-tax-digital`,
    title: 'How to sign up for Making Tax Digital for Income Tax',
    note: 'Who should sign up now, what to have ready, the steps on GOV.UK, and what to do afterwards.',
  },
  {
    url: `${SITE}/tax-return-january-2027-and-mtd`,
    title: 'Making Tax Digital and the 31 January 2027 tax return',
    note: 'People who joined in April 2026 still send a 2025/26 Self Assessment return in the usual way by 31 January 2027. MTD Buddy does not file that return; it files the 2026/27 quarterly updates.',
  },
  {
    url: `${SITE}/mtd-april-2027`,
    title: 'Making Tax Digital from April 2027 (£30,000 limit)',
    note: 'Who starts on 6 April 2027, how qualifying income is worked out with examples, and what to do before then.',
  },
  {
    url: `${SITE}/hmrc-mtd-error-messages`,
    title: 'HMRC Making Tax Digital error messages explained',
    note: 'What common Income Tax error codes mean for the taxpayer and how to fix each one.',
  },
  {
    url: `${SITE}/self-employed-spreadsheet-template`,
    title: 'Free self-employed income and expenses spreadsheet',
    note: 'A CSV template for sole traders with the details Making Tax Digital asks for, and how a spreadsheet can be used under the digital link rules.',
  },
  {
    url: `${SITE}/mtd-spreadsheet-checker`,
    title: 'MTD spreadsheet checker',
    note: 'Checks a CSV of income and expenses for a date, amount and category on each row, in the browser, and adds up the tax year so far.',
  },
  {
    url: `${SITE}/mtd-more-than-one-business`,
    title: 'Making Tax Digital with more than one business',
    note: 'Each trade needs separate records and a separate quarterly update. All UK property goes in one update, foreign property in another.',
  },
  {
    url: `${SITE}/hmrc-mtd-letter`,
    title: 'HMRC letters about Making Tax Digital: which one you have and what to do',
    note: 'HMRC wrote in late December 2026 to people without an agent, to help them prepare for April 2027. It plans to write in February to March 2027 to everyone who must join on 6 April 2027. Choosing software does not sign you up: that is done on GOV.UK.',
  },
  {
    url: `${SITE}/amend-self-assessment-return`,
    title: 'How to change a Self Assessment tax return you already sent',
    note: 'The 2024 to 2025 return can usually be changed until 31 January 2027. For earlier years you write to HMRC, and can claim overpaid tax back for 4 years after the end of the tax year.',
  },
  {
    url: `${SITE}/mtd-for-childminders`,
    title: 'Making Tax Digital for childminders',
    note: 'In MTD, childminders claim actual costs. The 10% wear and tear allowance and fixed household percentages are only for childminders who are not in MTD.',
  },
  {
    url: `${SITE}/first-mtd-quarterly-update`,
    title: 'Your first MTD quarterly update, step by step',
    note: 'What to have ready, the five steps, and how long it takes. A new customer went from sign-up to HMRC accepting the update in about 20 minutes.',
  },
  {
    url: `${SITE}/mtd-capital-gains`,
    title: 'Capital gains and Making Tax Digital',
    note: 'Gains do not go in quarterly updates. Where they do go, the 60-day rule for UK homes, and what MTD Buddy does not cover yet.',
  },
  {
    url: `${SITE}/correct-mtd-quarterly-update`,
    title: 'How to correct a mistake in an MTD quarterly update',
    note: 'Correct the records and send the next update as normal, because each update covers the whole tax year so far.',
  },
  {
    url: `${SITE}/mtd-jointly-owned-property`,
    title: 'Making Tax Digital for jointly owned property',
    note: 'Only your own share counts, each owner files separately, and joint owners may report income only each quarter and add expenses at the end of the year.',
  },
  {
    url: `${SITE}/mtd-employed-and-self-employed`,
    title: 'Making Tax Digital with a job and a side business',
    note: 'Wages do not count towards the income limit. What does count, with examples.',
  },
  {
    url: `${SITE}/for-accountants/authorise-mtd-clients`,
    title: 'How agents get authorised for Making Tax Digital clients',
    note: 'Moving existing Self Assessment authorisations into an agent services account, asking new clients, and main versus supporting agents.',
  },
  {
    url: `${SITE}/mtd-exemption-checker`,
    title: 'Making Tax Digital exemption checker',
    note: 'Who is exempt automatically, who has to apply to HMRC, and the changes announced at Autumn Budget 2026.',
  },
  {
    url: `${SITE}/mtd-for-cis-subcontractors`,
    title: 'Making Tax Digital for CIS subcontractors',
    note: 'Why the income limit is checked against pay before CIS deductions, and what goes in a quarterly update.',
  },
  {
    url: `${SITE}/mileage-allowance-calculator`,
    title: 'Self-employed mileage calculator',
    note: 'Flat rate mileage at the 2026/27 rate: 55p a mile for the first 10,000 business miles in a car or van, up from 45p before 6 April 2026.',
  },
  {
    url: `${SITE}/working-from-home-calculator`,
    title: 'Working from home expenses calculator',
    note: 'The simplified expenses flat rate for self-employed people who work from home for 25 hours or more a month.',
  },
  {
    url: `${SITE}/for-accountants`,
    title: 'For accountants and bookkeepers',
    note: 'What a firm can file for clients and what it costs: the first 5 clients are free, then £3 per client per month plus VAT.',
  },
  {
    url: `${SITE}/timetable`,
    title: 'UK tax timetable',
    note: 'Every Self Assessment, MTD, VAT and corporation tax deadline in the current year, with an iCalendar subscription at /calendar/uk-tax-deadlines.ics.',
  },
  {
    url: `${SITE}/tax-tips`,
    title: 'Tax Tips archive',
    note: 'Plain-English guidance on UK tax for sole traders, landlords and small limited companies. Every article cites gov.uk or legislation.gov.uk.',
  },
  {
    url: `${SITE}/editorial-standards`,
    title: 'Editorial standards',
    note: 'How the guidance is written, sourced and reviewed, including what is model-drafted and what a person checked.',
  },
  {
    url: `${SITE}/trust`,
    title: 'Trust and security',
    note: 'Who operates MTD Buddy, how HMRC credentials and bank data are handled, and what the current HMRC approval status is.',
  },
  {
    url: `${SITE}/pricing`,
    title: 'Pricing',
    note: 'Free for people filing their own tax: no subscription, no per-filing fee. Firms get 5 clients free, then pay £3 per client per month plus VAT.',
  },
];
