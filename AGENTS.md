# Khushu coding instructions

## Resume here · 25 December 2026

Recurring preview 099c4949-2c4f-4964-a041-bc20cfeb349a installed in place on RMX3268. The shortened daily review showed all five saved Karachi Jamaats. Preserve these times. Check TESTING.md before recurring trials. Never enable or schedule on the user's behalf. The previous schedule stays in use until explicitly updated or turned off. JS tests 43, standalone Kotlin 13, type checking, lint, both exports and 234 JS-to-Kotlin comparisons passed. Native delivery and recovery remain unverified.

The user wants a simple everyday experience. Keep 10/15-minute tests and technical diagnostics out of the normal user flow. Avoid routine Stop requested messages on Prayers. Keep actionable recovery for real issues. Move optional AlAdhan comparison out of the main prayer flow. The submitted preview still includes testing controls.

EAS preview 4837bc3c-9fe5-45e3-9e79-0172b8526164 finished and installed in place on RMX3268 Android 11. Verified Test cancelled after cold launch with the previous cancellation retained. No Unknown or unverified warning on the English Silence screen. System rule inactive, DND off, ringer normal. Verified Scheduled, Silence requested and Stop requested in a fresh 10-minute trial. No ring or vibration during the call, ringing afterward. Android DND on +35 ms and off +15 ms. These physical results apply only to the one-time test. Changes local and uncommitted. See TESTING.md.

On the earlier preview both automatic end and active End now restored normal ringer and the user confirmed ringing. The cancellation retry stayed off. USB disconnected before the 03:16:39 deadline check. No uninterrupted idle or offline trial yet.

Jummah and Ramadan are per-city preview options in Settings. Keep regular plans untouched. Friday Jummah wins over Ramadan Dhuhr. Isha overrides apply on evenings preceding fasts. Only user-confirmed dates activate the profile. Emulator and 34 tests passed. New iPhone controls still need hands-on review.

Focus on the English experience for now. The user deferred Urdu refinement. Preserve existing translations. Leave the interactive emulator at its standard text size and density in English. Use Lucide SVG icons with consistent alignment and large touch targets. Check the entire screen with a saved Jamaat, especially the last prayer above the bottom tabs.

The user confirmed the Expo Go iPhone startup fix. Keep the city-date formatter independent of Temporal locale formatting. The home banner now separates the current prayer from the next beginning. Fixed Jamaats remain fixed. After Azaan offers calculated Prayer start or a manual daily Mosque time. Regular-day delay suggestions are Fajr 30, Dhuhr/Asr/Isha 15 and Maghrib 2 minutes (user also uses 1). Do not replace saved plans without a user save. These are independent of native phone silence.

Milestone 3 has started. The English home screen shows the next saved Jamaat and merged quiet preview. Settings offers a per-city default duration with opt-out in the editor. Earlier durations are preserved. Recurring native automation defaults off.

Milestone 1 is on Expo 58.1.5 and React Native 0.88.2 after incremental SDK 56, 57 and 58 checks. The previous SDK 55 preview was installed on a phone. The user reported that calls went quiet and prior settings returned. The user disliked the diagnostic UI. The initial redesign was brought forward and checked on the Android emulator. Continue UI work and emulator checks without waiting for the user’s later physical trials.

The Milestone 2 local preview includes Prayers, Silence and Settings. User liked the review screenshot and wants hands-on testing before approving the UI. Use npm run start:go from mobile for UI checks. Keep fixed Jamaat plans independent of calculated beginnings and optional AlAdhan comparison. Saving plans updates previews only until applied in Silence. Keep the native one-time test separate until recurring scheduling and recovery have their own verification.

