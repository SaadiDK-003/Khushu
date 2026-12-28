# Khushu Android verification

## [Android preview a46afb54](https://expo.dev/accounts/khushu-namaz-app/projects/khushu/builds/a46afb54-fb58-4495-88a5-b85bc7e071b5) · 28 December 2026

Submitted one Android preview APK with the existing EAS signing credentials and `--no-wait`. Includes DND backup recovery, tab switching improvements and local Silence History. Build completion and physical testing pending.

## Silence history · 28 December 2026

Reused emulator-5566 on API 35. An isolated APK compiled from Scheduler, Receivers, ReleaseJob, Daily, Window, History and HistoryStore ran one synthetic daily Asr interval with policy and exact alarm access. Killed its process before each boundary via adb shell am kill. Android dumpsys notification recorded DND on at 14:47:00.077 PKT (+77 ms), off at 14:48:00.096 (+96 ms) and the external ringer normal at 14:48:00.099. The history read after process restart returned a single confirmed Asr record with timestamps 14:47:00.083 and 14:48:00.096. History was empty before activation and after clearing. Verified six starts and one end still pending after clearing via dumpsys alarm. Removed the trial APK and verified DND off.

In Expo Go opened Settings → Advanced settings → Silence history. Confirmed the unsupported-build message and return to Advanced settings. Used a temporary read-only copy of the emulator record and a labelled Android 11 sample to check layout and expansion. Removed both fixtures. The full Expo bridge, physical-device delivery, history clearing through the production UI and long idle still need a new signed APK. No physical phone changes, calls or Expo build.

Passed 40 standalone Kotlin JUnit tests, 95 JS tests, type checking and lint. History uses a separate local store. Tests cover duplicate starts and retries, early ends, revision and window mismatches, clearing, retention, malformed input, missing ends and request-only states.

## Tab response · 28 December 2026

Restarted the existing SVT_Test_API_35 AVD on emulator-5566 in read-only mode, standard 1080 × 2340. Expo Go 58.0.6 via npm run start:go, English, five saved Karachi suggestions. The new dashboard mounts pages on first visit, then uses React Activity to disconnect hidden effects and preserve the rendered trees. The native status subscription stays above the tabs. No scheduling or permissions changes.

Each run warmed up Silence → Settings → Prayers, reset gfxinfo and repeated the loop four times with 850 ms pauses between adb input taps. Paired UP eventTime from dumpsys input with the first app FrameCompleted from dumpsys gfxinfo host.exp.exponent framestats for each tap. Two runs per version, 24 measured switches each. This estimates first visual response, excluding initial visits. It does not measure when every detail finishes drawing.

| Median response | Original | Updated |
| --- | ---: | ---: |
| Silence | 148.3 ms | 73.4 ms |
| Settings | 160.7 ms | 67.9 ms |
| Prayers | 243.9 ms | 88.0 ms |
| Combined | 160.7 ms | 81.4 ms |

Mean 186.9 → 78.5 ms. Android flagged 34/120 frames before and 25/25 after. Fewer frames were drawn, but the remaining frames still missed deadlines. No claim of smooth 60 fps or production phone speed. Retaining visited pages can increase memory use. Recheck response, memory and actual DND delivery on the signed APK. Expo Go only supports the silence preview.

Checked all three pages, the five saved times, tomorrow → another tab → today, countdown across a hidden minute boundary and System → Dark → System. Left the emulator on Prayers. Passed npm test (93), npm run typecheck, npm run lint and git diff --check.

## Recovery after losing exact alarms · 27 December 2026

Reused emulator-5566 (Android 15, API 35), automatic clock, synthetic one-minute daily Isha. Installed an isolated trial APK with the current Window, Daily, Scheduler, Receivers and ReleaseJob Kotlin sources. DND access granted throughout. The signed preview and physical phone were untouched. Tested using adb shell am kill, appops, dumpsys alarm, jobscheduler, notification, audio and power. No calls.

- Killed the background process during active silence and denied SCHEDULE_EXACT_ALARM. The inexact alarm and one-time job survived. Android started the closed process for ReleaseJob. DND off at 21:50:06.325 for a 21:50 end with access still denied. The job cancelled itself during cleanup. Adjusted cleanup so the running job finishes normally and refreshed the elapsed job delay on wall-clock changes.
- Recompiled and repeated the denial with screen awake. DND on at 21:51:11.929 in an already active period. Due 21:52, DND off at 21:52:12.092 (+12.092 s), ringer normal at 21:52:12.103. JobScheduler recorded jobFinished. No access restoration or activity launch required for release. Restoring permission afterwards rebuilt six starts and one end. Both recovery methods remain subject to Android delays. No exact delivery guarantee after revocation.

- Ordinary automatic silence with exact access restored, screen asleep and process killed before each boundary. DND started at 21:53:00.093 (+93 ms), stopped at 21:54:00.079 (+79 ms) and external ringer normal at 21:54:00.085. The job, backup and retry were gone. Six starts and one end remained. Removed the trial package. DND off, automatic clock on, original Khushu visible.
- Passed standalone JUnit (36), npm test (93), npm run typecheck, npm run lint and git diff --check. Full bundled build, physical phone, permission loss in deep idle, clock change and one-time test recovery remain unverified for this change.

## [Android preview 7b6faad4](https://expo.dev/accounts/khushu-namaz-app/projects/khushu/builds/7b6faad4-42bd-4c39-b99f-15b39a8134fa) · 27 December 2026

Submitted one Android preview APK with the existing EAS signing credentials and `--no-wait`. Includes DND recovery and status, reminders, display caching, permission and privacy changes. EAS reported intermittent Android dependency download failures at submission. No monitoring or retry.

**Upgrade on RMX3268, Android 11.** EAS finished. Verified APK package, minimum SDK 29 and signing certificate against the installed preview. Installed in place with `adb install -r --no-streaming` at 20:56:50 PKT. Installed APK SHA-256 matched the download. Before launching the update, all seven daily alarm timestamps matched the originals. Fajr 06:30–06:45, Dhuhr 13:30, Asr 16:45, sunset-based Maghrib 17:54, Isha 19:45 and following Fajr 06:30. Policy access and battery exemption retained. DND off and both ringer modes normal. Widget provider registered without a placed instance before and after. No overlay or legacy shared-storage permissions. Verified packaged cloud and transfer exclusions using aapt2.

**Same signed APK, API 35 emulator.** Used synthetic dates with the five saved suggestions. Five-minute Fajr reminder showed the correct 06:30 Karachi time. Advancing to 06:29:50 after delivery left that notification visible at 06:30:16. DND started with the app in the background. Turning off DND manually produced “Do Not Disturb is off” and the phone remained audible. End this period advanced the display and alarms to Dhuhr without disabling daily silence.

**Realme follow-up.** Silence showed Scheduled, all five prayers and coverage through 3 January. Regular reminders off. Requested a one-minute developer notification at 21:02:42 PKT, went Home and ran adb shell am kill. Confirmed process absent before delivery. Android recorded the post at 21:03:42.133. Cold activity launch took 1404 ms via am start -W. Opened and cancelled the share chooser. Saved Khushu-20261227-210422.json in Downloads/Khushu and opened the restore preview. All five times matched, including 17:53 for today's Maghrib. No import applied. At 21:06:30 all seven alarm timestamps still matched, DND off and ringer normal. Mixed UI session via dumpsys gfxinfo had 29/194 janky frames. No physical call, overnight idle, live DND transition or placed widget verified in this run.

**Emulator recovery limitation.** With Dhuhr active, advanced the test clock and denied exact alarms at 13:44:41. Only an inexact backup remained with a delivery window extending about 11 minutes beyond 13:45. DND was still active 53 seconds after the scheduled end. Restored exact access and observed DND off at 13:45:53.664. Independent backup release remains unverified. Restored automatic time, permissions and original off states for daily silence and reminders. No alarms left on the emulator.

**Dedicated Realme tab test.** Cancelled the restore preview. Two runs each warmed all three tabs, reset gfxinfo and repeated Prayers → Silence → Settings → Prayers four times with 850 ms pauses. Android flagged 20/20 frames in each run, including 12 slow UI thread and 12 slow bitmap upload counts per run. Grouped framestats at gaps over 500 ms into 12 groups per run. Median first frame duration (intended vsync to frame completed) across eight visits per tab was 61.4 ms for Silence, 38.2 ms for Settings and 59.7 ms for Prayers. These are frame durations only. No matched pre-upgrade baseline. At 21:08:58 all seven alarms, DND, ringer, access and battery exemption still matched pre-upgrade state. No Khushu wake lock observed in the sampled power dump.

## Security and privacy review · 27 December 2026

On the same API 35 emulator, the installed APK hash matched ccab3c63 and apksigner verified the v2 signature. Inspected the packaged manifest with aapt2 and dumpsys package. No debug flag, automatic backup disabled, Khushu receivers and file providers private. No location, contact, microphone or call-log permissions. Daily silence was off and DND access was not granted. No active silence trial in this audit.

The existing signed APK declared overlay access and legacy storage permissions capped at API 32. Added Expo blockedPermissions for those three entries. Verified removal directives and allowBackup=false in an isolated expo prebuild. Compiled and linked the new data extraction rules with aapt2 and installed an isolated test APK with those rules. Emulator Backup Manager was disabled. Verify the next merged release manifest and real device transfer before release.

The existing preview rejected an incomplete JSON file and previewed all five Karachi times from a valid synthetic file. Cancelled both the import and Android share chooser. No data was sent. Removed the test files and trial package. Retest export, share and restore on Android 11 and 15 with the new APK. AlAdhan cache filtering and old-format reads passed local tests. No live calendar download. No obvious private keys or common credential patterns in the current tracked files. This was not a Git history scan.

