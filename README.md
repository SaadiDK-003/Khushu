# Khushu · خُشُوع

**Silence the world. Focus on Allah.**

A prayer schedule that helps keep calls and notifications quiet during Namaz, then releases its own Do Not Disturb rule when the prayer ends.

**Milestone 1** implements one Android test period. One phone trial of the SDK 55 preview confirmed quiet calls and restoration according to the tester. Timing and reliability across device states remain unverified. **Milestone 2** adds a working offline timetable and daily Jamaat editor. Saving a Jamaat previews a quiet period. Only the one-time test under Silence can activate Android automation in a native build. Read [AGENTS.md](AGENTS.md) before development.

## Interface preview

The [Khushu launcher icon](mobile/assets/icons/icon.png) uses the [editable eight-point emblem](mobile/assets/icons/khushu.svg). Expo uses the opaque 1024 px PNG for iOS and the legacy Android icon. Android adaptive and themed icons use the transparent foreground and monochrome PNGs in the same folder. Rebuild the native app to update its home-screen icon.

[Current prayer](docs/screenshots/current-prayer.png) · [After Azaan](docs/screenshots/after-azaan.png) · [Jamaat editor](docs/screenshots/custom-duration.png) · [Default duration](docs/screenshots/default-duration.png) · [Comparison](docs/screenshots/comparison.png)

Earlier Silence design studies · [Light mode](docs/screenshots/light.png) · [Dark mode](docs/screenshots/dark.png) · [Urdu](docs/screenshots/urdu.png) · [Arabic](docs/screenshots/arabic.png) · [Time review](docs/screenshots/review.png)

From `mobile`, run `npm run start:go` and press **a** with the Android emulator open. In Expo Go 58, tap a prayer to edit its Jamaat, or switch cities by tapping the city name. In Silence, select 10 or 15 minutes and review the start and end. The clock uses the device time. The language button saves an English, Urdu, Arabic or device-language preference. Display and preview controls work without the native module. Only a standalone Khushu Android build or custom development client can manage permissions, confirm scheduling or report rule observations.

## Start here

The current source targets Expo SDK 58 with React Native 0.88.2. The installed SDK 55 test build predates the upgrade. Use the existing `mobile` project in this checkout. Its npm name and Expo slug are `khushu`. Both platform identifiers are `com.khushu.app`. Android requires API 29 or newer. Other platforms support preview only.

- [Setup, results and physical phone protocol](TESTING.md)
- [Android module](mobile/modules/prayer-silence/android/src/main/java/com/khushu/silence) owns one test window, its revision, alarm delivery times, observed rule state changes and cancellation. The credential-protected preferences are local to the phone. Reconciliation starts after first unlock following reboot.
- [Test screen](mobile/src/app/index.tsx) reads the native snapshot on launch, foreground, receiver updates and manual refresh. It follows the phone theme and defaults to the phone language. The confirmation freezes an absolute preview beginning two minutes from opening the dialog. An expired preview must be requested again.
- [Time rules](mobile/src/domain/windows.ts) and [fixtures](mobile/tests/windows.test.mjs) exercise future prayer scheduling separately. SQLite stores the language, calculation settings and city-specific Jamaat plans. No recurring wakeups are scheduled. No database is needed for the one-shot native snapshot.

## Jummah and Ramadan previews

Open [Settings](docs/screenshots/special-settings.png) in English. Each city has its own schedules. Neither option changes phone sound.

- **Jummah · Fridays** lets you set a time and choose how early to begin the quiet preview for the Khutbah. Saving replaces Dhuhr on Fridays only. Removing Jummah restores Dhuhr. The calculated beginning remains the city's Dhuhr beginning.
- **Ramadan** asks you to confirm the first fasting date and select 29 or 30 days. On devices with Islamic civil calendar support, Settings can suggest confirming the dates near Ramadan. This estimate never activates a schedule. Reopen Ramadan after saving to customize prayers. Unchanged prayers inherit regular plans. Friday Jummah takes precedence. New Fajr and Maghrib delay suggestions of 10 minutes are editable examples, not mosque timetables.
- **Ramadan → Isha** has [longer duration options](docs/screenshots/taraweeh-preview.png) for Taraweeh. The Isha override runs on the evenings before each fast. The other overrides apply on fasting dates. Use Fasting dates to adjust or turn off the profile. Outside those dates regular plans resume. Saved overrides are retained for reuse.

## What the user controls

A calculated prayer beginning, the local Azaan and the Masjid's Jamaat are separate times. For Dhuhr, the calculation might say 12:30 PM, Azaan might be 1:15 PM and Jamaat 1:30 PM. Choosing Jamaat previews silence starting at 1:30 PM even when the prayer calendar refreshes.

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

[Adhan JS](mobile/src/domain/prayers.ts) calculates all five beginnings locally. Select one of 13 cities without GPS. Karachi defaults to the Karachi method and Hanafi Asr. Settings lets you change both. Selecting a different city loads its calculation defaults. Each city retains its Jamaat plans, lead minutes and durations. Day navigation uses the city’s time zone. The live banner follows the current prayer and shows the next beginning with a countdown. The display switches to Isha at its calculated beginning and continues until Fajr. From sunrise to Dhuhr it shows the next prayer only.

Tap any prayer and choose **Fixed time** to keep a clock time, **At start** to follow its calculated beginning, or **After Azaan** to add 1–120 minutes. Choose **Prayer start** if Azaan follows the calculated beginning, or **Mosque time** to enter a daily Azaan clock time yourself. Update a manual Azaan when the mosque schedule changes. Suggested regular-day delays are 30 minutes for Fajr, 15 for Dhuhr, Asr and Isha, and 2 for Maghrib (tap minus once for 1). These are editable preferences, not verified mosque times. Review the Jamaat and quiet period before saving. Automatic choices recalculate for each date using your selected method and Asr setting. They do not fetch your mosque’s actual timetable. Previously saved clock times remain fixed. These are daily previews and cannot enable Do Not Disturb.

**Compare with AlAdhan** requests a month only on explicit refresh. The request sends preset city coordinates, time zone, month, method and school to [AlAdhan](https://aladhan.com/prayer-times-api). The app [validates](mobile/src/domain/calendar.ts) the entire month before caching it in SQLite by request. The comparison never replaces local calculations or saved Jamaat times.

### 3 · Make setup easy for all ages

In progress. In **Settings → Default duration**, review the affected times and save a city-wide default. New Jamaats use 15 minutes until you choose another duration. Turn off **Use default duration** in any prayer to customize it. Previously saved durations stay custom until explicitly linked.

The Prayers tab shows the next saved Jamaat in the selected city, even after midnight. Tap the summary to edit it. The quiet preview combines touching or overlapping windows. Use **Silence** for the separate one-time Android test. Only the native build can report real access and test status.

Remaining setup and device review follows these goals.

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
