# Privacy declarations: App Store "App Privacy" and Google Play "Data safety"

Answers for the two questionnaires, based on what the app and
`/api/mobile/v1` actually do. Source of truth for data handling is
https://mtdbuddy.com/privacy; if the policy changes, change these too.

## What the app sends and why

| Data | Where it comes from | Why | Shared with |
|---|---|---|---|
| Name, email address | Sign-up | Account | — |
| Password | Sign-up / sign-in | Sign-in (stored only as a bcrypt hash on our server) | — |
| National Insurance number | Account screen | HMRC needs it to find the customer's Self Assessment | HMRC |
| Income and expense figures, bank statement lines (CSV the user chooses) | Quarter screens | The quarterly update; records HMRC requires to be kept digitally | HMRC (totals only); Anthropic (AI sorting of statement lines: description, amount, date; no name or NINO) |
| Device ID (random UUID made by the app), OS, device model, screen size, time zone, local and public IP | Collected on each request | HMRC's fraud prevention headers (legal requirement for MTD software) | HMRC |
| HMRC access token | HMRC sign-in in the browser | Sending updates | — |

No advertising, no analytics SDK, no tracking, nothing sold. All traffic is
HTTPS. The token is kept in the iOS Keychain / Android Keystore
(expo-secure-store).

## App Store Connect → App Privacy

- Do you or your third-party partners collect data from this app? **Yes**
- Tracking: **No** for every type (`NSPrivacyTracking` is false in the privacy manifest)

| Data type | Collected | Linked to user | Used for tracking | Purposes |
|---|---|---|---|---|
| Contact Info → Name | Yes | Yes | No | App Functionality |
| Contact Info → Email Address | Yes | Yes | No | App Functionality |
| Financial Info → Other Financial Info | Yes | Yes | No | App Functionality |
| Identifiers → Device ID | Yes | Yes | No | App Functionality |
| Diagnostics → Other Diagnostic Data | Yes | Yes | No | App Functionality |
| Sensitive Info | **Decide**: NI number is a government ID. Apple has no separate category; declaring it under "Other Financial Info" is the usual choice. | | | |

Everything else (location, contacts, health, browsing, purchases, usage data,
photos): **Not collected**.

The privacy manifest (`app.json` → `ios.privacyManifests`) declares the same
types and the "required reason" APIs Expo uses (UserDefaults CA92.1, file
timestamps C617.1, system boot time 35F9.1, disk space E174.1).

Export compliance: the app uses only standard HTTPS, so
`ITSAppUsesNonExemptEncryption` is `false` (no export documentation needed).

## Google Play → Data safety

- Does your app collect or share any of the required user data types? **Yes**
- Is all of the user data collected by your app encrypted in transit? **Yes**
- Do you provide a way for users to request that their data is deleted? **Yes** (in-app Account → Delete account, and https://mtdbuddy.com/delete-account)

| Category → type | Collected | Shared | Optional? | Purpose |
|---|---|---|---|---|
| Personal info → Name | Yes | No | Optional | Account management |
| Personal info → Email address | Yes | No | Required | Account management |
| Personal info → Other info (NI number) | Yes | Yes (HMRC, legal requirement) | Required to send updates | App functionality |
| Financial info → Other financial info | Yes | Yes (HMRC) | Required | App functionality |
| Device or other IDs | Yes | Yes (HMRC, fraud prevention headers) | Required | Fraud prevention, security, and compliance |
| App info and performance → Diagnostics | No | | | |

"Shared" note for Play: transfers that the user initiates and expects (sending
their own update to HMRC) can be declared as not sharing under Play's
exceptions; declaring them as shared is the conservative choice. **Owner
decides**; this file declares them shared.

Anthropic (AI sorting of bank statement lines) is a service provider
processing on our behalf, which Play does not count as sharing.

## Account deletion (both stores)

In app: Account → Delete account (type DELETE). This disconnects HMRC
straight away and emails support, who complete deletion within 30 days
(records in quarters already sent to HMRC are locked by a database trigger,
so deletion is done by support, not a cascade). Web route:
https://mtdbuddy.com/delete-account. Open question from 2026-12-01 still
stands: the privacy policy says bank statement data is kept 6 years but the
deletion text says 30 days; align them before submission.

**Before submission:** the privacy policy mentions AI categorisation but
does not name Anthropic as the provider (a processor receiving statement
line descriptions, amounts and dates). Add it to the policy's processor list
so the store answers and the policy match.
