# Notes for App Review (App Store) and pre-launch review (Play)

Paste into App Store Connect → App Review Information → Notes, and Play →
App content → App access ("All or some functionality is restricted").

```
MTD Buddy sends Making Tax Digital quarterly updates to HM Revenue & Customs (HMRC), the UK tax authority. MTD Buddy is HMRC recognised software.

Demo account (sign in with email and password on the first screen):
  Email:    <OWNER: create a demo account on mtdbuddy.com and put it here>
  Password: <OWNER>

The demo account has a National Insurance number and sample records, so the task list, the quarterly update screens (figures filled in from records, review step) and the "Sent to HMRC" list can be seen.

Sending an update to HMRC needs the taxpayer's own HMRC (Government Gateway) sign-in, which happens on HMRC's website in the browser. Reviewers can't complete that step with a real tax record; every screen before it works with the demo account.

Accounts and data can be deleted in the app: Account tab → Delete account.

The app does not connect to banks; users can upload a CSV bank statement they downloaded themselves.
```

Demo account checklist (owner): individual account on **production**
mtdbuddy.com, NI number of a test-safe format, a few records in the current
tax year, **not** connected to a real HMRC record. With
`MOBILE_HMRC_ENABLED` off, Home shows "use mtdbuddy.com"; see RELEASE.md for
why submission should wait for SDST.
