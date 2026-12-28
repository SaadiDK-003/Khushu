import { useJamaatWidget } from "../data/widget";
import { ReminderTest } from "../features/PrayerReminders";
import { useReminderSync } from "../data/reminders";
import { StatusBar } from "expo-status-bar";
import { Notice } from "../features/Notice";
import { Sheet } from "../features/Sheet";
import { PrayerDashboard, SettingsScreen } from "../features/prayerDashboard";
import { words } from "../features/prayerLabels";
import {
  Activity,
  useMemo,
  type ComponentRef,
  memo,
  useCallback,
  useRef,
  useState,
} from "react";
import {
  Platform,
  Pressable,
  ScrollView,
  View,
  useColorScheme,
  useWindowDimensions,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Launch } from "../features/Launch";
import { useFonts } from "expo-font";
import { useLocales } from "expo-localization";
import Storage from "expo-sqlite/kv-store";
import { PlusJakartaSans_500Medium as en } from "@expo-google-fonts/plus-jakarta-sans/500Medium";
import { PlusJakartaSans_700Bold as bold } from "@expo-google-fonts/plus-jakarta-sans/700Bold";
import { NotoNaskhArabic_600SemiBold as ar } from "@expo-google-fonts/noto-naskh-arabic/600SemiBold";
import { NotoNastaliqUrdu_600SemiBold as ur } from "@expo-google-fonts/noto-nastaliq-urdu/600SemiBold";
import { silence } from "../../modules/prayer-silence";
import { sessionView } from "../domain/session";
import { preview, testDurations, type TestDuration } from "../domain/windows";
import { translations } from "../features/labels";
import { SilenceContext, useSilence } from "../features/useSilence";
import { DailySilence } from "../features/DailySilence";
import { Access } from "../features/access";
import { Mark as BrandMark, Icon as DashboardIcon } from "../features/art";
import {
  Action,
  Appearance,
  Copy,
  styles,
  themes,
  useTimeFormat,
  useUI,
  type ThemeMode,
  type Language,
} from "../features/presentation";

const PrayersPage = memo(PrayerDashboard);
const SettingsPage = memo(SettingsScreen);
const SilencePage = memo(DailySilence);
const Mark = memo(BrandMark);
const Icon = memo(DashboardIcon);
const languages = { en: "English", ur: "اردو", ar: "العربية" };
const themeKey = "khushu.theme";
function readTheme(): ThemeMode {
  try {
    const value = Storage.getItemSync(themeKey);
    if (value === "light" || value === "dark") return value;
  } catch {
    console.warn("Could not read the theme preference.");
  }
  return "system";
}

const languageKey = "khushu.language";
function preference() {
  try {
    const saved = Storage.getItemSync(languageKey);
    if (saved === "en" || saved === "ar" || saved === "ur") return saved;
  } catch {
    console.warn("Could not read the language preference.");
  }
}
export default function Home() {
  useReminderSync();
  useJamaatWidget();
  const [opening, setOpening] = useState(true);
  const finish = useCallback(() => setOpening(false), []);
  const [fonts, fontError] = useFonts({ en, bold, ar, ur });
  const system = useLocales()[0]?.languageCode;
  const [chosen, choose] = useState<Language | undefined>(preference);
  const lang = chosen ?? (system === "ar" || system === "ur" ? system : "en");
  const [mode, selectMode] = useState<ThemeMode>(readTheme);
  const deviceTheme = useColorScheme();
  const theme =
    mode === "system" ? (deviceTheme === "dark" ? "dark" : "light") : mode;
  const colors = themes[theme];
  function setMode(next: ThemeMode) {
    selectMode(next);
    try {
      if (next === "system") Storage.removeItemSync(themeKey);
      else Storage.setItemSync(themeKey, next);
    } catch {
      console.warn("Theme changed for this session only.");
    }
  }
  function change(next?: Language) {
    choose(next);
    try {
      if (next) Storage.setItemSync(languageKey, next);
      else Storage.removeItemSync(languageKey);
    } catch {
      console.warn("Language changed for this session only.");
    }
  }
  // Font errors fall back to system text so the app remains usable.
  if (!fonts && !fontError) return null;
  return (
    <Appearance.Provider value={{ fonts, colors, lang, mode, setMode }}>
      <StatusBar style={theme === "dark" ? "light" : "dark"} />
      <Dashboard chosen={chosen} change={change} />
      {opening && <Launch finish={finish} />}
    </Appearance.Provider>
  );
}
type DashboardProps = {
  chosen?: Language;
  change: (next?: Language) => void;
};

