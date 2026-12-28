# Khushu · خُشُوع

**Silence the world. Focus on Allah.**

A prayer schedule that helps keep calls and notifications quiet during Namaz, then releases its own Do Not Disturb rule when the prayer ends.

**Milestone 1** implements one Android test period. One phone trial of the SDK 55 preview confirmed quiet calls and restoration according to the tester. Timing and reliability across device states remain unverified. **Milestone 2** adds a working offline timetable and daily Jamaat editor. Saving a Jamaat previews a quiet period. The installed Android preview supports the one-time test and opt-in daily silence. Recurring delivery and restoration still need phone verification. Read [AGENTS.md](AGENTS.md) before development.

In **Settings**, choose **System** (default), **Light** or **Dark**. System follows your device. Khushu stores this choice locally, separately from timetable backups.

In English, open **Settings → About Khushu & privacy** for the app version, offline storage, Android silence permissions, optional AlAdhan downloads and backup privacy.

In the next Android build, **Settings → Advanced settings → Silence history** shows up to 30 recent automatic periods on this device. Tap a prayer for scheduled times and the recorded start and end. On Android 10–14, “Requests sent” means Khushu sent both commands. On Android 15 and later, “Confirmed” means Android reported Khushu’s rule on and off. Other rules or exceptions can still affect calls. A missing end record does not prove the phone is still quiet. Periods with no recorded start, earlier APKs and one-time developer tests are excluded. Clearing history leaves automation intact. History stays out of shared backups.

## Android home screen widget

In the next Android build, open Khushu once and save your Jamaat times. Touch and hold an empty part of the home screen, open Widgets and add **Khushu → Next Jamaat**. Tap the [widget](docs/screenshots/widget/fajr.png) to open Khushu. Expo Go cannot install launcher widgets.

The widget follows the selected city's saved timetable, including Jummah and enabled Ramadan overrides. It shows the next Jamaat even if you exclude that prayer from silence or turn off reminders. Android can delay countdown updates during sleep or when exact alarms are unavailable. The widget requests no extra permissions.

## Individual durations

In English, open **Silence → Prayer durations** and tap a selected prayer. Pick a preset or use the stepper for 1–120 minutes after Jamaat. Regular prayers can follow the city default again. Jummah and enabled Ramadan overrides have their own entries. The preview includes any existing early start. Confirm **Save & update silence** for an eligible daily schedule. If a review is required, check the schedule in Silence before applying it. Active quiet periods continue.

## Prayer reminders on Android

In the next Android build, open **Settings → Prayer reminders** in English. Choose Off (default), 5, 10 or 15 minutes before Jamaat, then Save. Save a regular Jamaat or Jummah time first. Allow notifications and, where required, Alarms & reminders. Expo Go only previews the [picker](docs/screenshots/reminders/choice.png).

Reminders follow the selected city's saved Jamaats, including Jummah and enabled Ramadan changes. They follow timetable edits even when the silence schedule has not been updated. Pausing silence or excluding a prayer from silence leaves reminders alone. Switching to a city without a repeating Jamaat pauses reminders until times are available. The reminder choice stays on this phone.

The next native build shows the scheduled Jamaat time and city in each reminder. Android controls sound and delivery. Battery Saver and deep sleep can delay a notification. If reminders arrive late, check **Settings → Advanced settings → Battery & background activity**. Khushu skips expired reminders and leaves Do Not Disturb and its wake-up allowance alone. Reopen Khushu after a force-stop.

## Launch screen

The Expo splash plugin in mobile/app.json centers the existing gold foreground emblem on Khushu green. The [launch view](mobile/src/features/Launch.tsx) adds the wordmark and mosque skyline before fading into Prayers. Reduced motion skips the animated transition. Rebuild the native app to check the handoff from the system launch screen. Expo Go displays its own startup UI.

## Interface preview

The [Khushu launcher icon](mobile/assets/icons/icon.png) uses the [editable eight-point emblem](mobile/assets/icons/khushu.svg). Expo uses the opaque 1024 px PNG for iOS and the legacy Android icon. Android adaptive and themed icons use the transparent foreground and monochrome PNGs in the same folder. Rebuild the native app to update its home-screen icon.

[Current prayer](docs/screenshots/current-prayer.png) · [After Azaan](docs/screenshots/after-azaan.png) · [Jamaat editor](docs/screenshots/custom-duration.png) · [Default duration](docs/screenshots/default-duration.png) · [Comparison](docs/screenshots/comparison.png)