1. Read README.md, this file and TESTING.md. Preserve user changes. Check the current build record before using more EAS quota. The next verification is repeat SDK 58 phone trials, especially timing drift, locked offline behavior, idle and cancellation. Keep physical verification open as a release requirement. The user explicitly deferred it and wants development to continue in the meantime.
2. Prefer Expo cloud previews. Keep the existing project, com.khushu.app identifiers and EAS signing key. Avoid lengthy local APK builds unless requested.
3. Keep the latest stable mutually compatible stack. Recheck npm and official releases before upgrades, follow [Expo's incremental upgrade guide](https://docs.expo.dev/workflow/upgrading-expo-sdk-walkthrough/) and use Expo’s version matrix. At each SDK step run Expo install --fix, Doctor, strict type checking, lint, tests and Android export. Record compatibility constraints and audit results. Avoid forced incompatible upgrades.

Read the root README for product intent. Inspect the checkout, current changes, lockfile, SDK and existing instructions before editing. Preserve unrelated work. If only documentation exists and the user asks to start development, implement milestone 1. If code already exists, continue from the verified state. Never overwrite an existing mobile project by scaffolding over it.

## First task

Deliver a small Android build that can schedule a quiet window, show its real state and end it safely. Use npm, Expo development builds, React Native, strict TypeScript and a local Kotlin Expo module. Keep the first task independent of accounts, GPS, web services, databases on a server and Masjid registration.

1. Follow the README bootstrap only where needed. Verify SDK compatibility and record exact installed versions in the lockfile. Use Expo's package installer for SDK-coupled packages.
2. Add a pure time calculation function with an injected clock and tests for the examples below.
3. Add the native module, manifest permissions, explicit receivers, persistence and a single app-owned DND rule. Use the module manifest or a config plugin so regeneration preserves behavior. Avoid hand edits that disappear when Expo regenerates Android files.
4. Build one accessible screen. Display missing access, rule status, next events, observed event times and a clear End now control. Support a test starting two minutes from now with a choice of 10 or 15 minutes. Require an explicit tap before altering device behavior.
5. Run available checks. Document build and physical test results separately. If Android tooling is unavailable, finish the testable logic, report the missing dependency and give exact remaining steps.

## Ownership and file boundaries

Adapt paths to the installed Expo template. Keep a single route tree.

| Suggested location under mobile | Responsibility |
| --- | --- |
| src/app or app | Expo Router screens and navigation |
| src/domain | Pure prayer rules, validation, dates, overrides and interval merging |
| src/data | SQLite migrations, calendar adapters and cached dates |
| src/features | Accessible controls, localized text and settings screens |
| modules/prayer-silence | TypeScript bridge, native Android source, manifest and tests |

Keep the editable schedule in the app data layer. Publish a versioned snapshot of upcoming intervals to durable native storage. Native receivers must work after process death without React Native initialization. Keep the active rule ID, schedule revision, last observed transitions and next recovery action in native storage. Use one writer per data set. Read the native snapshot back before displaying a successful save.

Suggested bridge operations are getStatus, openPolicySettings, openAlarmSettings, replaceSchedule, endCurrentWindow and cancelAll. Expose typed failures such as access denied, rule disabled, invalid window and scheduling failed. Provide an unsupported result on other platforms. Never simulate a successful native action.

## Time rules

- Use stable IDs fajr, dhuhr, asr, maghrib, isha and jumuah. Translate display labels separately.
- Store recurring clock times as HH:mm with an IANA zone. Resolve each occurrence against its local date. Use epoch milliseconds across the native bridge. Never parse localized UI strings or infer a selected city's timezone from the handset.
- Keep calculated beginning, Azaan, Jamaat and silence boundaries separate. Calendar refreshes may update the calculated field only. A fixed Jamaat remains fixed until edited.
- Resolve a one-date override before the recurring rule. A skip suppresses that occurrence. Friday replacement suppresses Dhuhr only when the user enables a valid Jummah replacement. Retain the previous valid schedule if an edit fails validation.
- Anchor choices are fixed clock, calculated beginning, or a signed offset from a known beginning or Azaan. If source data is missing, show which field is needed. Never silently replace a missing Jamaat with a calculated beginning.
- Start = anchor minus lead minutes. End = anchor plus duration OR an explicit local end. Require exactly one end mode. Reject zero or negative duration, invalid values and ambiguous rollover. Ask for an explicit next-day choice for an earlier clock end. Preview date changes.
- Use half-open intervals [start, end). Merge overlapping or touching windows. Retain contributing IDs for edits and skips. End now suppresses the current merged session until its original end. It must survive a restart and leave the next independent session intact.
- Recompute from local dates after timezone or clock changes. Handle daylight-saving gaps and repeated times explicitly in tests. Keep home schedules attached to their saved zone unless the user switches location.

### Required test fixtures

Use Asia/Karachi unless a test specifies otherwise. Times are synthetic.

| Given | Expected |
| --- | --- |
| Dhuhr begins 12:30, Azaan 13:15, fixed Jamaat 13:30, lead 0, duration 15 | 13:30–13:45, unchanged after calendar refresh |
| Same Jamaat, lead 5, duration 15 | 13:25–13:45 |
| Asr 16:30, lead 0, duration 15 | 16:30–16:45 |
| Maghrib 18:00, explicit end 18:10 | Active at 18:09, inactive at 18:10 |
| Sunset 18:01 then 18:02 on the next day, offset +5 | Anchors 18:06 then 18:07 |
| Windows 13:25–13:45 and 13:40–13:55 | Continuous until 13:55 |
| Anchor 00:03, lead 5, duration 10 | Previous day 23:58 through 00:13 |
| Friday Jummah enabled, Saturday follows | Friday replacement only, Saturday Dhuhr unchanged |
| Stale start delivered after its end | Remain inactive |
| End now followed by device restart in same interval | Remain inactive until the next independent window |

## Android reliability contract

- Check notification policy access and exact-alarm capability independently on applicable Android versions. Request SCHEDULE_EXACT_ALARM through user-controlled settings where needed. Recheck on resume. Treat notification permission for reminders separately. If access is missing, retain the timetable and display a repair action.
- Use an explicit app-owned AutomaticZenRule and setAutomaticZenRuleState on supported Android versions. Check rule ownership and respect user-disabled or removed rules. Do not change global volume, ringer mode, unrelated DND rules or user exceptions. Preserve alarms by default. Explain which calls can still ring.
- Use AlarmManager with distinct, immutable PendingIntents and private explicit receivers for scheduled actions. Check API availability. Avoid JavaScript timers, push messages and periodic background jobs for time-critical transitions.
- Before activating, persist the intended end and successfully schedule its wakeup. If this fails, leave the rule inactive and show an error. A scheduled wakeup can still be delayed or cancelled by Android.
- At every event read current time, current revision, enabled state, permissions and suppressions. Compute whether silence is due now. Ignore obsolete event payloads. Reconcile the desired state with the observed rule state. A duplicate event must be harmless. Never let a late start extend an expired window.
- On cancellation or disable, release any active app rule and verify the result before dropping recovery information. If access is lost, show the Android Settings recovery path. Never claim the phone has resumed ringing based only on the clock.
- Reconcile on app launch, resume, reboot, package replacement, schedule changes, time changes and permission restoration. Register appropriate system receivers and RECEIVE_BOOT_COMPLETED. Handle storage availability before unlock. Document any gap. A force-stop may require opening the app again.
- For recurring schedules, maintain a rolling supply of resolved future intervals, replenish before expiry and expose the last covered date. Track scheduling failures. Test beyond the initial horizon with no app launch. Keep exact wakeups limited to necessary boundaries.

## User experience and privacy

Default to local use without sign-in. Offer manual city selection. Avoid background location, contacts and call-log access for the core flow. Keep precise location and prayer history out of analytics and logs. Minimize debug records. Exclude credentials and signing keys from Git.

Use plain language such as “Silent from 1:30 PM to 1:45 PM.” Distinguish Scheduled, Active, Paused, Needs access and Unknown. Pair colors with text. Use at least 48 dp touch targets, scalable type, accessible names and Urdu RTL support. Put advanced choices behind an optional control. Always show the resolved time range before saving.

## Verification and handoff

From mobile, run the applicable checks and inspect their output.

```bat
npx expo-doctor
npx tsc --noEmit
npm run lint
npm test
npx expo run:android --device
```

Inspect package.json first. Add a working, non-interactive test script for new domain tests if missing. Use the project's test framework or Expo-compatible Jest. Run Kotlin tests from the generated android directory with `gradlew.bat testDebugUnitTest` when available. A passing JavaScript test cannot establish phone behavior.

On a physical phone, use a bundled build, turn off internet while keeping cellular calling available, lock the screen and place ordinary test calls before, during and after each window. Repeat in battery saver and deep idle. Test pre-existing vibrate, manual DND, denied access, revoked access, reboot, schedule edits, repeated callbacks and manual cancellation. Check normal calls, allowed callers and alarm behavior separately. Never call emergency services to test exceptions.

Record device, OS, build type, permission state, requested times, actual times, delay, call behavior and final rule state. Mark unrun cases as unverified. Any stuck rule or failure to respect existing settings blocks release. Report timing drift even when both transitions eventually fire.

In the handoff, list changed files, commands run, observed results and remaining device checks. Update the README when real setup or capability changes. Keep roadmap items distinct from shipped functionality.
