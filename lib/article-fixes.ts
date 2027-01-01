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
];

export function correctedArticle<T extends { content?: string | null; sources?: unknown }>(article: T): T {
  const fixed = { ...article };
  if (typeof fixed.content === 'string') {
    fixed.content = WORDING.reduce((text, [from, to]) => text.replaceAll(from, to), fixed.content);
  }
  if (Array.isArray(fixed.sources)) {
    fixed.sources = fixed.sources.map(s => (s?.url && LINKS[s.url] ? { ...s, url: LINKS[s.url] } : s));
  }
  return fixed;
}