Earlier Silence design studies · [Light mode](docs/screenshots/light.png) · [Dark mode](docs/screenshots/dark.png) · [Urdu](docs/screenshots/urdu.png) · [Arabic](docs/screenshots/arabic.png) · [Time review](docs/screenshots/review.png)

From `mobile`, run `npm run start:go` and press **a** with the Android emulator open. In Expo Go 58, tap a prayer to edit its Jamaat, or switch cities by tapping the city name. Under Settings → Advanced settings → Developer settings, Test silence offers 1, 2, 3, 10 or 15 minutes. The one-minute test starts one minute after opening the review. Longer tests keep the two-minute countdown. Confirm the displayed window to schedule it. One-time silence tests require daily silence to be off. The separate Send in 1 minute action tests a notification without changing daily silence or prayer reminders. Short tests require an updated native build. Keep the longer trials for idle testing. The clock uses the device time. The language button saves an English, Urdu, Arabic or device-language preference. Display and preview controls work without the native module. Only a standalone Khushu Android build or custom development client can manage permissions, confirm scheduling or report rule observations.

## Start here

The current source targets Expo SDK 58 with React Native 0.88.2. Android preview 099c4949 includes daily automation. Use the existing `mobile` project in this checkout. Its npm name and Expo slug are `khushu`. Both platform identifiers are `com.khushu.app`. Android requires API 29 or newer. Other platforms support preview only.

- [Setup, results and physical phone protocol](TESTING.md)
- [Android module](mobile/modules/prayer-silence/android/src/main/java/com/khushu/silence) owns a one-time test or a recurring snapshot, the revision, alarm delivery times, rule observations and cancellation. The credential-protected preferences are local to the phone. Reconciliation starts after first unlock following reboot.
- [Test screen](mobile/src/app/index.tsx) reads the native snapshot on launch, foreground, receiver updates and manual refresh. It follows the phone theme and defaults to the phone language. The confirmation freezes an absolute preview beginning two minutes from opening the dialog. An expired preview must be requested again.
- [Time rules](mobile/src/domain/windows.ts) and [fixtures](mobile/tests/windows.test.mjs) exercise future prayer scheduling separately. SQLite stores the language, calculation settings and city-specific Jamaat plans. The Android receiver uses its own persisted snapshot without accessing SQLite.

## Karachi first-time setup

In English, open **Prayers → Set up Jamaat times** with an empty Karachi schedule. [Review the suggestions](docs/screenshots/khi-setup.png), tap any prayer to edit it, then choose **Save all 5 times**. You can also skip setup or enter times manually. Saving the timetable leaves silence controls separate.

These are December 2026 examples. Check your mosque’s times as seasons change. Fajr, Dhuhr, Asr and Isha are fixed until edited. Maghrib follows the calculated beginning by two minutes. The setup checks the current Karachi date only. No mosque feed or automatic seasonal updates are included.

## Local backup and restore

The next Android build removes overlay and legacy shared-storage permissions. Use the system picker to save and open backup files. Android automatic backup is disabled, and explicit Android 12+ rules exclude local app files, databases and settings from cloud backup and device transfer. To move to a new phone, export a JSON backup and review it there. Check permissions and Daily silence separately.

Optional AlAdhan comparisons now cache only the five validated prayer times per date and the metadata needed to verify the month. Existing cached months remain readable and are replaced on the next download.

In English, open **Settings → Backup & restore**. Choose **Create backup** to save a JSON file in a folder or **Share setup** to choose a recipient or app using your phone’s share menu. Both include all saved cities, schedules and silence preferences. Anyone with a copy can read and customize it. Later edits stay on each phone. No Khushu account or server is involved.

Choose **Restore from file** and select the JSON file. [Use Jamaat times only](docs/screenshots/kh-rev-times-review.png) updates the regular prayers shown for your current city. It keeps your other times, calculation method, prayer selection, special schedules and silence preferences. New prayers use the local default duration and zero lead. Azaan and prayer-start offsets continue to follow their original rules. If the file has no regular times for your city, you can cancel and select another city in Settings.