type Tab = "prayers" | "silence" | "settings";

// Keep the native subscription alive above the pages. Tab changes alone
// shouldn't create a new controls object for Silence or the editors.
function Dashboard(props: DashboardProps) {
  const controls = useSilence();
  return <Tabs {...props} controls={controls} />;
}

function Tabs({
  controls,
  chosen,
  change,
}: DashboardProps & {
  controls: ReturnType<typeof useSilence>;
}) {
  const { colors: c, lang } = useUI(),
    t = translations[lang];
  const { width, height, fontScale } = useWindowDimensions();
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const [{ tab, visited }, navigate] = useState<{ tab: Tab; visited: Tab[] }>({
    tab: "prayers",
    visited: ["prayers"],
  });
  const go = useCallback((next: Tab) => {
    scroll.current?.scrollTo({ y: 0, animated: false });
    navigate(({ visited }) => ({
      tab: next,
      visited: visited.includes(next) ? visited : [...visited, next],
    }));
  }, []);
  const openPrayers = useCallback(() => go("prayers"), [go]);
  const openSilence = useCallback(() => go("silence"), [go]);
  const showTagline = tab === "prayers" && height > 810;
  const { status: s, failed, busy, run } = controls;
  const [duration, select] = useState<TestDuration>(1);
  const [review, show] = useState<ReturnType<typeof preview>>();
  const [developer, setDeveloper] = useState(false);
  const editor = useMemo(
    () => ({ ...controls, openSilence }),
    [controls, openSilence],
  );
  const openDeveloper = useCallback(() => setDeveloper(true), []);
  const [picker, pick] = useState(false);
  const format = useTimeFormat();
  const bridge = silence;
  const daily = !!s?.dailyEnabled;
  const view = sessionView(s);
  const { ready } = view;
  const canStop = view.canStop || failed;
  const request = lang === "en" ? view.request : null;
  const problem = failed
    ? t.failed
    : s?.error && !request
      ? t[s.error]
      : undefined;
  const compact = width / fontScale < 300;
  const heading = failed
    ? t.unknown
    : request === "active"
      ? "Silence requested"
      : request === "inactive"
        ? s?.cancelled
          ? s.dailySource
            ? "Daily silence off"
            : "Test cancelled"
          : "Stop requested"
        : t[view.heading];
  const stamp = (ms: number) =>
    new Date(ms).toLocaleDateString(lang, { day: "numeric", month: "short" }) +
    " · " +
    format(ms, true);
  const times = (range: ReturnType<typeof preview>) => (
    <View style={{ gap: 10 }}>
      {(["start", "end"] as const).map((k) => (
        <View
          key={k}
          style={[
            styles.row,
            { justifyContent: "space-between", flexWrap: "wrap" },
          ]}
        >
          <Copy color={c.muted}>{t[k]}</Copy>
          <Copy bold>{stamp(range[k])}</Copy>
        </View>
      ))}
    </View>
  );
  return (
    <SafeAreaView
      edges={["top", "bottom", "left", "right"]}
      style={{ flex: 1, backgroundColor: c.bg }}
    >
      <ScrollView
        ref={scroll}
        keyboardShouldPersistTaps="handled"
        contentInsetAdjustmentBehavior="never"
        contentContainerStyle={{
          direction: lang === "en" ? "ltr" : "rtl",
          width: "100%",
          maxWidth: 560,
          alignSelf: "center",
          gap: tab === "settings" ? 10 : 12,
          paddingHorizontal: width < 360 ? 14 : 20,
          paddingTop: 10,
          paddingBottom: showTagline ? 24 : 12,
        }}
      >
        <View
          style={[
            styles.row,
            { justifyContent: "space-between", flexWrap: "wrap" },
          ]}
        >
          <View style={[styles.row, { flexShrink: 1 }]}>
            <Mark color={c.accent} />
            <Copy
              language={tab === "settings" ? lang : "en"}
              bold
              size={25}
              heading
            >
              {tab === "settings" ? words[lang].settings : "Khushu"}
            </Copy>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t.language}
            onPress={() => pick(true)}
            style={[
              styles.row,
              styles.tap,
              {
                borderWidth: 1,
                borderColor: c.line,
                backgroundColor: c.surface,
                borderRadius: 24,
                paddingHorizontal: 13,
                gap: 7,
              },
            ]}
          >
            <Icon name="globe" size={19} color={c.accent} />
            <Copy language="en" size={14} bold>
              {lang.toUpperCase()}
            </Copy>
            <Icon name="down" size={16} color={c.accent} />
          </Pressable>
        </View>
        <SilenceContext.Provider value={editor}>
          {/* Mount on first visit. Hidden activities retain their views but
              disconnect effects such as the minute clock and battery checks. */}
          <Activity mode={tab === "prayers" ? "visible" : "hidden"}>
            <View style={{ gap: 12 }}>
              <PrayersPage openSilence={openSilence} />
            </View>
          </Activity>
          {visited.includes("silence") && (
            <Activity mode={tab === "silence" ? "visible" : "hidden"}>
              <View style={{ gap: 12 }}>
                <SilencePage controls={controls} openPrayers={openPrayers} />
              </View>
            </Activity>
          )}
          {visited.includes("settings") && (
            <Activity mode={tab === "settings" ? "visible" : "hidden"}>
              <View style={{ gap: 10 }}>
                <SettingsPage developer={openDeveloper} />
              </View>
            </Activity>
          )}
        </SilenceContext.Provider>
        {showTagline && (
          <Copy color={c.muted} center size={14}>
            {t.tagline}
          </Copy>
        )}
      </ScrollView>
      <View
        style={{
          backgroundColor: c.surface,
          borderTopColor: c.line,
          borderTopWidth: 1,
          direction: lang === "en" ? "ltr" : "rtl",
          flexDirection: "row",
          paddingHorizontal: 6,
        }}
      >
        {(["prayers", "silence", "settings"] as const).map((item) => (
          <Pressable
            key={item}
            accessibilityRole="tab"
            accessibilityState={{ selected: tab === item }}
            onPress={() => {
              if (item !== tab) go(item);
            }}
            style={{
              flex: 1,
              minHeight: 64,
              alignItems: "center",
              justifyContent: "center",
              gap: 3,
              paddingVertical: 7,
            }}
          >
            <Icon
              name={item === "silence" ? "quiet" : item}
              color={tab === item ? c.accent : c.muted}
              size={23}
            />
            <Copy
              center
              size={14}
              bold={tab === item}
              color={tab === item ? c.accent : c.muted}
            >
              {words[lang][item]}
            </Copy>
          </Pressable>
        ))}
      </View>
      {developer && (
        <Sheet
          title={lang === "en" ? "Developer settings" : t.details}
          close={() => setDeveloper(false)}
        >
          {lang === "en" && Platform.OS === "android" && <ReminderTest />}
          {daily ? (
            <>
              <Copy>
                The one-time silence test is available when daily silence is
                off.
              </Copy>
              {s.through && (
                <Copy color={c.muted}>Calculated through {s.through}</Copy>
              )}
            </>
          ) : (
            <View
              style={[
                styles.panel,
                { backgroundColor: c.surface, borderColor: c.line },
              ]}
            >
              <View style={[styles.row, { gap: 13 }]}>
                <View style={[styles.round, { backgroundColor: c.tint }]}>
                  <Icon name="quiet" color={c.accent} size={24} />
                </View>
                <View
                  style={{ flex: 1, gap: 2 }}
                  accessibilityLiveRegion="polite"
                >
                  <Copy heading bold size={21}>
                    {lang === "en" &&
                    view.heading === "title" &&
                    !failed &&
                    !request
                      ? "Test silence"
                      : heading}
                  </Copy>
                  {!canStop && !request && (
                    <Copy color={c.muted} size={15}>
                      {bridge && !s
                        ? t.loading
                        : duration === 1
                          ? t.quickStart
                          : t.starts}
                    </Copy>
                  )}
                </View>
              </View>
              {problem && (
                <Notice icon="shield" tone="problem">
                  {problem}
                </Notice>
              )}
              {request && (
                <Copy color={c.muted} size={15}>
                  {request === "active"
                    ? "Khushu asked Android to silence calls. This phone can’t confirm the rule’s status."
                    : "Khushu asked Android to turn off its rule. This phone can’t confirm the change."}
                </Copy>
              )}
              {view.releaseRequested && bridge && (
                <View style={{ gap: 6 }}>
                  <Copy color={c.muted} size={14}>
                    {t.recovery}
                  </Copy>
                  <Pressable
                    accessibilityRole="button"
                    disabled={busy}
                    onPress={() => void run(() => bridge.endCurrentWindow())}
                    style={styles.tap}
                  >
                    <Copy bold color={c.accent}>
                      {lang === "en" ? "Retry stop" : t.stop}
                    </Copy>
                  </Pressable>
                  {lang === "en" && (
                    <Copy heading bold>
                      New test · {duration === 1 ? t.quickStart : t.starts}
                    </Copy>
                  )}
                </View>
              )}
              {view.showTimes && s && times(s)}
              {canStop && bridge ? (
                <>
                  <Action
                    disabled={busy}
                    press={() => void run(() => bridge.endCurrentWindow())}
                    title={t[view.stopLabel]}
                  />
                  {(problem ||
                    !ready ||
                    (s?.state === "unknown" &&
                      !request &&
                      view.heading !== "scheduled")) && (
                    <Copy size={14} color={c.muted}>
                      {t.recovery}
                    </Copy>
                  )}
                </>
              ) : (
                <>
                  <View
                    style={{
                      flexDirection: compact ? "column" : "row",
                      flexWrap: "wrap",
                      gap: 10,
                    }}
                    accessibilityRole="radiogroup"
                    accessibilityLabel={t.length}
                  >
                    {testDurations.map((n) => {
                      const selected = n === duration;
                      return (
                        <Pressable
                          key={n}
                          accessibilityRole="radio"
                          accessibilityState={{ checked: selected }}
                          onPress={() => select(n)}
                          android_ripple={{ color: "#9CAFA759" }}
                          style={[
                            styles.row,
                            {
                              flexBasis: compact ? undefined : "45%",
                              flexGrow: compact ? 0 : 1,
                              justifyContent: "center",
                              minHeight: 54,
                              padding: 9,
                              gap: 8,
                              borderRadius: 16,
                              backgroundColor: selected ? c.tint : c.surface,
                              borderWidth: 1.5,
                              borderColor: selected ? c.accent : c.line,
                            },
                          ]}
                        >
                          <View
                            style={{
                              width: 19,
                              height: 19,
                              borderRadius: 10,
                              backgroundColor: selected
                                ? c.accent
                                : "transparent",
                              borderWidth: 1.5,
                              borderColor: selected ? c.accent : c.muted,
                              justifyContent: "center",
                              alignItems: "center",
                            }}
                          >
                            {selected && (
                              <Icon name="check" color={c.surface} size={15} />
                            )}
                          </View>
                          <Copy
                            size={17}
                            bold
                            color={selected ? c.accent : c.ink}
                          >
                            {n.toLocaleString(lang)} {t.min}
                          </Copy>
                        </Pressable>
                      );
                    })}
                  </View>
                  <Action
                    arrow
                    disabled={busy}
                    title={t.review}
                    press={() => show(preview(duration, Date.now))}
                  />
                </>
              )}
            </View>
          )}
          <Access {...controls} />
        </Sheet>
      )}
      {picker && (
        <Sheet title={t.language} close={() => pick(false)}>
          {([undefined, "en", "ur", "ar"] as const).map((code) => (
            <Pressable
              key={code ?? "auto"}
              onPress={() => {
                change(code);
                pick(false);
              }}
              accessibilityRole="radio"
              accessibilityState={{ checked: chosen === code }}
              style={[
                styles.row,
                {
                  justifyContent: "space-between",
                  minHeight: 52,
                  paddingHorizontal: 14,
                  borderRadius: 14,
                  backgroundColor: chosen === code ? c.tint : "transparent",
                },
              ]}
            >
              <Copy language={code ?? lang} bold>
                {code ? languages[code] : t.device}
              </Copy>
              {chosen === code && <Icon name="check" color={c.accent} />}
            </Pressable>
          ))}
        </Sheet>
      )}
      {review && (
        <Sheet title={t.confirm} close={() => show(undefined)}>
          {times(review)}
          <Copy size={15} color={c.muted}>
            {!bridge
              ? t.previewInfo
              : problem && !view.canSchedule
                ? problem
                : !ready
                  ? t.access
                  : s?.exceptions && s.state !== "none"
                    ? t.exceptions
                    : t.calls}
          </Copy>
          {bridge && view.canSchedule && !failed ? (
            <Action
              disabled={busy}
              title={t.schedule}
              press={() => {
                show(undefined);
                void run(() =>
                  bridge.replaceSchedule(review.start, review.end),
                );
              }}
            />
          ) : bridge && s && !ready && !canStop ? (
            <Action
              title={s.policy ? t.alarm : t.policy}
              disabled={busy}
              arrow
              press={() => {
                show(undefined);
                void run(() => bridge.openSettings(s.policy));
              }}
            />
          ) : (
            <Action title={t.cancel} press={() => show(undefined)} />
          )}
        </Sheet>
      )}
    </SafeAreaView>
  );
}
