# MTD Buddy app: release checklist

Native iOS and Android app built with Expo (React Native), in `mobile/`. It talks only to our server through `/api/mobile/v1/*` (`app/api/mobile/v1`), which reuses the website's route handlers via `lib/mobile-session.ts`.

## What 1.0 does

Same business logic as the website's individual (sole trader / landlord) flow, through the website's own route handlers:

- Email and password sign-in and sign-up (individual accounts only). From 1.2.0 signing up asks for the 6-digit code we email; there is no account before that. Older versions show a message that says to finish on mtdbuddy.com.
- Setup: National Insurance number, then connect to HMRC in the system browser.
- Home = the website's task list (`/api/hmrc/tasks`): overdue, due soon and upcoming quarterly updates, "year-to-date update" titles for periods longer than a quarter, the explanation box for a first update that covers part of the year, the sandbox note. Year end, VAT and payments are listed and open on mtdbuddy.com.
- Quarterly update (self-employment): figures filled in from records, every change saved as an adjustment record dated at the period end, figures pulled again, review step with year-to-date totals, then `/hmrc/submit-quarter` (server re-checks `figuresMatchRecords`). Sendable from the day after the period ends.
- UK property update: same flow against `/property-quarter-totals` and `/hmrc/submit-property-quarter`; in production only once `HMRC_PRODUCTION_EOY_APIS` includes `property-business-api` (HMRC ULJ714).
- Bank statement upload (CSV, same parser as the website), lines outside the period left out, then AI sorting as on the website's quarter page.
- Sent to HMRC: filings with HMRC's reference. Account: NI number, language (7), privacy, terms, support, sign out, delete account.
- 7 languages (en, zh, ar, es, fr, ja, ko). Screens the website also has use the website's strings, copied by `npm run sync-messages` (`npm run typecheck` fails if they are out of date); app-only strings are in `src/i18n/app.ts`. Arabic switches to right-to-left on the next app start.

Not in 1.0: Records page (hidden for individuals on the website since 2026-12-08; records stay underneath), Google sign-in, VAT returns, year-end, push notifications, agent accounts, overseas property.

## Before anything reaches HMRC production from the app

1. **HMRC (SDST)** must confirm we may use connection method `MOBILE_APP_VIA_SERVER` on production application `50b9bae2-5fa2-4145-a932-cb087495a255`. The email draft asking this is in Gmail (subject "MTD Buddy - adding native iOS and Android apps").
2. Test the mobile header set against HMRC's Test Fraud Prevention Headers API in the sandbox.
3. Only then set `MOBILE_HMRC_ENABLED=1` in Vercel production. Until then the app's HMRC routes return `hmrc_from_app_not_enabled` in production, and the app tells users to connect and send on mtdbuddy.com. Records work either way.

Known gap: `Gov-Client-Public-Port` is not sent from the app (see the SDST email, question 2).

## Server settings (Vercel)

| Variable | Needed | Notes |
|---|---|---|
| `MOBILE_TOKEN_SECRET` | Recommended | Signs app tokens. Falls back to `AUTH_SECRET`. Changing it signs every app user out. |
| `MOBILE_HMRC_ENABLED` | Only after SDST agrees | `1` allows HMRC calls from the app in production. Sandbox is always allowed. |

## Accounts the owner must create

| | Apple | Google Play |
|---|---|---|
| Programme | Apple Developer Program, **Organization** (Finance Panda Limited). Apple expects finance and tax apps to come from a company | Play Console, **Organisation** account |
| Needs | D-U-N-S number for Finance Panda Limited, company website, a work email on mtdbuddy.com | Same D-U-N-S number |
| Cost | $99 a year | $25 once |
| Also | App Store Connect app record, bundle ID `com.mtdbuddy.app` | App with package `com.mtdbuddy.app` |

Also an Expo account (free) for cloud builds and store submission (`eas build`, `eas submit`), because this Mac has no Android Studio.

## Store listing, privacy, review notes, screenshots