For a full transfer, choose **Review complete setup** and then [Restore complete setup](docs/screenshots/kh-rev-times-full.png). This replaces prayer settings in every city, including calculation settings, regular plans, Jummah and Ramadan, durations and selected prayers. Both actions offer Undo until you close the confirmation. Neither applies a live silence schedule. Review the times in Silence before enabling or applying changes.

Restore accepts Khushu version 1 JSON backups up to 64 KiB. Keep the original .json extension and avoid extra extensions. Khushu checks the file size, type, structure, dates and allowed settings before review. It rejects duplicate keys. Only import backups you trust. The format is readable and does not authenticate the creator.

## Seasonal review

The English Prayers page checks today and the next seven days in the saved city. A [review prompt](docs/screenshots/khi-smart-first.png) appears when a Jamaat falls before the calculated start, at or after sunrise for Fajr, or at or after the next prayer for other entries. Check with your mosque before editing. **Try** opens a proposed fixed Jamaat in the editor. **Choose my own time** keeps your current settings in the editor. Neither choice saves anything until you confirm. The suggestion uses the latest local start across applicable days plus the usual prayer delay, rounded up to five minutes except for Maghrib. It is only offered when valid on each applicable date. A saved fixed time stays fixed after that week. Quiet lead time is independent. **Remind me tomorrow** hides the prompt for the rest of that city's day. This is an offline in-app check. It sends no notifications and does not change a saved plan or Android alarm.

## Choosing prayers for daily silence

Open **Silence → Choose prayers** to [select prayers](docs/screenshots/khi-selection-choices.png) for the current city. All saved prayers are selected by default. Switching a prayer off keeps its Jamaat visible on Prayers. Friday Jummah shares the Dhuhr switch. Ramadan times follow their corresponding prayer. Keep at least one recurring prayer selected, or use the Daily silence switch to stop all automation.

**Save choices** stores the selection without enabling silence. If daily silence is already on, use **Save & review**, check the [quiet periods](docs/screenshots/khi-selection-view.png) and tap **Apply changes**. The previous schedule stays active until applied or turned off. A different selected prayer can still silence the phone during an overlapping period.

## Daily silence · Android source, device verification pending

1. Save Jamaats for the prayers you attend. Use **Settings → Regular Jamaats** to check all five. A saved Jummah can replace Friday Dhuhr. Confirmed Ramadan overrides use the same date rules as the timetable.
2. On a native Android build, open **Silence** and tap the **Daily silence** switch or **View schedule**. The older installed preview calls this **Review daily silence**. Check the city, local dates and quiet periods. **Show more days** expands the list. Only **Turn on daily silence** opts in. A period already underway can start immediately. Android Expo Go shows the review only.
3. The schedule repeats offline. **End now** skips the remainder of the current merged period. Switching **Daily silence** off stops recurring requests and keeps your Jamaats. Turn it off before using the separate one-time test.
4. With daily silence already enabled, the English Android Jamaat editor offers **Save & update silence** for a matching, idle schedule. Check the quiet period above the button. Khushu saves the timetable first, then checks Android’s returned schedule and revision. A change that would immediately silence the phone requires review in Silence. If the update cannot be confirmed, the saved time remains available for review.
5. For timetable-only saves, removals, pending changes, calculation settings or a city change, choose **Silence → Review changes → Apply changes**. The previously approved schedule remains in use until replaced or disabled. If all plans are removed, explicitly turn off the previous schedule.
6. In the updated native build, use **Silence → Pause silence** between quiet periods. Skip the named period (including any overlapping prayers) or pause for the rest of the scheduled city's day. Android schedules the next eligible period immediately. **Resume now** can start silence during a skipped period. Existing **End now** decisions are preserved. While paused you can save timetable changes and apply them after resuming. Turning daily silence off clears the pause.

The [review](mobile/src/domain/automation.ts) sends a versioned city schedule and epoch windows. [Kotlin](mobile/modules/prayer-silence/android/src/main/java/com/khushu/silence/Daily.kt) checks the windows against an independent calculation before accepting them. Android Adhan 1.2.1 calculates daily beginnings locally. The scheduler registers up to six upcoming starts and protects the nearest end. The native receiver can use the saved current window directly at its start. End and recovery events refresh the rolling week plus guard dates. In Developer settings, App details separates alarm callbacks from requests sent to Android. Neither confirms that a call was silenced. It uses the saved time zone, combines touching periods and arms the end before activating the app rule. Ambiguous or missing local times block a new review. During later clock changes the affected occurrence is skipped and flagged. Check Phone access if Android interrupts scheduling. Release and timing reliability require supervised device tests.

