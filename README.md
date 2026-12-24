# Khushu · خُشُوع

**Silence the world. Focus on Allah.**

A prayer schedule that helps keep calls and notifications quiet during Namaz, then releases its own Do Not Disturb rule when the prayer ends.

**Milestone 1** implements one Android test period. One phone trial of the SDK 55 preview confirmed quiet calls and restoration according to the tester. Timing and reliability across device states remain unverified. The prayer examples and later milestones below describe planned behavior. Read [AGENTS.md](AGENTS.md) before development.

## Start here

The current source targets Expo SDK 58 with React Native 0.88.2. The installed SDK 55 test build predates the upgrade. Use the existing `mobile` project in this checkout. Its npm name and Expo slug are `khushu`. Both platform identifiers are `com.khushu.app`. Android requires API 29 or newer. Other platforms show an unsupported message.

- [Setup, results and physical phone protocol](TESTING.md)
- [Android module](mobile/modules/prayer-silence/android/src/main/java/com/khushu/silence) owns one test window, its revision, alarm delivery times, observed rule state changes and cancellation. The credential-protected preferences are local to the phone. Reconciliation starts after first unlock following reboot.
- [Test screen](mobile/src/app/index.tsx) reads the native snapshot on launch, foreground, receiver updates and manual refresh. It follows the phone language (English, Urdu or Arabic) and theme. The confirmation freezes an absolute preview beginning two minutes from opening the dialog. An expired preview must be requested again.
- [Time rules](mobile/src/domain/windows.ts) and [fixtures](mobile/tests/windows.test.mjs) exercise future prayer scheduling separately. The test screen has no prayer calendar, recurring wakeups, account, location or server dependency. SQLite is installed for later use. No database is needed for the one-shot native snapshot.

## What the user controls

A calculated prayer beginning, the local Azaan and the Masjid's Jamaat are separate times. For Dhuhr, the calculation might say 12:30 PM, Azaan might be 1:15 PM and Jamaat 1:30 PM. Choosing Jamaat starts silence at 1:30 PM even when the prayer calendar refreshes.

| Prayer | Example Jamaat | Start early | End after Jamaat starts | Quiet period |
| --- | --- | ---: | ---: | --- |
| Fajr | 5:45 AM | 5 min | 15 min | 5:40–6:00 AM |
| Dhuhr (Zuhr) | 1:30 PM | 0 min | 15 min | 1:30–1:45 PM |
| Asr | 4:30 PM | 0 min | 15 min | 4:30–4:45 PM |
| Maghrib | 6:00 PM | 0 min | 10 min | 6:00–6:10 PM |
| Isha | 8:00 PM | 5 min | 20 min | 7:55–8:20 PM |

For each prayer, choose a fixed Jamaat, the calculated beginning, or an offset from the beginning or a manually entered Azaan. For instance, Maghrib can follow sunset plus five minutes. Never invent a missing Azaan or Jamaat. Show the source and a preview before saving.

- Start at the chosen time or a specified number of minutes early.
- End a chosen number of minutes after the anchor, or at an explicit local clock time. Starting early leaves the end unchanged.
- Enable prayers independently. Support skip once, pause until tomorrow, end now and timed manual silence.
- Let Friday Jummah replace Friday Dhuhr when enabled. Include the Khutbah by choosing an earlier start.
- Keep a one-day edit separate from a recurring change. Warn if a fixed Jamaat falls before the calculated beginning. Preserve the user's input for review.

## Delivery milestones

### 1 · Prove Android automation

Build a test screen showing access to Do Not Disturb, access to Alarms & reminders where required, the next start and end, and the observed state of the app's rule. Provide buttons to grant access, schedule a test and end it immediately.

Use a Kotlin Expo module with an app-owned Android AutomaticZenRule. For the prototype target Android 10/API 29 or newer for direct rule state updates, subject to the chosen Expo SDK's minimum. Test a modern Android 15+ device early. Store the active schedule locally and use AlarmManager with explicit PendingIntent receivers. Schedule recovery before enabling silence. No network, JavaScript timer or running React screen should be required at either boundary.

**Success criteria** — With the screen locked, a normal incoming test call is quiet during the window and follows the phone's prior policy afterward. Existing silent, vibrate, sleep and manual DND settings survive. Verify with a second phone. Check both 10 and 15 minutes under normal use and deep idle. Record requested and observed times separately. Investigate every missed or late transition before claiming reliability.

Android can throttle closely spaced alarms in deep idle. Exact alarm access does not guarantee a precise end. Force-stop and permission loss can interrupt recovery. Explain how to turn off the prayer rule in Android Settings if needed. Keep alarms allowed by default and show any caller exceptions. DND cannot guarantee silence for every system alert.

### 2 · Build the offline prayer schedule

Add `npm install adhan` inside mobile. Use local calculation as the default so the app works offline from the first day with a known city, coordinates and time zone. Offer Karachi calculation, Hanafi Asr and Asia/Karachi as editable Karachi presets. Let users choose a city without GPS. Store preferences in SQLite.

Use [AlAdhan](https://aladhan.com/prayer-times-api) for optional monthly comparison or import. [Example Karachi calendar for December 2026](https://api.aladhan.com/v1/calendarByCity/2026/12?city=Karachi&country=Pakistan&method=1&school=1). Derive dates from the selected zone. Validate dates, timezone, method and five required fields. Cache by location, month and settings. Keep the selected source stable and disclose any fallback. A network failure must leave saved Jamaat times intact.

### 3 · Make setup easy for all ages

The first tester found the diagnostic interface difficult to use visually. Redesign it for daily use with clear time and status, one obvious primary action, and technical readings available on demand. Review the result on a phone.

1. Choose language and city. Offer English and Urdu with right-to-left layout.
2. Review all five prayers and edit each Jamaat. Offer one duration for all with individual overrides.
3. Explain permissions at the point of use, then run a cancellable test.
4. Show next Jamaat, quiet start/end and actual readiness on Home. During silence, show **End now**. If blocked, show the reason and **Fix access**.

Keep Home, Schedule and Settings as the initial navigation. Use deep emerald on warm ivory, large scalable times, 48 dp touch targets, text alongside icons, and an accessible time picker with one-minute precision. Test TalkBack, large fonts, Urdu, dark mode and 12/24-hour displays. Avoid relying on color alone.

### 4 · Optional shared schedules

Add Laravel REST endpoints and PostgreSQL when Masjids can publish schedules. Use Next.js for a verified administrator dashboard and PostGIS if nearby search becomes necessary. Include effective dates, revisions, last sync, opt-in subscriptions and personal overrides. Never require a login for local use.

For iPhone, offer schedules, reminders and guided setup of user-managed Focus or Shortcuts. Keep automatic Android DND controls out of the iOS interface.

## Technical references

- [Expo local modules](https://docs.expo.dev/more/create-expo-module/) and [development builds](https://docs.expo.dev/develop/development-builds/introduction/)
- [Android DND behavior changes](https://developer.android.com/about/versions/15/behavior-changes-15) and [NotificationManager](https://developer.android.com/reference/android/app/NotificationManager)
- [Scheduling alarms](https://developer.android.com/develop/background-work/services/alarms) and [idle limitations](https://developer.android.com/reference/android/app/AlarmManager#setExactAndAllowWhileIdle(int,long,android.app.PendingIntent))
- [Adhan JS](https://github.com/batoulapps/adhan-js) and [calculation methods](https://aladhan.com/calculation-methods)
- [Apple Focus schedules](https://support.apple.com/guide/iphone/iph5c3f5b77b/ios)