See `store/listing.md`, `store/privacy.md`, `store/review-notes.md` and `store/screenshots/`. The summary below is kept for reference.

## Store listing (summary)

- **Name**: MTD Buddy: MTD tax returns (or "MTD Buddy" if taken)
- **Subtitle (iOS, 30 chars)**: Free MTD quarterly updates
- **Short description (Play, 80 chars)**: Free Making Tax Digital quarterly updates for UK sole traders. HMRC recognised.
- **Category**: Finance
- **Wording rules** (same as the website): say "HMRC recognised" only. Never "approved", "accredited", "certified" or "official", and no HMRC logo or crown in screenshots or the icon. Don't claim year-end, property income or bank connection.
- **Privacy policy**: https://mtdbuddy.com/privacy
- **Support**: https://mtdbuddy.com and support@mtdbuddy.com
- **Account deletion URL (Play requirement)**: https://mtdbuddy.com/delete-account (in-app steps, email route via support@mtdbuddy.com, what is kept and for how long).

### Privacy labels (App Store) and Data safety (Play)

Collected and linked to the user, not used for tracking, not sold:

- Contact info: name, email address.
- Financial info: income and expense records, National Insurance number (sent to HMRC).
- Identifiers: device ID (a random UUID, required by HMRC's fraud prevention rules).
- Diagnostics/device data: OS, device model, screen size, IP addresses (sent to HMRC with each submission, as HMRC requires).

Encrypted in transit: yes. Deletion: in app (Account → Delete account) and by email.

## Building

```bash
cd mobile
npm install
npx tsc --noEmit
npx expo run:ios                 # local simulator build (Xcode)
npx eas-cli@latest build --platform all --profile production   # cloud builds, needs Expo account (eas.json)
npx eas-cli@latest submit --platform ios                         # needs Apple account
```

To test against a local server: `EXPO_PUBLIC_API_BASE=http://<mac-ip>:3000 npx expo start`.

### Android on this Mac (no EAS needed)

Set up 2026-12-13: `brew install openjdk@17` and `--cask android-commandlinetools`. The SDK is in `~/Library/Android/sdk` (platform android-37.0, build-tools 37.0.0, NDK 27.1.12297006, CMake 3.22.1) and the emulator AVD is `mtdbuddy_pixel` (Android 36, arm64).

```bash
export JAVA_HOME=/opt/homebrew/opt/openjdk@17 ANDROID_HOME=$HOME/Library/Android/sdk
~/Library/Android/sdk/emulator/emulator -avd mtdbuddy_pixel &
adb reverse tcp:3125 tcp:3125            # emulator's localhost:3125 -> Mac's local server
EXPO_PUBLIC_API_BASE=http://localhost:3125 npx expo run:android   # debug build in the emulator
npx expo prebuild --platform android --clean --no-install
cd android && ./gradlew bundleRelease    # Play upload: app/build/outputs/bundle/release/app-release.aab
cd android && ./gradlew assembleRelease  # sideload APK: app/build/outputs/apk/release/app-release.apk
```

Release builds are signed with the **upload key** by `plugins/with-upload-signing.js`. That only happens when `MTDBUDDY_UPLOAD_*` is set in `~/.gradle/gradle.properties`; otherwise they use the debug key, which Play rejects. The key and its password live in `~/.mtdbuddy-keys/` (never in git). **Back that folder up.** Turn on Play App Signing; if the upload key is lost, Play support can reset it.

`patches/expo-modules-jsi+58.0.24.patch` (applied by `patch-package` on `npm install`) compiles Expo's JSI module in Swift 5 language mode, working around an Xcode 26.3 build error ("sending 'slot' risks causing data races"). Delete the patch when Expo ships a fixed `expo-modules-jsi`.

## Before public release (owner says go)

1. TestFlight and Play internal testing with real accounts.
2. Screenshots (6.7" and 6.5" iPhone, Play phone), with sample data only.
3. App Review notes: a demo account with sample records, and a note that HMRC sign-in needs a real Government Gateway account, so reviewers can't send a live update.
4. Submit for review only when the owner says so.