Both npm audit and npm audit --omit=dev reported eight dependency entries (two high, six moderate). The high entries were css-select and domutils under react-native-svg. Khushu uses bundled SVG components. No remote or backup-supplied SVG parsing path was identified. Other findings included css-what and minimatch under Expo fingerprinting. No compatible patched versions were found in the installed ranges. Recheck upstream fixes before release. No forced overrides or Expo downgrade. Gradle 9.4.1 is in the affected range of [GHSA-586q-8676-p43g](https://github.com/gradle/gradle/security/advisories/GHSA-586q-8676-p43g). No precompiled Gradle script plugins were found under the inspected source sets. Recheck when changing the build toolchain.

Passed 93 JS tests, 35 Kotlin tests, type checking, lint and git diff --check. No changes to silence scheduling or alarm identities.

## Battery and tab performance · 27 December 2026

Reused one API 35 emulator at 1080 × 2340 with five suggested Karachi Jamaats saved. Signed preview ccab3c63 had daily silence and reminders off, no widget placed and no pending Khushu alarms. No phone settings changed. Three cold activity launches after Home and background process kill took 1125, 1065 and 978 ms according to Android `am start -W`. These timings exclude any remaining splash and JavaScript initialization. After warm-up, 36 switches produced 55 janky frames out of 180. Signed process PSS was about 116 MiB after startup, 125 MiB after switching and 119 MiB after backgrounding.

The signed app stayed in the background while Expo Go was profiled. Its process CPU time was unchanged over one minute and increased by about 0.14 s over a subsequent roughly 16-minute idle sample. No held Khushu wake lock or scheduled job was seen in the sampled dumps. This is a short idle check without active automation. Battery drain with a widget, reminders, or scheduled DND on a real phone remains unmeasured.

**Display reuse.** Only the last set of display inputs is retained for each of Next Jamaat, seasonal notices and the Silence preview. A fresh instant selects the current prayer. Each date or saved input change invalidates the relevant result. Publishing and native receivers do not consume these caches.

Expo Go, same emulator and five saved times. Each run used one warm-up loop followed by six Prayers → Silence → Settings → Prayers loops with 850 ms pauses. Captured `dumpsys gfxinfo host.exp.exponent framestats` and user plus system process CPU ticks. Third run relaunched each version.

| Run | Original janky frames | With reuse | Original CPU | With reuse |
| --- | --- | --- | --- | --- |
| 1 | 27/90 | 24/90 | 9.89 s | 5.18 s |
| 2 | 26/90 | 26/90 | 6.67 s | 5.32 s |
| 3 | 29/110 | 30/112 | 8.64 s | 8.80 s |

Combined 82/290 vs 80/292. Results varied, including a separate 12-switch JS thread sample of 2.87 s vs 2.98 s. No consistent device smoothness or battery improvement established. A separate Node microbenchmark of the three calculations across six visits, with a fresh timetable object per run, gave median 66.85 ms vs 3.87 ms across 12 alternating pairs after warm-up. Outputs matched. This isolates calculation cost and excludes rendering.

Passed npm test (92), typecheck, lint, standalone Kotlin JUnit (35) and git diff --check. No native scheduling changes in this audit. The signed preview remains on Prayers. Retest the new code with active silence on a future bundled build.

## Offline prayer reminders · 27 December 2026

Reused the running Android 15 emulator. Installed a separate temporary APK compiled from the Kotlin reminder and daily receivers, with synthetic Friday times in Karachi. Disabled Wi-Fi and mobile data and verified no default network. Measured Android notification enqueue times, not audible alerts. The normal signed preview was installed separately for viewing.

| Test | Observed |
| --- | --- |
| Notifications denied | Reported missing access and queued no reminder. Daily alarms intact. |
| Jummah 15 minutes, screen asleep, trial process killed | 12:46:00.087 (+87 ms) |
| Jummah 10 minutes, screen asleep, Battery Saver | Deferred until saver was disabled, 12:51:12.697 (+12.697 s) |
| Jummah 5 minutes, forced deep idle with display awake | Deferred until idle ended, 12:56:05.406 (+5.406 s) |
| Jummah silence in forced idle | On 13:01:00.074, off 13:02:00.092, normal ringer. Process killed before both alarms. |
| Revised Asr 10 minutes, process killed | 16:35:00.074 (+74 ms). Correct 4:45 PM Karachi label. |
| Revised Isha 5 minutes, Battery Saver and forced idle, temporary battery exemption | 19:40:00.102 (+102 ms). Correct 7:45 PM Karachi label. |

The first three reminders used the previous text. Advancing the test clock left an old countdown visible past Jummah. With the revised code, advancing beyond Asr cleared the notification, and rolling back to Friday midday restored the correct upcoming Jummah reminder. Changing the Isha timetable moved only the reminder. Clearing the source, restoring it and switching reminders off kept the six silence starts and one end unchanged. Final Off removed the pending and posted reminder.

Removed the temporary exemption and trial APK, restored connectivity and automatic time, and verified normal ringer, DND off and no trial alarms. No physical notification delivery test. Battery Saver and deep idle can still delay unexempted reminders.

## Jummah and Ramadan checks · 27 December 2026

**Phone report.** The user observed successful Asr silence from 16:45 to 17:00 and a shortened Isha trial from 19:30 to 19:35 instead of the usual 19:45 to 20:00. No device logs, call results or drift measurements were collected for these observations. The current saved Isha setting was not inspected.

**Schedule comparison.** Used the existing API 35 emulator profile and a temporary APK compiled from Daily, Window, Scheduler and Receivers. Generated 268 JavaScript daily reviews for Karachi with a synthetic first fast of Friday 25 December 2026. For 29 and 30 days, checked every date from two days before the first fast to the second day after the final fast, with enabled overrides, disabled overrides, exclusions and no Jummah replacement. Native Daily.verify accepted all 10,854 window comparisons, including overlapping review dates. These dates are test fixtures only.

**Alarm trials.** Published one 29-day synthetic schedule with DND and exact-alarm access. Advanced the emulator clock between periods. Killed the background trial process before and during each period and turned off the screen. Android reported the following transitions in Karachi time. No phone calls were made.

| Synthetic date | Period | Scheduled | DND on | DND off |
| --- | --- | --- | --- | --- |
| Dec 24 | First Taraweeh evening | 20:15–20:16 | +77 ms | +67 ms |
| Dec 25 | Friday Jummah, one minute before 13:01 | 13:00–13:02 | +63 ms | +135 ms |
| Jan 22 | Regular Isha on the evening of the last fast | 19:45–19:46 | +66 ms | +85 ms |

The ringer returned to normal after each end. Android queued Asr after Jummah with no second Dhuhr start, then Ramadan Dhuhr at 13:15 on Saturday. After the final fast, the next day showed 06:30, 13:30, 16:45, 18:12 and 19:45. Removed the test APK, restored automatic time, verified DND off and no trial alarms. The clock jumps exercise recalculation, not uninterrupted month-long delivery. Live alarm trials covered the 29-day profile only.

Passed 90 JavaScript tests under both local and America/Los_Angeles time zones, 33 Kotlin JUnit tests including the final Taraweeh crossing midnight, type checking, lint and git diff --check. No production code changed for this verification.

## Sound preferences and exact-alarm access · 27 December 2026

Android 15 emulator, isolated APK compiled from the Kotlin scheduler and receivers with a short synthetic recurring period already in progress. The temporary test activity set the initial vibrate state. No new audio permissions in Khushu. No test calls.

- With the process killed during silence, the ringer returned to vibrate at 16:07:00.077 PKT (+77 ms). With manual priority DND already on, Khushu's rule was inactive at 16:08:02 and manual DND remained active.
- Baseline with DND access retained and exact alarm access revoked during silence via appops lost all its pending alarms. At 16:09:04 the rule was still active after a 16:09 end. Granting exact alarm access again released the rule and restored scheduling.
- With an initial inexact backup requested 30 seconds after the 16:10 end, Android kept the backup after revocation and released DND at 16:11:22.288 (+82.288 s). The test activity remained closed. The final implementation requests the backup five seconds after the end to leave time for normal cancellation.
- Final fallback timing trial with exact access revoked during the period and only the inexact fallback remaining. End due 16:12:00, fallback requested for 16:12:05, DND off at 16:12:28.102 (+28.102 s from end), ringer normal at 16:12:28.105. Exact access still denied. Longer windows or idle can cause longer delays. Regranting access restored six starts and one end.
- Rebooted during silence at 16:12:43. The unlocked emulator started RecoveryReceiver at 16:13:26.556. Confirmed active DND and all three release alarms. Killed the process. DND off at 16:14:00.081 (+81 ms), normal ringer at 16:14:00.083. Only the next end and six starts remained.
- Manually switching DND off snoozed the rule even though its Android condition remained true. On a fresh status read the revised scheduler returned dndOff=false before the override and true after it. Audio remained normal. Removed the test package. The new Silence screen wording needs a bundled UI check.
- JVM simulation rebuilt the rolling timetable across 450 consecutive prayer boundaries over 90 Karachi dates, checking Friday replacement and six distinct future starts. This measures schedule calculation only. It cannot establish 90 days of Android delivery.
- Passed 32 standalone Kotlin tests, 88 JavaScript tests, type checking, lint and git diff --check. The separate one-time developer test uses the same inexact protection but was not exercised here. No new Expo build or physical verification.

## Android 15 emulator reliability checks · 27 December 2026

**Reboot and deep idle.** A second isolated trial used the app's recovery receiver and broadcast filters. Verified a new boot ID, an unlocked Android user and a system broadcast starting RecoveryReceiver without launching the activity. Six starts and one end returned. Simulated unplugged power, killed the background process, put the display to sleep and forced deep idle. Android recorded DND on at 15:54:00.078 PKT (+78 ms). Killed the process again. DND off at 15:55:00.078 (+78 ms), external ringer normal at 15:55:00.080. Confirmed IDLE and Asleep before waking. Six starts and one end remained, with no pending retry. Removed the trial package. Pre-unlock recovery and the production APK's full boot path remain unverified.

Used a disposable API 35 emulator and a separate trial APK with the current Daily, Scheduler, Window and Receivers Kotlin sources and a synthetic one-minute recurring prayer. DND and exact alarm access granted. No physical phone or Expo build involved. `npm test` passed 88 tests and standalone JUnit passed 30 Kotlin tests.

Battery Saver enabled, screen on, process absent before start. Android notification history recorded DND on at 15:50:00.137 PKT (+137 ms). Confirmed the 15:51 END and 15:53 RETRY were both pending. Killed the background process with `am kill` again while active. Android recorded DND off at 15:51:00.122 (+122 ms), normal external ringer at 15:51:00.131. Six future starts and one end were pending. No test call. This does not cover deep idle, force-stop, pre-existing manual DND or Realme overnight cleanup.

## [Android preview ccab3c63](https://expo.dev/accounts/khushu-namaz-app/projects/khushu/builds/ccab3c63-ddbe-4e6a-9015-b51b019f7371) · 27 December 2026

**Full recovery on RMX3268, Android 11.** Exported to Downloads, checked SHA-256 against a second copy and validated the JSON with the app parser. Disabled daily silence and verified the rule was inactive and its alarms gone before running `adb shell pm clear com.khushu.app`. Cold launch showed five empty Jamaat slots. The original file survived with the same checksum. Restore complete setup recovered all five times, durations and the Jummah setting. Android revoked DND access. Restored access through Android Settings and turned daily silence back on separately. All seven pending START/END entries in `dumpsys alarm` matched the original timestamps. DND was off and the ringer normal. Android battery exemption and Realme standby wakeup and sleep exemptions survived. The existing 5 × 2 widget displayed the next prayer and countdown. The picker still showed the icon. Launcher data was untouched. This test checked scheduling only. A live transition and call after recovery remain unverified.

Submitted one preview APK with the existing signing key and `eas build --platform android --profile preview --non-interactive --no-wait`. Includes the daily DND backup release, 5 × 2 widget sizing, resizing, Android 11 picker image and corrected test label.

RMX3268 Android 11, 27 December 2026 PKT. Before upgrading, Android notification history confirmed the user's Zuhr observation on a39675cd. DND on at 13:30:00.360 (+360 ms), off at 13:45:00.463 (+463 ms), external ringer normal by 13:45:00.472. END delivered normally. This was not a missed-end recovery.

Verified matching signing certificates with apksigner, installed ccab3c63 at 14:06:53 with adb install -r --no-streaming and matched installed APK SHA-256 to the download. Confirmed Scheduled · Karachi, 5 of 5 and all seven daily alarm times unchanged with dumpsys alarm. Fajr 06:30, Dhuhr 13:30, Asr 16:45, Maghrib 17:53, Isha 19:45, all 15 minutes. Next Asr end 17:00. Battery exemption retained. Final DND off and both ringer modes normal. No phone schedule edits or test calls.

Restarted the launcher without clearing data. Realme picker changed from 4 × 3 to 5 × 2 but still showed only the app icon. Confirmed the packaged 960 × 384 preview and previewImage reference with aapt. The [signed APK on a fresh API 35 emulator](docs/screenshots/widget/api35-picker.png) showed the preview image. Placed the [live widget](docs/screenshots/widget/rmx3268-asr.png) on the second phone home page, verified span(5,2) in dumpsys activity and the countdown changing from 2 hr 33 min to 2 hr 32 min.

Separate isolated API 35 trial APK compiled from the project's Daily, Window, Scheduler and Receivers Kotlin files. Exact alarm and DND access granted. Activated a synthetic recurring window at 14:09:20.428, verified the independent RETRY alarm, deliberately cancelled only END due 14:10:00, killed the background process and turned the screen off. DND remained active after the missed end. RETRY dispatched at 14:12:00.097, DND off at 14:12:00.106 (+106 ms against retry, 120.106 s after original end), ringer normal. Removed test APK and closed disposable emulator. Locked overnight recovery on the physical Realme remains unverified and release-blocking.

## Locked one-minute trial and widget sizing · 27 December 2026

RMX3268, Android 11, signed preview a39675cd, USB connected with battery exemptions above the stock defaults. Daily silence temporarily disabled with user authorization. Scheduled 09:47:17.278–09:48:17.278 PKT. Sent Home, ran am kill for the background process and locked the phone. No Khushu PID before start. Broadcast dispatch recorded at 09:47:17.697 (+419 ms) and 09:48:17.293 (+15 ms). These are dispatch delays, not precise audio timings. Checked the rule active then inactive while locked. The same process remained alive between boundaries. Ringer normal, DND off before unlocking. No test calls. Restored Scheduled, Karachi, 5 of 5 and verified all seven daily alarm timestamps matched the pre-test snapshot. This does not reproduce overnight cleanup or test the local daily retry.

Local widget resources now request five columns and two rows, allow vertical resizing, and include a legacy previewImage and a separate picker layout. Linked resources with aapt2 for SDK 29–36 and verified packaged metadata with aapt. Corrected the one-minute developer retry heading. Type checking, lint, 88 JS tests and git diff --check passed. Confirm actual picker image and initial span on the Android 11 launcher after rebuilding, including resizing an existing placement. No build submitted.

## Release blocker · RMX3268 Android 11 · 27 December 2026 PKT

On b6d31bdd the saved Fajr interval was 06:30–06:45. Android broadcast history shows START at 06:30:00.579. Exit history recorded lock-screen cleanup killing Khushu at 06:31:48.291. Android dispatched END at 06:50:00.002, five minutes late. The app recorded no end callback and there was no pending release retry. At 09:24:57 Khushu's automatic condition was true, no manual rule was active and zen mode was priority. Opening Khushu triggered release at 09:25:11, 2 h 40 min 11 s after the intended end. Confirmed condition false, zen mode off and internal and external ringer normal. Call behavior unverified. This is consistent with OEM background suppression. The exact reason for the missing callback is unconfirmed.

Installed signed a39675cd in place at 09:26:45 after checking package and signing certificate. Verified with adb dumpsys alarm, notification, audio, package, activity broadcasts and exit-info, plus app screens. DND access and exact alarms allowed. Scheduled 5 of 5. Dhuhr 13:30–13:45, Asr 16:45–17:00, Maghrib 17:53–18:08, Isha 19:45–20:00, next Fajr 06:30–06:45. Seven daily boundaries verified after upgrade and again after testing. No schedule edits. Verified the duration editor and reminder choices without saving. User-approved one-minute test notification observed at 09:31:16 after scheduling around 09:30:10. Reminders remain off. Added the widget on the second launcher page, verified countdown change and tap opening Khushu. Ten tab switches yielded 17 Android janky frames out of 17 rendered after counter resets. Small sample, no demonstrated performance improvement. Did not interrupt daily silence for a one-time DND trial.

User authorized Khushu-only background protection. Added Khushu to Android's battery optimization exemption list, verified Don't close and both auto-launch permissions, changed standby wakeup and sleep from Auto to No Optimize, left network unchanged. Repeat a locked, unplugged overnight Fajr trial and verify release before launching Khushu. Do not treat these settings as proof of recovery.

Local follow-up in Daily.kt, Scheduler.kt and DailyTest.kt schedules a revision-bound retry two minutes after the end before requesting daily silence. A normal release cancels or replaces it. Android can delay or suppress both events. This change is absent from a39675cd. Verify dropped END, stale retry during the next prayer, cancellation and real idle delivery in a future build.

## [Android preview a39675cd](https://expo.dev/accounts/khushu-namaz-app/projects/khushu/builds/a39675cd-2842-4759-b2aa-72fedd41a9ea) · 27 December 2026

Submitted once with the existing Android keystore using `eas build --platform android --profile preview --non-interactive --no-wait`. Includes tab optimizations, prayer reminders, individual durations, one-minute developer tests and the Next Jamaat widget. Upload confirmed. The user will report completion. Installation and physical verification are pending.

## Next Jamaat widget · 27 December 2026

Added the widget subscription in mobile/src/app/index.tsx and src/data/widget.ts. Registered JamaatWidgetModule and JamaatWidget in the local Android library, added WidgetPlan, widget layout, provider metadata, strings, drawables and WidgetPlanTest. Reads the existing timetable snapshot with zero lead. The provider owns one non-wakeup RTC alarm shared by widget instances and uses partial updates between Jamaats. No DND or notification actions. The launcher illustration preserves its aspect ratio.

API 35 emulator, 1080 × 2340, standard English display. Pinned a 4 × 2 widget from a temporary isolated APK with the actual Kotlin provider, Android resources and synthetic Karachi data. Verified empty setup, changing Fajr from 06:30 to 06:45, tap opening the host activity, [tomorrow](docs/screenshots/widget/tomorrow.png), and [normal display](docs/screenshots/widget/fajr.png). With exact alarms allowed and the sample process killed, observed [under one minute](docs/screenshots/widget/lastminute.png) at 02:37:52 PKT and [Dhuhr](docs/screenshots/widget/rollover.png) at 02:38:03 following a synthetic 02:38 Fajr. Precise drift unmeasured. Confirmed the minute label changed from 3 hr 51 min to 3 hr 50 min at 02:39, with zero wakeups reported. Removed the temporary APK.

Passed npm run typecheck, npm run lint, npm test (88), standalone JUnit (29), Kotlin provider compilation, aapt2, Expo Android autolinking resolution and npx expo export --platform android. Signed Khushu bridge, physical launcher, reboot, idle delays, battery impact and simultaneous DND delivery still need device verification. No EAS submission.

## Individual durations and quick tests · 27 December 2026

Expo Go on the API 35 emulator, standard resolution, English and 1.0 font scale. Used temporary isolated Karachi preferences. Opened [Silence](docs/screenshots/durations/silence.png) and [Prayer durations](docs/screenshots/durations/prayers.png). Changed [Fajr to 20 minutes](docs/screenshots/durations/custom.png), saved, reopened the list, confirmed 06:30–06:50 and unchanged other durations including Jummah. Relinked the 15-minute default and confirmed 06:30–06:45. Restored the original preferences source and verified the initial empty setup. No physical phone changes.

In [Developer settings](docs/screenshots/durations/dev.png) the one-minute silence review showed 02:27:24–02:28:24. Cancelled the preview. A separate temporary APK with the native test reminder code and notification and alarm access scheduled an elapsed-time alarm at 02:24:35 PKT, then its process was killed. The [test notification](docs/screenshots/durations/quick.png) was visible at 02:25:41 with no repeating alarm. Exact drift unmeasured. Uninstalled the test APK.

Changed DailySilence, PrayerDurations, planEditor, dashboard context, labels, prayerDurations and windows domain code, developer reminder controls and bridge, native Reminders, PrayerReminderModule and Window validation, and JS and Kotlin tests. The daily scheduler and DND receivers were unchanged. Passed npm run typecheck, npm run lint, npm test (88), standalone JUnit (25), native reminder compilation, Android Expo export and git diff --check. Still verify integrated permission flows, duration updates and native readback, DND start, release, cancellation, calls and idle timing in a signed preview. No EAS build submitted.

## Optional prayer reminders · 27 December 2026

Local changes in mobile/src/app/index.tsx, features (PrayerReminders, prayerDashboard, art and AboutKhushu), data/reminders and domain/reminders. The local Android library registers PrayerReminderModule and ReminderReceiver with a dedicated notification channel, bell drawable and permission. The existing silence scheduler, bridge and receivers are unchanged.

Expo Go on API 35, 1080 × 2340, 440 dpi, standard English text. Checked [Settings](docs/screenshots/reminders/settings.png), Off and the [5, 10 and 15 minute choices](docs/screenshots/reminders/choice.png). Saving is disabled in Expo Go. No changes to the user's device or EAS builds.

Compiled the reminder implementation and resources with Kotlin 2.1.20, Android SDK 36 and aapt2. Installed a temporary isolated test APK on emulator-5554 with the same Reminders, ReminderReceiver, Daily and ReminderPlan code, without DND access. Missing notification permission and missing exact alarm access each returned the expected issue with reminders off. With both granted, set a synthetic 01:59 Karachi Fajr at 01:53:25 PKT, backgrounded and killed the test process with adb am kill. The 01:54 alarm delivered [Starts in 5 minutes](docs/screenshots/reminders/posted.png) and scheduled the next day. Verified using dumpsys notification and dumpsys alarm at 01:54:16. Precise delivery drift and audible sound unmeasured. Off removed the notification and pending alarm. Removed the test APK.

Passed npm run typecheck, npm run lint, npm test (85), standalone JUnit (25 including ReminderPlanTest), expo-modules-autolinking resolve --platform android, npx expo export --platform android and git diff --check. Still verify the complete signed app's Save and permission flows, city and timetable edits, reboot, deep idle, real notification delivery and simultaneous automatic silence with test calls. A normal exact alarm may be deferred in idle. The receiver discards reminders at or after Jamaat.

## Tab switching · 27 December 2026

Local change in `mobile/src/app/index.tsx` keeps the scroll view and header mounted, reuses unchanged dashboard SVGs and resets scroll on tab changes. Only the current page mounts. The silence hook and native scheduler are unchanged.

Expo Go, API 35 emulator, 1080 × 2340, English Karachi setup with no saved prayers. Compared original and edited code twice in alternating order. Each run discarded one warm-up loop then measured six Prayers → Silence → Settings → Prayers loops with 850 ms waits and `adb shell dumpsys gfxinfo host.exp.exponent reset` and `framestats` per loop.

| Android janky / rendered | Original | Edited |
| --- | --- | --- |
| First pair | 30 / 96 | 26 / 90 |
| Repeat with both versions relaunched | 30 / 109 | 28 / 113 |
| Combined over 36 switches each | 60 / 205 (29.3%) | 54 / 203 (26.6%) |

Mean worst frame per switch was 42.5 → 43.6 ms then 39.6 → 37.4 ms. Slow frame counts fell slightly, with no consistent peak improvement. Repeat on a signed build with saved prayers before drawing conclusions about the RMX3268. Expo Go cannot test live DND.

At 1080 × 1650 verified scrolling down in Settings, switching to Silence, returning to Settings at the top and opening Prayers. Restored standard resolution. Type checking, lint and all 83 tests passed.

## [Android preview b6d31bdd](https://expo.dev/accounts/khushu-namaz-app/projects/khushu/builds/b6d31bdd-1625-4dd6-bf18-1ae7bf5723b6) · 27 December 2026

Submitted once using the existing Android signing key and eas build --platform android --profile preview --non-interactive --no-wait. Includes theme selection, sharing and selective import, display performance work and the three-screen audit. Finished. On 27 December 2026 verified package and signing certificate, installed with adb install -r --no-streaming on RMX3268 Android 11 at 01:18:18 PKT. DND access granted. Before launch at 01:18:24 all seven pending alarms matched the old build. Dec 27 starts at 06:30, 13:30, 16:45, 17:53 and 19:45, Fajr end 06:45 and Dec 28 Fajr 06:30. Confirmed Scheduled, 5 of 5, Jummah 13:01, 15 minutes, full Isha row, Dec 28 Maghrib 17:54, schedule review and both pause options. Dark survived cold launch (am start -W TotalTime 1731 ms), Light and System worked. Restored System. Updated About screen and Android chooser verified, no transfer. Android initially showed a disabled sample JSON in Downloads. After indexing and reopening Downloads, tapping its tile opened times-only and full review screens. Cancelled without writing settings and removed the sample. Actual import and Undo tested only on the emulator.

After cold launch through Settings, sharing and import review, dumpsys gfxinfo reported 32 janky frames of 214, median 7 ms and p95 69 ms. TOTAL PSS 99481 KB. Single session, no comparison baseline. At 01:23:17 the process was absent after Home and am kill, stopped=false, zen_mode=0 and alarms still matched. Live pause, automatic delivery, release and phone calls on this build remain unverified.

### Frame profiling on RMX3268 · 27 December 2026

Same signed preview, Android 11, 720 × 1600, 60 Hz, battery saver off. Reset graphics counters with `adb shell dumpsys gfxinfo com.khushu.app reset`, performed isolated taps or swipes and collected `adb shell dumpsys gfxinfo com.khushu.app framestats` after settling. Counts below use Android's janky frame metric. The earlier 14.95% reflects the mix of actions in that session.

| Action | Janky / rendered | Observation |
| --- | --- | --- |
| Three Prayers → Silence → Settings → Prayers rounds plus one more switch to Silence | 24 / 91 | Worst frame per switch took 37–85 ms against a 16.7 ms budget. Android counted 14 slow UI thread events and 10 slow bitmap uploads. |
| Open schedule review | 5 / 20 | One opening |
| Show more days | 2 / 2 | One expansion, worst frame about 77 ms |
| Scroll expanded schedule | 1 / 242 | Three swipes, p95 8–9 ms |
| Two cold launches after Home and `am kill com.khushu.app` | 8 / 102 | `am start -W` reported 1635 and 1457 ms. Median frame time was 7 ms both times. |

The slowest tab frames spent much of their time preparing and drawing views. The tab key in `mobile/src/app/index.tsx` remounts the scroll view and shared header, including SVGs. Test keeping these mounted while resetting scroll position on tab changes, then repeat the same measurements to check causality.

At 01:30:36 PKT after Home and background process termination, the process was absent, stopped=false, DND access granted and zen_mode=0. All seven entries in `adb shell dumpsys alarm` matched the pre-test snapshot. No schedule edits or live transitions tested.

## Three-screen audit · 27 December 2026

English Expo Go on API 35, isolated Karachi sample with five regular prayers and Jummah. At 720 × 1600 and 320 dpi, [Prayers](docs/screenshots/ui-audit/prayers.png), [Silence](docs/screenshots/ui-audit/silence.png) and [Settings](docs/screenshots/ui-audit/settings.png) fit above the tabs at standard text size. Checked dark mode and 130% text. [Larger text](docs/screenshots/ui-audit/prayers-large.png) uses scrollable labeled rows. Tested next date, opening the next Jamaat editor, choosing prayers, reviewing the five windows, theme selection, Backup & restore and About. Restored the standard emulator display, System theme, English and original preferences source. Checked native and domain file hashes. No phone or live DND test.

Changed the header and spacing in src/app/index.tsx, simplified Settings and the large-text table in prayerDashboard.tsx and SettingRow.tsx, adjusted the Silence banner and guidance in DailySilence.tsx and labels.ts, and matched the editor switch colors in planEditor.tsx. Type checking, lint, git diff --check and all 83 tests in default and America/Los_Angeles environments passed. Verify the scheduled, paused and active screens on a signed APK.

## Display performance · 26 December 2026

The Prayers table and Next Jamaat now reuse date-specific calculations. The disabled Silence screen looks up the first unexpired window from a local-day preview. Both banners use the existing screen clock. No changes to the native module, schedule publishing, window resolution or native status subscription.

A local Node comparison against a pre-edit snapshot matched 640 results (Next Jamaat and first quiet period) across Karachi, Dubai and both London DST dates, including Friday, Ramadan, exclusions and overnight periods. For five sample Karachi prayers on Dec 26, median calculation time across 60 successive minutes after five warmups went from 1.13 ms to 0.018 ms for Next Jamaat and 2.93 ms to under 0.001 ms for the next preview window. These figures cover repeated lookups after preparation only. Startup, phone frame times, memory and battery usage were not measured.

English API 35 Expo Go, isolated sample plans. Navigating Dec 26 to 27 changed Maghrib from 17:52 to 17:53. Editing Fajr lead from zero to one minute changed the preview from 06:30–06:45 to 06:29–06:45. Restored the original preferences source. npm run typecheck, npm run lint, git diff --check, Android Expo export and 83 tests in each of the default and America/Los_Angeles environments passed. Verify actual DND delivery on the next signed APK.

## Selective timetable import · 26 December 2026

API 35 Expo Go, isolated preferences. Reviewed the same sample JSON in [times only](docs/screenshots/kh-rev-times-review.png) and [full](docs/screenshots/kh-rev-times-full.png) modes. Each took regular Jamaats from zero to five and Undo returned the count to zero. Verified production storage key restored. npm run typecheck, npm run lint, git diff --check and 80 tests passed in both default and America/Los_Angeles test runs. Signed APK, cross-device transfer and native alarm continuity during imports remain unverified.

## Share setup · 26 December 2026

API 35 Expo Go, English, isolated sample preferences. [Share setup](docs/screenshots/kh-rev-share-home.png) opened the [Android chooser](docs/screenshots/kh-rev-chooser.png) with one JSON file. Cancelled without sending. Imported a previous Khushu test file, checked [all five regular times](docs/screenshots/kh-rev-share-review.png), restored and used Undo. Removed the temporary fixture and verified the production preferences source matched its original. Added expo-sharing 58.0.25. npm run typecheck, npm run lint, npm test (76 passing) and git diff --check passed. Real transfer to a second phone, signed APK and iOS still need testing.

## Theme selection · 26 December 2026

API 35 emulator, Expo Go. [Dark](docs/screenshots/kh-rev-theme-dark.png) persisted across cold launch with Android light. [Light](docs/screenshots/kh-rev-theme-light.png) stayed light after switching Android to dark. System followed [dark](docs/screenshots/kh-rev-theme-auto-dark.png) and [light](docs/screenshots/kh-rev-theme-system.png). Left System selected and restored the original emulator mode. npm run typecheck, npm run lint and all 76 tests passed. Physical APK and iOS checks pending.

## Compact Next Jamaat · 26 December 2026

RMX3268 showed Isha partly behind the tabs. On the API 35 emulator at 720 × 1600, 320 dpi and standard text, [all five rows fit](docs/screenshots/jamaat-summary.png) on launch with sample Karachi times. Tapping the summary opened the next day’s Fajr editor with its 06:30–06:45 preview. Restored standard emulator dimensions, density and original preferences source. Physical verification of the revised layout awaits a new APK.

## Silence banner layout · 26 December 2026

[API 35 emulator comparison](docs/screenshots/silence-banner-states.png) with temporary sample periods in Expo Go. Scheduled, active and paused show the day above the time range. Removed the comparison fixture. Type checking, lint and 76 tests passed. Display only, pending verification on the next signed APK.

## [Android preview 9e86e46a](https://expo.dev/accounts/khushu-namaz-app/projects/khushu/builds/9e86e46a-07a3-424d-b3c1-21ab241cb32e) · 26 December 2026

RMX3268 Android 11, 22:27:51 PKT. APK package and signing certificate matched, adb install -r --no-streaming succeeded. Daily silence Off, DND off, no pending alarms before or after, DND access granted and background mode default allow. All five Karachi Jamaats and Jummah 13:01 retained. Cancelled an Asr deselection draft and verified 5 of 5 after reopening. Expanded preview showed Maghrib 17:53 then 17:54 on Dec 27 and 28. Backup and About opened, no file changes. Silence banner wraps AM onto a separate line. Live DND, skip, pause, restore and call tests pending.

After the user enabled daily silence, adb shell dumpsys alarm showed Dec 27 starts at 06:30, 13:30, 16:45, 17:53 and 19:45 plus Dec 28 Fajr and the 06:45 end (PKT). At 22:31:35 Skip Fajr removed both Dec 27 Fajr boundaries and protected Dhuhr 13:30–13:45. At 22:31:52 Resume restored the original alarms. At 22:32:06 after Home and am kill com.khushu.app the process was absent, stopped=false, zen_mode=0 and all seven alarms remained. Pause until tomorrow hidden after Isha as expected. Daytime pause and actual locked-phone transitions still unverified on this APK.

Submitted once with eas build --platform android --profile preview --non-interactive --no-wait. Finished and installed in place on RMX3268. Reviewed Prayers, Silence and Settings in Expo Go on API 35, empty and with five isolated sample Karachi plans. Isha was visible above the tabs. Verified the production preferences source checksum before submission. npm run typecheck, npm run lint, npm test (76 in each of the default and America/Los_Angeles time zones), standalone Kotlin JUnit (22), git diff --check and Android Expo export passed. Verify saved timings, selection, pause and resume, and closed-app DND on the signed APK. No phone settings changed.

## About Khushu and privacy · 26 December 2026

Verified the new [Settings entry](docs/screenshots/khi-about-settings.png) and the full sheet in [light](docs/screenshots/khi-about-light.png) and [dark](docs/screenshots/khi-about-dark.png) themes on the API 35 Android emulator with Expo Go in English. Android Back returned to Settings. Restored light mode and reopened the sheet. Type checking, lint and all 76 tests passed. No native schedule changes or physical phone test.

## Seasonal suggestions and backup validation · 26 December 2026

API 35 Expo Go, English, isolated preferences. A sample Karachi Asr at 16:00 with a 16:15 beginning produced a [16:35 suggestion](docs/screenshots/khi-smart-first.png). Closed the [draft](docs/screenshots/khi-smart-edited.png) without saving and checked the original 16:00 remained. Saved a [custom 16:45](docs/screenshots/khi-smart-user.png) using Android’s picker. Independently saved the suggested 16:35 and verified the warning cleared in each run.

Android disabled the dummy .js file. An [incomplete JSON file](docs/screenshots/khi-smart-bad.png) was rejected and a [previous backup](docs/screenshots/khi-smart-good.png) reached review. Cancelled without restoring, removed the two invalid fixtures and restored the production preferences key. Added expo-document-picker 58.0.5 through Expo install. Type checking, lint and git diff --check passed. All 76 tests passed in the default environment and America/Los_Angeles. Physical device, iOS and native alarm delivery remain unverified. No EAS build submitted.

## Local backup and restore · 26 December 2026

API 35 emulator, English Expo Go. Used isolated storage keys and a folder created for this test. From [Settings](docs/screenshots/khi-bkhome.png), exported five regular Karachi Jamaats with Dhuhr and Asr selected, then imported the file into an empty timetable. [Review](docs/screenshots/khi-bkreview.png) and Cancel kept 0 of 5. [Restore](docs/screenshots/khi-bkrestored.png) produced 5 of 5 and Undo returned to 0 of 5. Restored again and verified the two prayer selections. [Re-export](docs/screenshots/khi-bksaved2.png) produced identical timetable data. Restored production storage key. No live schedule was published.

Expo SDK 58 file system 58.0.18 added as a direct dependency with Expo install offline. Type checking, lint and git diff --check passed. All 71 tests passed in the default environment and America/Los_Angeles. Tests include multiple cities, special schedules, malformed or oversized data, injected fields and incompatible versions. Physical device, active native schedule and iOS file picker remain unverified.

## Prayer selection · 26 December 2026

API 35 emulator in Expo Go, English, isolated preferences. Started with all five Karachi Jamaats. Dhuhr alone showed 13:30–13:45 after a cold restart. Verified [all five times on Prayers](docs/screenshots/khi-selection-prayers.png), Isha without a quiet preview, excluded prayer editor and empty selection guard. Selected [Dhuhr and Asr](docs/screenshots/khi-selection-choices.png) and checked [the review](docs/screenshots/khi-selection-view.png) showed only those two windows. Restored the original storage key. No physical phone, EAS or native alarm changes.

Ran npm run typecheck, npm run lint, npm test, TZ=America/Los_Angeles npm test and git diff --check. Both test runs passed 67 tests. Selection tests cover unchanged legacy snapshots, timetable retention, overnight merging, Friday and Ramadan, editing and invalid selections. Verify on the next APK that saving without applying leaves old alarms in place, applying replaces them, and excluded prayers remain excluded across reboot, edits and closed-app delivery.

## Message styling · 26 December 2026

English API 35 emulator, isolated Expo Go timetable. Confirmed [compact reminder](docs/screenshots/khi-notice-home.png), [comparison](docs/screenshots/khi-notice-review.png), [dark theme](docs/screenshots/khi-notice-dark.png) and [editor warning](docs/screenshots/khi-notice-edit.png). Update time opened Asr. Remind me tomorrow dismissed the reminder and the original time remained. Restored light mode and normal storage key. Type checking, lint, git diff --check and all 61 JS tests passed. Native-only permission, battery and DND notices still need a bundled build for visual checks.

## Seasonal review · 26 December 2026

API 35 Android emulator, English, temporary isolated preferences. A 16:00 fixed Asr before the 16:15 beginning displayed Review Asr time. All five prayers remained visible. Update time opened Asr. Closed without saving, selected Remind me tomorrow and verified the prompt disappeared with Asr still 16:00. Restored normal preferences key and removed fixture. Type checking, lint, git diff --check and 61 tests passed, including a second run in America/Los_Angeles. Tests cover summer, winter, week-ahead changes, Friday, Ramadan, mosque offsets and quiet lead. Overnight reappearance and bundled phone testing remain unverified.

## Karachi first-time suggestions · 26 December 2026

English API 35 emulator in Expo Go at standard display settings. Checked [setup](docs/screenshots/khi-setup.png), [Asr editor](docs/screenshots/khi-edit.png), [confirmation](docs/screenshots/khi-saved.png) and [Prayers](docs/screenshots/khi-home.png). In isolated preferences, changed Asr lead to one minute, saw 16:44–17:00, skipped and confirmed all five entries remained empty. Manual setup showed 0 of 5. Saved the original suggestions, confirmed 5 of 5, checked the dashboard and continued to Silence in preview mode. Restored the usual storage key and Expo tools button, then reopened the unsaved setup. No phone changes, DND requests or cloud build.

Type checking, lint, git diff --check and all 57 JavaScript tests passed in the default environment and the tests passed again with TZ=America/Los_Angeles. Tests cover existing plans, special schedules, other cities, moving Maghrib, linked duration and seasonal conflicts. Bundled phone onboarding remains unverified.

## Pause daily silence · 26 December 2026

API 35 Android emulator, English, standard density and font size. In Expo Go a temporary layout fixture supplied sample Karachi times without scheduling anything. Checked [Scheduled](docs/screenshots/kh-scheduled.png), [Pause silence](docs/screenshots/kh-pause-menu.png), [Asr skipped](docs/screenshots/kh-skipped.png), [Resume now](docs/screenshots/kh-resume.png) and [tomorrow](docs/screenshots/kh-tomorrow.png). Removed fixture and verified Expo Go returned to preview only.

Ran npm run typecheck, npm run lint, npm test (54 passing), JVM Kotlin compiler and JUnit (22 passing, Android 36 stubs), git diff --check. The Android bridge and alarm delivery still require a bundled APK. On a test phone verify pending starts and end after a skip, restart during the pause, test resume before and during a skipped period and verify the next independent prayer with Khushu closed. Verify tomorrow after midnight, manual End now suppression, schedule edits, disabling, permission loss and reboot. No phone changes or EAS build in this pass.

## Short developer tests · 26 December 2026

Local source supports 2, 3, 10 and 15 minutes, default 2, with the existing two-minute countdown. Type checking, lint, 54 JavaScript tests and 17 standalone Kotlin tests passed. Short automatic ends still need a new native build and physical verification.

### Follow-up on preview 645d2b75 · RMX3268 Android 11

Temporarily restricted RUN_ANY_IN_BACKGROUND for Khushu with user approval. Advanced battery help displayed the restriction warning after resume. Restored the default allow setting and verified the warning cleared, standby bucket 10 and battery saver off. Daily silence remained off.

With policy access available, requested a one-time test for 15:15:46.074–15:25:46.074 PKT. Sent Khushu home and confirmed the process was absent before start. Android recorded priority DND at 15:15:46.552 (+478 ms). Khushu rule active and external ringer silent before reopening. After USB reconnected, tapped End now. DND off at 15:18:32.009 after 2 min 45 s. Rule false and both ringer modes normal. Release retry and original end remained pending. Automatic end and calls unverified in this trial.

## Preview 645d2b75 · RMX3268 Android 11 · 26 December 2026

Verified matching package and signing certificate. Updated in place at 14:37:44 PKT with adb install -r --no-streaming. No pending prayer alarms before or immediately after installation. App showed Daily silence Off and 5 of 5 regular Karachi Jamaats. Existing users bypassed setup. Advanced battery help opened Android app info for com.khushu.app. Default background mode allowed, no warning. Did not restrict the personal phone.

With user approval, temporarily enabled daily silence. Android registered six starts and the 17:00 end. Save & update silence in Prayers changed Asr lead from zero to one minute. At 14:40:31 both Asr alarms showed 16:44, end unchanged. Verified after process death and cold launch. Restored zero lead via Settings → Regular Jamaats. At 14:41:23 both Asr starts were 16:45 and end 17:00. Maghrib 17:52, Isha 19:45, Fajr 06:30 and Dhuhr 13:30 stayed unchanged. Restored Off and verified ordinary Save with unchanged Asr did not arm prayer alarms. At 14:42:07 only release RETRY remained, DND off, ringer normal. No calls or automatic transitions tested. Fresh install, restricted state and locked delivery remain unverified on this build.

## Jamaat editor update after d4ba84cb

On the English API 35 emulator, used a temporary non-publishing layout preview for the enabled editor in Expo Go. Asr 16:30 with 15 minutes displayed 16:30–16:45, then 16:25–16:45 with five minutes early. Closed without saving and restored production gating. Existing Asr was visible on the complete timetable including Isha. Type checking, lint, 53 JS tests and 16 standalone Kotlin tests passed (API 36 stubs, JVM JUnit). No new APK or device scheduling performed.

On a native preview, verify an enabled edit from both Prayers and Settings updates the actual alarm list and survives restart. Confirm an ordinary save with silence off never enables it. Check separate review for pending city changes, missing access, removals, an active period and a proposed immediate start. Check failed native writes leave the timetable available for review and never report success. Verify actual calls during and after the edited time with the app closed.

## Battery guidance after d4ba84cb

On the API 35 emulator a disposable native test app queried ActivityManager.isBackgroundRestricted. RUN_ANY_IN_BACKGROUND allow → ignore → allow returned false → true → false. Resetting to default instead of explicitly allowing background activity still returned true in one run. The probe was removed. This tests the OS signal independently of the Khushu bridge.

Type checking, lint, 47 JavaScript tests and both platform exports passed. For the next native preview, use a test device to check that a restriction shows guidance for enabled daily silence, Open app info targets Khushu and returning after allowing background activity clears the warning. Verify alarm registration, locked calls and restoration across consecutive windows, battery saver and overnight idle separately. The native warning and physical battery impact are unverified.

## Optional Jamaat setup after d4ba84cb

English API 35 emulator, normal density and text. Confirmed saved Karachi Asr 16:30 kept the original dashboard with Isha visible. Used a separate temporary storage key to check the empty timetable, opened setup, saved Asr at prayer start and continued to Silence. Expo Go displayed 16:15–16:30 in preview only. Restored the original storage key and verified no preferences source diff. No phone or native scheduler changes.

## Preview d4ba84cb · RMX3268 Android 11 · 25 December 2026

User installed the splash preview and confirmed the launch design. Android reported update at 14:49:22 PKT. At 14:52:13, read-only ADB checks without launching Khushu found no app process, stopped=false, ringer normal, DND off and Khushu rule enabled but inactive. Six START alarms remained registered (today 16:30, 17:52, 19:30 and tomorrow 06:30, 13:30, 16:30) with today's Asr END at 16:45. The tester reported that the Asr trial worked. Exact transition times, call details and final rule state were not independently recorded. Two of three Android phones installed successfully. Galaxy Note8 reported a package parsing error. Check its Android version against the API 29 minimum before further diagnosis.

## Launch screen after bf213063

Expo SDK 58 installed expo-splash-screen 58.0.16. An isolated Android prebuild generated the green launch theme and emblem. On the English API 35 emulator, inspected the held artwork in Expo Go, restored normal playback and verified the Prayers screen appeared with a saved Asr and Isha above the tabs. The native handoff, reduced motion and iOS cold launch still need a bundled build. npm reported six moderate and two high audit findings during installation.

## Preview bf213063 · RMX3268 Android 11 · 25 December 2026

Matched the previous signing certificate and installed the EAS preview via adb install -r --no-streaming at 14:22:16 PKT. Before launch at 14:22:21, dumpsys alarm showed six START entries (today 16:30, 17:52, 19:30 and tomorrow 06:30, 13:30, 16:30) and END today 16:45. Ringer normal, DND off. Registration after package replacement passed. Actual locked delivery and restoration still need testing.

At the user's explicit request, tapped the native switch thumb off (14:23:24, no START or END, only release RETRY) and back on, then confirmed the unchanged Karachi schedule. At 14:23:46 all six starts and Asr end were restored. After Back and adb shell am kill com.khushu.app, pidof returned no process at 14:24:02. Package stopped=false, all seven alarms intact, DND off and ringer normal. This verifies registration after process death only. Asr delivery and restoration pending.

## Closed-app incident · RMX3268 Android 11 · 25 December 2026

On installed preview 3312ddfa the tester reported no automatic DND at Jummah (13:01–13:50 PKT) until opening Khushu. Fajr calls were not tested. Android alarm history showed a START wakeup near 13:01, an END wakeup near 06:45 and no later END at inspection. Process exit history recorded lock-screen cleanup at 06:30:00.894 and 13:01:01.263. The first recorded Jummah app resume was 13:02:09. The surviving DND log showed a release at 13:02:58.864. Neither the activation time nor the cause of the missed activation can be established. Treat the closed-app trial as failed.

At about 14:02 the app showed Off with no future alarm. After user interaction, the screen showed Scheduled, Asr 16:30–16:45. At 14:05:29 Android had the exact 16:30 start, DND off and ringer normal. The assistant did not change the schedule.

Preview bf213063-3c52-4ce2-b615-21b8abb8d343 was submitted with --no-wait. It uses a native switch handler, rejects stale enable snapshots and pre-registers up to six future starts. Type checking, lint and 44 JS tests passed. Standalone Kotlin compilation against API 36 and 15 JUnit tests passed, including missed Fajr callbacks and stale/suppressed delivery.

On upgrade, check the existing schedule and multiple START entries before launching. Test the switch thumb and row separately under user control. Verify disable removes starts, then have the user review and enable. Remove from Recents, lock offline with cellular available, and keep the app closed across two independent windows. Check DND and calls before, during and after without opening the app. Capture alarm delivery, rule changes and process exits before reopening. Explicit force-stop is a separate case.

## Android preview 3312ddfa · 25 December 2026

Verified package and matching certificate, then installed over 099c4949 on RMX3268 Android 11 using adb install -r --no-streaming. All five Karachi Jamaats survived. Friday showed Jummah 13:01–13:50 and Saturday Dhuhr 13:30–13:45. An initial pending changes notice cleared during review. The final Silence screen showed Scheduled and View schedule. At 05:32 PKT dumpsys alarm confirmed the same exact 06:30 Fajr start as before installation. Ringer normal, DND off, Khushu condition false. Delivery and restoration remain unverified.

## Settings after preview 099c4949

On the English API 35 emulator, the Settings page fit above the tabs with Karachi and one saved regular Jamaat. Verified Advanced settings showed the selected calculation method, Asr calculation, comparison and developer tools. Opened the comparison for Karachi without requesting a download. Type checking, lint and 43 tests passed.

## Tab layout after preview 099c4949

The installed preview showed the daily status card above Prayers, pushing Maghrib and Isha below the fold. In local source, daily status appears only on Silence. The English Android emulator showed all five rows above the tabs with a saved Asr. Expo Go showed Set Jamaat times before setup, then Asr 4:30–4:45 PM in Silence after saving. Verified the schedule preview and Settings → Advanced settings → Developer settings with the 10/15-minute test and phone access. Expo Go cannot verify the native switch, permission repair, active End now or release. Type checking, lint and 43 tests passed. Verify the enabled layout on the next native build.

## Daily silence · Android preview 099c4949

On 25 December 2026, installed signed EAS preview 099c4949-2c4f-4964-a041-bc20cfeb349a over 4837bc3c on RMX3268 (Android 11) using adb install -r --no-streaming. The app launched with all five saved Karachi Jamaats. The first-day review showed Fajr 6:30–6:45 AM, Dhuhr 1:30–1:45 PM, Asr 4:30–4:45 PM, Maghrib 5:52–6:07 PM and Isha 7:30–7:45 PM. At 04:43 PKT before opt-in, DND access was granted, the Khushu condition was false, DND was off, ringer normal and no Khushu wakeup was observed. After the user enabled daily silence, at 04:44:19 PKT Android dumpsys alarm showed an exact RTC_WAKEUP for com.khushu.app.START at 06:30:00 on 25 December. Khushu showed Scheduled for Fajr 6:30–6:45 AM with coverage through 1 January 2027. The rule condition remained false, DND off and ringer normal. Recurring delivery, call behavior and restoration remain unverified.

From mobile, npm run typecheck, npm run lint, TZ=Asia/Karachi npm test and TZ=America/Los_Angeles npm test (43 each) and npx expo export --platform android --platform ios passed. Expo Go on the API 35 emulator showed the daily card alongside the one-time test and a saved Asr at 4:30–4:45 PM.

A local comparison across all 13 cities, three methods, two Asr choices and 365 days of 2027 matched 142,350 beginnings to the minute. Java Adhan retains fractional milliseconds, so native calculated times are normalized to the minute. Kotlin rechecked 234 complete JavaScript reviews for three dates, including summer, DST and special schedules. All 13 standalone Kotlin JUnit tests passed. The standalone compiler used API 36 stubs, Adhan 1.2.1 and JVM org.json. This checks the scheduler and receiver sources separately from the Expo bridge.

Before enabling on a real phone, verify the following on a disposable Android device with a native build and user-granted permissions.

1. Verify fresh install and upgrade start with automation off. Verify no save creates an alarm, the reviewed city and times match all five plans, and explicit opt-in persists across process death. Confirm an invalid update leaves the old revision intact.
2. Observe DND and actual calls during two independent periods with Android locked and offline. Test overlapping periods, End now, reboot and first unlock, stale callbacks, clock changes and automatic restoration. Check the next session survives suppression. Verify disabling during silence releases only the app rule. Verify access loss, restoration and alarm failure handling.
3. Change the city or a single timing. Confirm the previous schedule stays visible until Apply changes. Check Friday, Ramadan and after-midnight periods. Leave the app unopened beyond the initial week and check continued operation. Repeat in battery saver and deep idle. Record all results with the phone protocol below.

## Android 10–14 status and cancellation

[Status preview](https://expo.dev/accounts/khushu-namaz-app/projects/khushu/builds/4837bc3c-9fe5-45e3-9e79-0172b8526164) includes the English request status, Regular Jamaats and compact layout. The root Metro validation warning was absent from the EAS upload. From mobile, type checking, lint, 39 tests in both Karachi and Los Angeles, and Android and iOS exports passed. Standalone Kotlin compilation of Scheduler, Window and Receivers against API 36 and the four WindowTest JUnit tests passed. The standalone tests do not run a real DND rule.

The build finished on December 25 and passed APK signature verification with the previous preview’s signing certificate. EAS flagged Gradle 9.4.1 for [GHSA-586q-8676-p43g](https://github.com/gradle/gradle/security/advisories/GHSA-586q-8676-p43g). No precompiled Kotlin script plugins were found in the local Android build or installed package sources. The Worklets and Reanimated helper scripts use apply(from). The completed EAS log contained no precompiled plugin accessor generation tasks. Review again when build logic changes and check Expo compatibility before moving to a patched Gradle release.

Installed in place on RMX3268 at 03:50:03 on December 25 via adb install -r --no-streaming. The cold launch retained the prior cancellation. On the physical phone, the English Silence tab showed Test cancelled, the Android limitation and Retry stop. Neither Unknown nor the earlier unverified warning appeared on the main card. DND was off, the rule false and both ringer modes normal. The Prayers screen showed Isha and the entire setup hint above the tabs. No new test was started. The earlier cancellation deadline check at 03:16:44 was missed due to USB disconnection.

1. On Android 11, check the previous completed test. Verify that only a successful native request gets the new wording. Loss of access or a disabled rule must remain visible.
2. Start a fresh 10-minute test and record the original boundaries. Check Scheduled, wait for Silence requested, verify system DND separately, then tap End now before the planned end. Confirm Test cancelled, check the system rule and ringer, and make a follow-up ordinary call. Verify the release after reopening and through the original deadline. Record a missing call or event as unverified.
3. In a separate test cancel before the scheduled start. Confirm that the original start cannot activate the rule. Keep Android 15 verification of observed states separate.

### Updated preview · 10-minute phone trial, December 25

RMX3268, Android 11, build 4837bc3c, DND access granted, USB powered, battery saver off. Phone time UTC+05:00. DND initially off and ringer normal. Confirmed Scheduled and Silence requested on Prayers and Stop requested on Silence after automatic release. No Unknown warning appeared. The user reported neither ringing nor vibration during the window and normal ringing afterward. No baseline call result recorded. USB reconnected before the start and monitoring paused mid-test. This was a foreground check, not an offline or deep idle trial.

| Boundary | Requested | Android broadcast dispatch | DND mode change | External ringer change |
| --- | --- | --- | --- | --- |
| Start | 03:55:24.049 | 03:55:24.051 (+2 ms) | 03:55:24.084 (+35 ms) | Normal to silent at 03:55:24.101 (+52 ms) |
| End | 04:05:24.049 | 04:05:24.050 (+1 ms) | 04:05:24.064 (+15 ms) | Silent to normal at 04:05:24.076 (+27 ms) |

At 04:05:26 the Khushu rule was inactive, DND off and both ringer modes normal. Android had scheduled a backup release for 04:07:24.057. Broadcast dispatch times come from Android system history, separate from app receiver entry.

## Physical SDK 58 preview · December 25

Installed the Expo APK for 166fdc4 via USB on RMX3268, Android 11/API 30 (720 × 1600, 320 dpi). Cold launch succeeded. Checked Prayers, Settings and Silence, then returned to Prayers. All five prayers were visible without saved plans. The setup hint was partially below the tabs. DND access showed Allow. The initial layout check preceded the separate timed test below. Android 11 cannot directly verify the rule activation through the API. Keep phone trials open.

The local English layout now shortens the banner and setup hint on short screens. Expo Go on API 35 showed Isha above the tabs with a saved Asr at 360 × 800 dp. Restored 1080 × 2340, 440 dpi and 100% text. Verify the new layout and Regular Jamaats on the next phone build.

## Regular Jamaats · December 25

On the disposable Android 15 Pixel 5 in English, open Settings → Regular Jamaats → Asr → After Azaan → Mosque time. Enter 4:15 PM with 15 minutes of delay. The editor showed a 4:30–4:45 PM quiet preview. After Save the list showed 1 of 5 set, beginning 4:14 PM, Azaan 4:15 PM + 15 min and Jamaat 4:30 PM. Reopening and backing out kept the preview. The Prayers tab showed Isha fully above the tabs. Expo Go 58.0.6 showed an EventEmitter startup error on the first launch during emulator boot. Reopening succeeded. Repeat cold startup on real devices.

From mobile, npm run typecheck, npm run lint, npm test with TZ=Asia/Karachi and TZ=America/Los_Angeles (36 each), npx expo-doctor (20/20), npx expo install --check, npm ci --dry-run --ignore-scripts --no-audit and npx expo export --platform android --platform ios passed. npm audit still reports six moderate and two high findings. No forced fixes.

The project now pins metro-config 0.88.2 as a development dependency to match Expo. Loading the root config with `node -e 'require("metro-config").loadConfig()'` reproduced the unstable_hedgeCacheReadsAfterMs warning before the change and loaded cleanly afterward. npm ls metro-config still shows React Native tools using their own 0.87.4. Verify the EAS warning on the next planned build.

## iPhone Expo Go preview

Run `npm run start:go -- --lan` in mobile. Open the QR code on the same Wi-Fi network and select Expo Go if prompted. Verify Prayers opens, the city date stays correct across midnight and tapping a prayer opens the editor. The iPhone screenshot showed “Missing internal slot calendar-id”. Reproduced with missing Intl calendar metadata and replaced Temporal locale formatting in both screens. All 22 tests passed in two time zones, along with type checking, lint and iOS export. The patched development bundle downloaded successfully. The user confirmed the app opened on iPhone after the fix. The newer prayer mode controls still need iPhone review.

## Special schedules

Expo Go on the API 35 emulator showed Jummah instead of Dhuhr on Friday, then Dhuhr on Saturday. A one-minute early start changed 12:33 PM to 12:32 PM without moving the end. Using synthetic dates only, a 29-day profile from December 24 showed the preceding evening and January 21 as the last fast. Fajr at calculated start plus ten minutes saved as 6:02 AM. A 90-minute Isha preview showed 7:10–8:40 PM. Turned off the profile and removed the temporary Jummah. Test on iPhone with a separate test city, confirm inherited times, edit a prayer, then check the first and last dates and disable the profile. Check the local calendar reminder on supported devices. No phone sound changes should occur.

Ran npm run typecheck, npm run lint, npm test under Asia/Karachi and America/Los_Angeles (34 passed in each), and Expo export for Android and iOS. The English preview uses domain/special.ts and domain/daily.ts, data/preferences.ts, features/specialSchedules.tsx, prayerDashboard.tsx, dailyPreview.tsx, planEditor.tsx and prayerLabels.ts with tests/special.test.mjs.

## After Azaan

On the API 35 emulator a manual 6 PM Azaan previewed Maghrib at 6:02 PM and 6:01 PM with delays of two and one minute. Selecting Prayer start for the same date used 5:49 PM and previewed 5:51 PM and 5:50 PM respectively. Closed without saving. All 28 tests passed under both host time zones, including manual and calculated sources, rollover and invalid inputs. Strict types, lint and both mobile exports passed. The iPhone development bundle served the new controls. Physical iPhone interaction remains unverified.

## Current prayer and calculated Jamaat

The December 24 Karachi emulator trial showed current Maghrib and next Isha at 6:04 PM. The saved fixed Maghrib stayed at 6 PM. At start previewed 5:49 PM and After start with five minutes previewed 5:54 PM. Switching back without saving preserved the original clock. Verify on iPhone by opening Maghrib, previewing both choices, then closing without saving. Use a previously unset prayer to test saving, reopening, browsing another date and removing a calculation-based plan.

All 26 tests passed under both Asia/Karachi and America/Los_Angeles, including sunrise, Isha, calendar changes, Asr settings and midnight rollover. No native automation changes.

## English daily setup checks

The API 35 Pixel 5 preview in Expo Go 58 showed all five prayers with a saved Jamaat at 1080 × 2340, 440 dpi and 100% text. Checked Prayers, Silence and Settings. Reviewed enlarged English controls at 150% and restored 100%. Saved a synthetic 6 PM Maghrib, changed the city default from 18 to 23 with five rapid taps, restarted Expo Go and verified the 6–6:23 PM preview. Eight decrement taps returned it to 15 minutes. To repeat, also save a custom duration for a second prayer and confirm it stays unchanged. This last case is covered in domain tests and awaits a full UI trial.

All 21 tests passed in Asia/Karachi and America/Los_Angeles. TypeScript, lint, SDK package checks, Expo Doctor (20/20) and Android export passed. Lucide React Native 1.96.0 supplies individual SVG icons. npm audit lists six moderate and two high findings, including a transitive flag on Lucide via react-native-svg. No compatible automated fix was offered. Recheck before distribution. Native readiness, TalkBack, further RTL review and physical trials remain open.

## Interactive timetable preview

Run `npm run start:go` from mobile and press **a** with an Android emulator running. Use Expo Go 58 for this flow. A read-only AVD discards edits when its window closes.

1. Choose Karachi. Tap Dhuhr and set a synthetic 1:30 PM Jamaat, five minutes of lead and 15 minutes of duration. Verify 1:25–1:45 PM, save and reopen the app.
2. Select Lahore and return to Karachi. Verify the cities have separate plans. Change Asr calculation in Settings and check the fixed Jamaat again.
3. Compare with AlAdhan. Check both columns and verify the plan is unchanged. Repeat offline after caching, then navigate to an uncached month and check the error state.
4. Check each tab and sheet with large text, Urdu and Arabic, cutouts and both navigation modes. Check Silence separately in a native build.

On the API 35 emulator the Dhuhr preview matched the example, survived app restart and returned after switching cities. The live December comparison showed a one-minute Dhuhr difference. Offline comparison retry and full accessibility checks on the new tabs remain open. SDK compatibility, Expo Doctor (20 checks), TypeScript, lint, npm ci dry run and Android JS export passed. All 17 Node tests passed under both Asia/Karachi and America/Los_Angeles.

## Expo cloud preview

Use the preview profile in [mobile/eas.json](mobile/eas.json) for locked, offline phone trials. It requests an internal Android APK with bundled JavaScript and the native module. No local Android Studio, SDK or Gradle is required for that path. The development profile builds a custom development client for use with Metro. Neither profile uses Expo Go.

From the repository root with Node 24 and EAS CLI installed, run the following when ready to upload to Expo. This checkout is linked to `@khushu-namaz-app/khushu`. Verify the project before submitting. Keep the EAS-managed Android signing key for updates. Cloud builds use the account's quota.

```sh
cd mobile
npm ci
eas login
eas whoami
eas project:info
eas build --platform android --profile preview
```

If this remains a folder without Git, export `EAS_NO_VCS=1` in the shell before running the EAS commands. Use `set EAS_NO_VCS=1` in Windows CMD. Install the resulting APK from the Expo build page on a test phone. Local debug signing and EAS signing may differ. Before switching builds, release the rule and save the test results. Removing a conflicting installation erases app data.

For development use `eas build --platform android --profile development`, install that APK and run `npm start` inside mobile.

## Local build and checks

Use Node 24 LTS, npm 11, JDK 17, Android SDK 37 and Build Tools 37.0.0, platform-tools and a USB-debugging phone. Set ANDROID_HOME to the SDK and put its platform-tools on PATH. Accept the phone's debugging prompt. On this Linux workstation use the following environment.

```sh
export ANDROID_HOME="$HOME/Android"
export PATH="$ANDROID_HOME/platform-tools:$PATH"
cd mobile
npm ci
npx expo-doctor
npx expo install --check
npm run typecheck
npm run lint
npm test
npx expo prebuild --platform android --no-install
cd android
./gradlew :prayer-silence:testDebugUnitTest
cd ..
adb devices
npx expo run:android --device
```

On Windows use `gradlew.bat` in place of `./gradlew`. Use `npm start` for later development sessions. Rebuild after native changes. Generated Android files are ignored. Keep persistent changes in app.json or the local module. Expo Go lacks the module.

For phone trials use a bundled build. From mobile run the following, select the test handset, then stop Metro, disconnect USB and open Khushu from the launcher. The generated local release variant uses a debug signing key and is for testing only.

```sh
npx expo run:android --variant release --device --no-bundler
```

## Android emulator

This workstation has a Pixel 5 AVD named `SVT_Test_API_35`. A temporary read-only boot verified Android 15, KVM and ADB connectivity. No Khushu package was installed during that check. Start a disposable session with `"$HOME/Android/emulator/emulator" -avd SVT_Test_API_35 -read-only -no-snapshot`. Once booted, use `adb -e install -r /path/to/preview.apk` with the downloaded EAS Android preview. Use the emulator for UI, permissions, scheduled transitions and cancellation tests. Verify actual call audibility and restoration on physical hardware.

### UI verification in Expo Go

On 24 December 2026, Expo Go 58 on the API 35 Pixel 5 emulator loaded the redesigned screen from Metro. The 10- and 15-minute reviews matched their selected durations. Checked light and dark themes, English, Urdu and Arabic, landscape, Android’s tall display cutout overlay, gesture and three-button navigation, and a 320 dp wide display at 150% font scale. The review sheet and controls were reachable by scrolling. See the [screenshots](docs/screenshots/). No app-owned DND rule or alarm was created in Expo Go. Native SDK 58 tests, physical calls, TalkBack and iOS remain unverified.

Repeat with the virtual phone running and Expo Go 58 installed. Run `npx expo start --go --localhost` from mobile, then `adb -e reverse tcp:8081 tcp:8081` and open `exp://127.0.0.1:8081` in Expo Go. Use the port printed by Metro if different. Verify no schedule confirmation is available. Repeat in a custom client for live permission and rule controls.

The UI revision passed Expo Doctor (20 checks), SDK compatibility, TypeScript, lint, 12 Node tests, npm ci dry run and Android JS export. After adding Expo-compatible react-native-svg 15.16.0, npm audit reports five moderate and two high findings, including CSS selector and DOM utilities. The artwork uses fixed native SVG elements and takes no external SVG or CSS input. Recheck for compatible patches before distribution.

## Test with two phones

1. Use a modern Android 15+ phone first. Record the OS, model, build, battery mode, ringer mode, volume, DND, active routines, allowed callers and alarm settings. Check that an ordinary incoming call from the second phone rings under the baseline policy. Never call emergency services.
2. Verify denial of each access separately. Grant Do Not Disturb access and, on Android 12+, Alarms & reminders via the screen. Return and check status. No notification permission is needed. If Settings cannot open, search those names in system Settings and select Khushu.
3. Disable Wi-Fi and mobile data while retaining cellular voice service. Choose 10 minutes, tap Schedule test and verify both times before confirming promptly. Cancel the dialog once and check nothing changed. Schedule again, note the requested times and lock the phone. Keep the app closed or backgrounded without force-stopping it.
4. Place ordinary calls just before, during and after the interval. Log the actual outcome and time independently. Check alarm audibility, repeat callers, allowed callers and channels that bypass DND in separate trials. The default rule blocks ordinary calls and repeat callers and permits alarms and media. Other rules and device overrides still apply.
5. After the end, check Android Modes or DND before reopening the app. Reopening can repair a missed event. Refresh status and copy both timestamp pairs before starting another test. Each pair lists start then end. Alarm received measures receiver entry, Rule observed measures the first positive read of the requested rule state. Neither proves audible behavior. A dash means no measurement. Compute each delay as actual minus requested. Record absent callbacks as missed, including when a later refresh repairs the rule.
6. Repeat for 15 minutes. Repeat both lengths under battery saver and deep idle. For forced idle leave USB attached for ADB only, with Metro stopped and the phone locked. After scheduling, run the commands below. Check idle state before each boundary. Incoming calls can wake the device. Also run uninterrupted idle trials without calls and separate natural idle trials disconnected from USB.

```sh
adb shell dumpsys battery unplug
adb shell dumpsys deviceidle force-idle
adb shell dumpsys deviceidle get deep
```

Always restore normal device behavior after the idle trial.

```sh
adb shell dumpsys deviceidle unforce
adb shell dumpsys battery reset
```

7. Repeat with pre-existing silent, vibrate, manual DND and sleep rules. Compare the final settings with the recorded originals. Test End now before and during a window, repeated refresh, restart during cancellation, cancellation followed by a new independent test, process death, reboot and first unlock, time and zone changes, app replacement, permission revocation and restoration, user-disabled and deleted rules, and force-stop followed by relaunch. Verify old callbacks cannot restart a cancelled test. Restore automatic time and original settings afterward.
8. Check large text, TalkBack, dark mode, both clock formats, Urdu and Arabic layout on small screens. Verify no automatic controls appear on iOS.

## Recovery and limitations

- For unexpected silence, tap End now and check Android Settings → Modes or Notifications → Do Not Disturb → schedules or automatic rules → Khushu. Turn off only Khushu. Check manual DND, sleep rules and the original ringer setting separately. Restore permissions, reopen and refresh. A disabled rule must be re-enabled by its owner in Settings. A deleted rule is deliberately not recreated automatically. To retest after deletion on a dedicated test device, verify the rule is gone, record results and clear Khushu app storage. This erases its test data.
- Android 10–14 can request a condition change but cannot read its activation directly. Unknown is intentional. On Android 15+ an observation may still be unavailable or delayed. Inspect system Settings and test calls independently. The app never restores a saved global volume or DND snapshot.
- Exact wakeups can be throttled. Force-stop, lost permissions, clock changes, OEM battery controls and reboot before unlock can interrupt recovery. The one-shot period uses epoch time and does not move with timezone changes. No automation runs before first unlock after boot. Keep the test handset under supervision.
- Block release for any stuck rule, changed personal settings or unexplained delay. Investigate missed or late actions before proceeding to recurring prayer automation.

## Results

| Device and OS | Build and permissions | Battery mode and duration | Requested start / end | Receiver start / end and drift | Observed on / off and drift | Calls before / during / after | Final rule and prior settings |
| --- | --- | --- | --- | --- | --- | --- | --- |
| User’s Android phone, model and OS unreported | SDK 55 EAS preview, permissions unreported | Unreported | — | — | — | User reported calls went quiet | User reported previous settings returned. Rule state unrecorded |

### SDK 58 · December 25, RMX3268 (Android 11, API 30)

The user granted Do Not Disturb access and confirmed a 10-minute test in the standalone preview from 166fdc4. Android registered both RTC_WAKEUP alarms. All times are phone time (UTC+05:00). At 02:43:04 the phone was asleep and DND was off. USB powered, battery saver off. The user reported locking the phone. The USB debugging connection dropped before the start and was reauthorized during the test. Evidence comes from Android broadcast, notification and audio diagnostics. This was not an uninterrupted locked, offline or deep-idle trial.

| Boundary | Requested | Android broadcast dispatch | DND mode change | External ringer change |
| --- | --- | --- | --- | --- |
| Start | 02:44:29.678 | 02:44:29.680 (+2 ms) | 02:44:29.715 (+37 ms) | Normal to silent at 02:44:29.730 (+52 ms) |
| End | 02:54:29.678 | 02:54:29.679 (+1 ms) | 02:54:29.706 (+28 ms) | Silent to normal at 02:54:29.722 (+44 ms) |

Android recorded the Khushu condition as true during the window and false afterward. DND went from off to priority and back to off. The internal ringer stayed normal. The phone was asleep at 02:50 and awake at 02:54:37. An additional release attempt was scheduled for 02:56:29.695 because Android 11 does not expose rule activation to Khushu. The user reported a quiet call during the window and an audible ring afterward. Baseline call unreported. At 02:56:40.856 the backup release broadcast had been delivered. The rule remained inactive, DND off and both ringer modes normal, with no pending Khushu wakeup observed. Broadcast dispatch is distinct from the app's receiver timestamp. Android 11 lacks the public rule state getter. The app displayed Unknown and the unverified warning even though the system diagnostics confirmed activation.

### Active cancellation trial · December 25

RMX3268, Android 11, SDK 58 standalone 166fdc4, USB connected and DND access granted. This trial exercised the existing native cancellation path while the updated preview was building. The original interval was 03:06:39.485–03:16:39.485 UTC+05:00. Android dispatched START at 03:06:39.487 (+2 ms), entered priority mode at 03:06:39.518 (+33 ms) and changed the external ringer from normal to silent at 03:06:39.535 (+50 ms). The internal mode stayed normal.

After End now, DND switched off at 03:06:50.449 and the external ringer returned to normal at 03:06:50.459. The Khushu condition was false. The user confirmed an ordinary call rang again before the original deadline. The tap itself was not timestamped, so these times cannot establish tap latency. The original END and a release retry remained scheduled. Android dispatched the retry at 03:08:51.208 (+767 ms from the inexact retry target). At 03:09:08 DND was still off, the rule was false and both ringer modes were normal. A fifth standalone Kotlin test covers cancellation before and during the interval, including reconstruction from cancelled values and repeated boundary checks. This test alone does not verify Android persistence.

### SDK 58 upgrade

The current source uses Expo 58.1.5. The [SDK 58 preview](https://expo.dev/accounts/khushu-namaz-app/projects/khushu/builds/c2a68b56-2411-4a2b-926e-9cb7895bede6) from 166fdc4 finished on December 25. It installed and launched on a disposable API 35 Pixel 5 emulator at 440 dpi and 100% text. All five prayers were visible. Silence showed both access requests. No permissions were granted and no transition was tested in that session. This APK predates Regular Jamaats. The previous phone result applies only to the SDK 55 preview.

- SDK 56.0.24 exported successfully. Strict TypeScript required a declaration for global.css. The screen now uses the time of the native snapshot instead of reading the clock during rendering. Doctor flagged a Hermes regression in SDK 56.
- SDK 57.0.34 passed all 21 Doctor checks after resolving two missing package listings via verified npm tarballs. The interim overrides were removed for SDK 58.
- SDK 58.1.5 passed 20 Doctor checks, strict TypeScript, lint, eight domain tests, Android export, prebuild, module discovery and an npm ci dry run. Four standalone Kotlin tests passed using the installed API 36 stubs. These tests do not compile the Expo bridge or verify phone behavior. Use a new EAS preview for those checks.
- npm audit reported three moderate findings through Expo, fingerprint and minimatch, with no high or critical findings. The suggested Expo downgrade conflicts with this SDK. Recheck before release.
- Expo selects React Native 0.88.2, React and React DOM 19.3.0, Reanimated 4.7.1 and Worklets 0.13.3. TypeScript 6.0.3 matches the SDK 58 template. NativeWind 4’s CSS integration requires Tailwind 3. React and import lint plugins require ESLint 9 or earlier. Keep these compatible versions until their constraints change.
- Use `npx eas-cli@28.5.0` in place of `eas` for the verified CLI version on this workstation. The global installation was left unchanged.

### Historical SDK 55 checks

Expo Doctor passed 20/20, SDK version checks passed, strict TypeScript and lint passed, eight Node tests and four standalone Kotlin JUnit tests passed. Android JS export and EAS preview archive inspection passed. The archive includes the custom module. npm audit reported six high and six moderate findings after compatible fixes. Review those before release.

The Gradle wrapper download timed out. Installed Gradle 9.3.1 configured the local module after its version declaration was fixed. The local build was stopped during dependency resolution when switching to the EAS preview workflow. The first cloud preview finished with EAS-managed signing. The user installed it and reported the result above. Locked offline operation, timing drift, both test lengths, idle modes, caller exceptions and recovery cases still need recorded trials. Retest after changing SDKs.
