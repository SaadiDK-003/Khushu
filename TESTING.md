# Khushu Android verification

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

### SDK 58 upgrade

The current source uses Expo 58.1.5. No SDK 58 APK has been submitted yet. The previous phone result applies only to the SDK 55 preview.

- SDK 56.0.24 exported successfully. Strict TypeScript required a declaration for global.css. The screen now uses the time of the native snapshot instead of reading the clock during rendering. Doctor flagged a Hermes regression in SDK 56.
- SDK 57.0.34 passed all 21 Doctor checks after resolving two missing package listings via verified npm tarballs. The interim overrides were removed for SDK 58.
- SDK 58.1.5 passed 20 Doctor checks, strict TypeScript, lint, eight domain tests, Android export, prebuild, module discovery and an npm ci dry run. Four standalone Kotlin tests passed using the installed API 36 stubs. These tests do not compile the Expo bridge or verify phone behavior. Use a new EAS preview for those checks.
- npm audit reported three moderate findings through Expo, fingerprint and minimatch, with no high or critical findings. The suggested Expo downgrade conflicts with this SDK. Recheck before release.
- Expo selects React Native 0.88.2, React and React DOM 19.3.0, Reanimated 4.7.1 and Worklets 0.13.3. TypeScript 6.0.3 matches the SDK 58 template. NativeWind 4’s CSS integration requires Tailwind 3. React and import lint plugins require ESLint 9 or earlier. Keep these compatible versions until their constraints change.
- Use `npx eas-cli@28.5.0` in place of `eas` for the verified CLI version on this workstation. The global installation was left unchanged.

### Historical SDK 55 checks

Expo Doctor passed 20/20, SDK version checks passed, strict TypeScript and lint passed, eight Node tests and four standalone Kotlin JUnit tests passed. Android JS export and EAS preview archive inspection passed. The archive includes the custom module. npm audit reported six high and six moderate findings after compatible fixes. Review those before release.

The Gradle wrapper download timed out. Installed Gradle 9.3.1 configured the local module after its version declaration was fixed. The local build was stopped during dependency resolution when switching to the EAS preview workflow. The first cloud preview finished with EAS-managed signing. The user installed it and reported the result above. Locked offline operation, timing drift, both test lengths, idle modes, caller exceptions and recovery cases still need recorded trials. Retest after changing SDKs.
