import type { T, Locale } from '@/i18n';
import { ApiError } from './api';
import { fmtDate } from './format';

// What the customer reads when a submission is refused, in their language
// (website: submitErrorText in app/dashboard/individual/quarter/page.tsx).
// HMRC's own message is quoted as HMRC wrote it, with its code and the
// reference HMRC's support team asks for.
export function submitErrorText(err: unknown, t: T, locale: Locale): string {
  const d = err instanceof ApiError ? (err.data ?? {}) : {};
  if (d.code === 'PERIOD_NOT_ENDED' && d.periodEndDate && d.opensOn) {
    return t('periodNotEnded', { end: fmtDate(d.periodEndDate, locale), opens: fmtDate(d.opensOn, locale) });
  }
  if (d.code === 'EARLY_SUBMISSION_CONFIRMATION_REQUIRED') return t('earlyConfirmNeeded');
  if (d.code === 'BUSINESS_REQUIRED') return t('businessRequired');
  if (d.code === 'BUSINESS_NOT_FOUND') return t('businessNotFound');
  if (d.code === 'UNASSIGNED_RECORDS') return t('assignFirst');
  if (d.code === 'EARLY_NOT_ACCEPTED_YET' && d.opensOn) return t('earlyNotAcceptedYet', { opens: fmtDate(d.opensOn, locale) });
  if (d.code === 'HMRC_REJECTED') {
    const parts = [t('hmrcRejected')];
    const said = d.hmrcMessage ?? d.hmrcCode;
    if (said) parts.push(t('hmrcSaid', { message: said, code: d.hmrcMessage && d.hmrcCode ? ` (${d.hmrcCode})` : '' }));
    if (d.correlationId) parts.push(t('hmrcRef', { ref: d.correlationId }));
    return parts.join(' ');
  }
  return err instanceof Error && err.message ? err.message : t('submitFailed');
}
