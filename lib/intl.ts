// Dates and amounts as the dashboard shows them.

/** BCP-47 tag for Intl. The app's locale codes are already valid tags; en is
 *  pinned to en-GB because these are UK tax dates: plain "en" shows
 *  "Jan 31, 2027" and lets "11/12" flip. */
export function intlLocale(locale: string): string {
  return locale === 'en' ? 'en-GB' : locale;
}

/** £1,234.50, with a minus sign in front of the £ when it is negative. */
export function pounds(n: number): string {
  return `${n < 0 ? '−' : ''}£${Math.abs(n).toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}
