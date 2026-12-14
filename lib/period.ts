// No server-only imports: shared by the API routes and the dashboard pages.
//
// "Today" is the UK date (Europe/London): HMRC's periods and deadlines are UK
// dates, and a server in another time zone, or a browser abroad, must not open
// a quarter a day early or late.

/** Today's date in the UK, as YYYY-MM-DD. */
export function ukToday(now: Date = new Date()): string {
  // en-CA formats as YYYY-MM-DD.
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Europe/London', year: 'numeric', month: '2-digit', day: '2-digit',
  }).format(now);
}

/** "2027-01-05" + 1 → "2027-01-06". Calendar arithmetic on a YYYY-MM-DD date. */
export function addDays(date: string, days: number): string {
  const [y, m, d] = date.split('-').map(Number);
  const t = new Date(Date.UTC(y, m - 1, d + days));
  return t.toISOString().slice(0, 10);
}

/** The first day a quarterly update can be sent without an early filing declaration. */
export function submissionOpensOn(periodEnd: string): string {
  return addDays(periodEnd, 1);
}

/** True once the period has ended (from the day after its end date, UK time). */
export function periodHasEnded(periodEnd: string, today: string = ukToday()): boolean {
  return periodEnd < today;
}

/** HMRC permits early filing when no further transactions are expected. */
export function earlySubmissionOpensOn(periodEnd: string): string {
  return addDays(periodEnd, -10);
}

export function isEarlySubmissionWindow(periodEnd: string, today: string = ukToday()): boolean {
  return today <= periodEnd && today >= earlySubmissionOpensOn(periodEnd);
}

/**
 * The latest date a business record may carry. One day past the UK date, so a
 * customer whose own clock is already on tomorrow (anywhere east of the UK) is
 * not refused a record dated today.
 */
export function latestRecordDate(today: string = ukToday()): string {
  return addDays(today, 1);
}
