import { firstNameOf } from '@/lib/window-open-email';

// One-off notice of the 30 December 2026 change to the Terms of Service.
//
// Section 14 of the Terms promises an email at least 14 days before a material
// change takes effect, and the page says sections 5 and 11 reach accounts
// created before 30 December only after that email. The owner approved this
// wording and the send on 31 December 2026.
//
// It is a notice about the account, not marketing, so it also goes to people
// who switched deadline reminders off and carries no unsubscribe link.

export const TERMS_CAMPAIGN = 'terms-notice:2026-12-30';
export const TERMS_SUBJECT = 'We have updated our Terms of Service';
export const TERMS_EFFECTIVE = '14 January 2027';

/** The new Terms went live at 12:42 UTC on 30 December. Anyone who joined
 *  before that agreed to the old ones. */
export const TERMS_LIVE_AT = '2026-12-30T12:42:16Z';

/** The email names a fixed date 14 days after 31 December, so it must not go
 *  out later than that day. */
export const TERMS_SEND_BY = '2027-01-01T00:00:00Z';

/** Our own test accounts: plus-addresses and the mail-tester inbox. */
export function isTestAddress(email: string): boolean {
  return email.includes('+') || /@([^@]+\.)?mail-tester\.com$/i.test(email);
}

export function termsNoticeText(name: string | null): string {
  return `Hi ${firstNameOf(name)},

We have updated the MTD Buddy Terms of Service. The changes apply to you from ${TERMS_EFFECTIVE}.

What has changed

- Section 5: your tax is your responsibility. MTD Buddy is software that you use to file your own tax. We do not check or approve your figures. The section now lists what you are responsible for, such as wrong or missing figures, late updates, and any tax, penalties or interest HMRC charges you.

- Section 11: limits on our liability. MTD Buddy and Finance Panda Limited are not liable for problems arising from your tax affairs or from anything you file, as set out in section 5.

These changes apply as far as the law allows. They do not take away your legal rights as a consumer, for example where a fault in our software causes you a loss.

What you need to do

Please read the full terms: https://mtdbuddy.com/terms

If you are happy with them, you do not need to do anything. If you keep using MTD Buddy from ${TERMS_EFFECTIVE}, that means you accept them. If you do not agree, you can close your account before then by emailing support@mtdbuddy.com.

Filing for yourself is still free.

MTD Buddy
Finance Panda Limited, London

You are receiving this because you have an MTD Buddy account. It is a notice about your account, not marketing.
`;
}

export function termsNoticeHtml(name: string | null): string {
  const p = 'margin:0 0 14px;font-size:15px;color:#4A4035;line-height:1.6';
  const h = 'margin:24px 0 10px;font-size:16px;font-weight:700;color:#1C1208';
  const a = 'color:#A04E1C;text-decoration:underline';
  return `<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${TERMS_SUBJECT}</title></head>
<body style="margin:0;padding:0;background:#F0EBE1;font-family:'DM Sans',Arial,sans-serif;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#F0EBE1;padding:32px 12px">
    <tr><td align="center">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#FDFCF8;border-radius:16px;border:1px solid #DDD5C8;overflow:hidden">
        <tr><td style="background:#1C1208;padding:24px 32px">
          <p style="margin:0;font-size:22px;font-weight:700;color:#E08A4F;font-family:Georgia,serif">MTD Buddy</p>
        </td></tr>
        <tr><td style="padding:32px">
          <p style="${p}">Hi ${firstNameOf(name)},</p>
          <p style="${p}">We have updated the MTD Buddy Terms of Service. The changes apply to you from <strong>${TERMS_EFFECTIVE}</strong>.</p>
          <p style="${h}">What has changed</p>
          <ul style="margin:0 0 14px;padding-left:20px;font-size:15px;color:#4A4035;line-height:1.6">
            <li style="margin:0 0 10px"><strong>Section 5: your tax is your responsibility.</strong> MTD Buddy is software that you use to file your own tax. We do not check or approve your figures. The section now lists what you are responsible for, such as wrong or missing figures, late updates, and any tax, penalties or interest HMRC charges you.</li>
            <li><strong>Section 11: limits on our liability.</strong> MTD Buddy and Finance Panda Limited are not liable for problems arising from your tax affairs or from anything you file, as set out in section 5.</li>
          </ul>
          <p style="${p}">These changes apply as far as the law allows. They do not take away your legal rights as a consumer, for example where a fault in our software causes you a loss.</p>
          <p style="${h}">What you need to do</p>
          <p style="${p}">Please read the full terms: <a href="https://mtdbuddy.com/terms" style="${a}">https://mtdbuddy.com/terms</a></p>
          <p style="${p}">If you are happy with them, you do not need to do anything. If you keep using MTD Buddy from ${TERMS_EFFECTIVE}, that means you accept them. If you do not agree, you can close your account before then by emailing <a href="mailto:support@mtdbuddy.com" style="${a}">support@mtdbuddy.com</a>.</p>
          <p style="${p}">Filing for yourself is still free.</p>
          <p style="margin:0;font-size:15px;color:#4A4035;line-height:1.6">MTD Buddy<br>Finance Panda Limited, London</p>
        </td></tr>
        <tr><td style="padding:18px 32px;border-top:1px solid #F0EBE1">
          <p style="margin:0;font-size:12px;color:#6B6256;line-height:1.5">You are receiving this because you have an MTD Buddy account. It is a notice about your account, not marketing.</p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;
}
