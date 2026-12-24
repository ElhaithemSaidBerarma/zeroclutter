# Play Console: Data safety answers (task 4.6)

Fill in Play Console → App content → Data safety. Based on what the code does on 2026-12-24.
Re-check if you add a library or a network call.

## Overview questions

| Question | Answer |
|---|---|
| Does your app collect or share any of the required user data types? | **Yes** (because of AdMob, RevenueCat and Sentry; your photos and files are NOT collected) |
| Is all of the user data collected by your app encrypted in transit? | **Yes** (all three use HTTPS) |
| Do you provide a way for users to request that their data is deleted? | **Yes**: there is no account; uninstalling removes local data. For crash reports, write "email us" with your contact address |

## Data types to tick

| Data type | Collected | Shared | Optional? | Purpose | Who |
|---|---|---|---|---|---|
| Device or other IDs (advertising ID) | Yes | Yes | Optional (only when the user taps "Watch an ad") | Advertising | AdMob |
| App activity → Purchase history | Yes | No | Optional (only buyers) | App functionality | RevenueCat / Google Play |
| App info and performance → Crash logs | Yes | No | Required* | Analytics (fixing crashes) | Sentry |
| App info and performance → Diagnostics | Yes | No | Required* | Analytics | Sentry |

\* Required unless you add a "send crash reports" switch later.

**Not collected (leave unticked):** Photos and videos, Files and docs, Location, Personal info, Contacts,
Messages, Audio, Calendar, Web history, Health. The app reads photos and files on the phone, but Google's
definition of "collected" means sent off the device, and they never are.

## Ads declaration (App content → Ads)
- "Does your app contain ads?" → **Yes** (rewarded ads only, user-initiated).
- Advertising ID declaration → **Yes, uses advertising ID**, purpose **Advertising or marketing**.

## Before submitting
- Put the real AdMob app id and rewarded unit id in `app.config.ts` and `src/services/ads.ts` (test ids now).
- Paste the Sentry DSN in `src/services/crash.ts`.
- Host `docs/privacy/index.html` and set `PRIVACY_URL` in `src/constants/links.ts`.