### If Alarms & reminders access changes

On Android 12 and later, turning off exact alarm access during silence can remove both the scheduled end and its retry. Khushu keeps an inexact backup alarm. The next native build also requests a one-time recovery job for the end of that period. Android can delay both backups, especially during idle. Restore access in **Silence → Phone access** for future prayers. If silence persists, check Khushu's rule in Android's Do Not Disturb settings. Other rules and manual Do Not Disturb may still be active.

## Battery and background activity

In the English Android app, Silence checks for an app-specific background restriction while daily silence is enabled. If Android reports a restriction, open **App info → Battery** and allow background activity. Khushu checks again when you return. **Settings → Advanced settings → Battery & background activity** also provides help if your phone stops apps while locked. Some manufacturer settings are invisible to Android’s standard check. A quiet screen does not guarantee alarm delivery.

The check adds no permissions, automatic exemptions, periodic jobs or changes to the timetable. It does not adjust phone settings on your behalf.

## One-time silence status

In the current source, open **Settings → Advanced settings → Developer settings**. Build 099c4949 still has these tools under Silence.

In the English Android preview, **Scheduled** means the one-time test is queued. Before it starts, **Cancel session** cancels that test. During the test use **End now**. Android 10–14 can accept a request without reporting whether Khushu’s rule is active. These phones show **Silence requested** after the start request and **Stop requested** after an automatic release request. **Test cancelled** confirms the saved cancellation. Check the phone’s Do Not Disturb setting if calls still stay quiet. **Retry stop** asks Android to release only Khushu’s rule again.

On Android 15 or later **Active** requires a positive rule observation. Missing access, failed commands and unexpected unknown states still require attention. None of these statuses establishes whether a particular caller can ring.

## Jummah and Ramadan previews

Open [Settings](docs/screenshots/special-settings.png) in English. Each city has its own schedules. Changes go into the timetable first. Apply them in Silence to update the Android schedule.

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

Tap any prayer and choose **Fixed time** to keep a clock time, **At start** to follow its calculated beginning, or **After Azaan** to add 1–120 minutes. Choose **Prayer start** if Azaan follows the calculated beginning, or **Mosque time** to enter a daily Azaan clock time yourself. Update a manual Azaan when the mosque schedule changes. Suggested regular-day delays are 30 minutes for Fajr, 15 for Dhuhr, Asr and Isha, and 2 for Maghrib (tap minus once for 1). These are editable preferences, not verified mosque times. Review the Jamaat and quiet period before saving. Automatic choices recalculate for each date using your selected method and Asr setting. They do not fetch your mosque’s actual timetable. Previously saved clock times remain fixed. Saving a prayer alone never enables Do Not Disturb.

**Settings → Advanced settings → Compare with AlAdhan** requests a month only on explicit refresh. The request sends preset city coordinates, time zone, month, method and school to [AlAdhan](https://aladhan.com/prayer-times-api). The app [validates](mobile/src/domain/calendar.ts) the entire month before caching it in SQLite by request. The comparison never replaces local calculations or saved Jamaat times.

### 3 · Make setup easy for all ages

With an empty English timetable, **Prayers → Set up Jamaat times** opens an optional guide. Check the city and save one or more prayers. **Continue to Silence** opens the review flow without enabling automation. Skip returns to Prayers.

In English, open **Settings → Regular Jamaats** to see all five prayers for the selected city. Tap a prayer, review its quiet period and save it individually. The list shows the calculated beginning and how each saved Jamaat is set. It shows a mosque Azaan only when you entered one. Even on Friday or during Ramadan this list edits the regular schedule. The Prayers tab shows the applicable schedule for the selected day.

In **Settings → Default duration**, review the affected times and save a city-wide default. New Jamaats use 15 minutes until you choose another duration. Turn off **Use default duration** in any prayer to customize it. Previously saved durations stay custom until explicitly linked.

The Prayers tab shows the next saved Jamaat in the selected city, even after midnight. Tap the [compact summary](docs/screenshots/jamaat-summary.png) to edit it and see its quiet period. **Silence → View schedule** combines touching or overlapping windows. Use **Settings → Advanced settings → Developer settings** for the separate one-time Android test and diagnostics. Only the native build can report real access and test status.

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
