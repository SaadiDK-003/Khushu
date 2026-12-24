import { Sheet } from "../features/Sheet";
import { PrayerDashboard, SettingsScreen } from "../features/prayerDashboard";
import { words } from "../features/prayerLabels";
import { useState } from "react";
import {
  Pressable,
  ScrollView,
  View,
  useColorScheme,
  useWindowDimensions,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFonts } from "expo-font";
import { useLocales } from "expo-localization";
import Storage from "expo-sqlite/kv-store";
import { PlusJakartaSans_500Medium as en } from "@expo-google-fonts/plus-jakarta-sans/500Medium";
import { PlusJakartaSans_700Bold as bold } from "@expo-google-fonts/plus-jakarta-sans/700Bold";
import { NotoNaskhArabic_600SemiBold as ar } from "@expo-google-fonts/noto-naskh-arabic/600SemiBold";
import { NotoNastaliqUrdu_600SemiBold as ur } from "@expo-google-fonts/noto-nastaliq-urdu/600SemiBold";
import { silence } from "../../modules/prayer-silence";
import { sessionView } from "../domain/session";
import { preview } from "../domain/windows";
import { translations } from "../features/labels";
import { useSilence } from "../features/useSilence";
import { Access } from "../features/access";
import { Mark, Icon } from "../features/art";
import {
  Action,
  Appearance,
  Copy,
  Horizon,
  styles,
  themes,
  useTimeFormat,
  useUI,
  type Language,
} from "../features/presentation";

const languages = { en: "English", ur: "اردو", ar: "العربية" };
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
  const [fonts] = useFonts({ en, bold, ar, ur });
  const system = useLocales()[0]?.languageCode;
  const [chosen, choose] = useState<Language | undefined>(preference);
  const lang = chosen ?? (system === "ar" || system === "ur" ? system : "en");
  const colors = themes[useColorScheme() === "dark" ? "dark" : "light"];
  function change(next?: Language) {
    choose(next);
    try {
      if (next) Storage.setItemSync(languageKey, next);
      else Storage.removeItemSync(languageKey);
    } catch {
      console.warn("Language changed for this session only.");
    }
  }
  return (
    <Appearance.Provider value={{ fonts, colors, lang }}>
      <Dashboard chosen={chosen} change={change} />
    </Appearance.Provider>
  );
}
function Dashboard({
  chosen,
  change,
}: {
  chosen?: Language;
  change: (next?: Language) => void;
}) {
  const { colors: c, lang } = useUI(),
    t = translations[lang];
  const { width, fontScale } = useWindowDimensions();
  const [tab, go] = useState<"prayers" | "silence" | "settings">("prayers");
  const controls = useSilence();
  const { status: s, failed, busy, run } = controls;
  const [duration, select] = useState<10 | 15>(10);
  const [review, show] = useState<ReturnType<typeof preview>>();
  const [picker, pick] = useState(false);
  const format = useTimeFormat();
  const bridge = silence;
  const view = sessionView(s);
  const { ready } = view;
  const canStop = view.canStop || failed;
  const problem = failed ? t.failed : s?.error ? t[s.error] : undefined;
  const compact = width / fontScale < 300;
  const heading = failed ? t.unknown : t[view.heading];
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
        key={tab}
        keyboardShouldPersistTaps="handled"
        contentInsetAdjustmentBehavior="never"
        contentContainerStyle={{
          direction: lang === "en" ? "ltr" : "rtl",
          width: "100%",
          maxWidth: 560,
          alignSelf: "center",
          gap: tab === "silence" ? 17 : 12,
          paddingHorizontal: width < 360 ? 14 : 20,
          paddingTop: 10,
          paddingBottom: 24,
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
            <Copy language="en" bold size={25} heading>
              Khushu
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
        {tab === "silence" && <Horizon />}
        {(tab === "silence" || canStop) && (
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
                  {heading}
                </Copy>
                {!canStop && (
                  <Copy color={c.muted} size={15}>
                    {bridge && !s ? t.loading : t.starts}
                  </Copy>
                )}
              </View>
            </View>
            {problem && <Copy color={c.warning}>{problem}</Copy>}
            {view.showTimes && s && times(s)}
            {canStop && bridge ? (
              <>
                <Action
                  disabled={busy}
                  press={() => void run(() => bridge.endCurrentWindow())}
                  title={t[view.stopLabel]}
                />
                {(problem || !ready || s?.state === "unknown") && (
                  <Copy size={14} color={c.muted}>
                    {t.recovery}
                  </Copy>
                )}
              </>
            ) : (
              <>
                <View
                  style={{ flexDirection: compact ? "column" : "row", gap: 10 }}
                  accessibilityRole="radiogroup"
                  accessibilityLabel={t.length}
                >
                  {([10, 15] as const).map((n) => {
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
                            flex: compact ? undefined : 1,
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
        {tab === "prayers" && <PrayerDashboard />}
        {tab === "prayers" && bridge && !canStop && (
          <Pressable
            accessibilityRole="button"
            onPress={() => go("silence")}
            style={[
              styles.row,
              {
                minHeight: 52,
                justifyContent: "space-between",
                flexWrap: "wrap",
              },
            ]}
          >
            <Copy bold>
              {!s
                ? t.loading
                : (problem ??
                  (view.canSchedule
                    ? words[lang].testReady
                    : s.state === "disabled" || s.state === "missing"
                      ? t[s.state]
                      : t.access))}
            </Copy>
            <Copy color={c.accent}>
              {view.canSchedule ? words[lang].silence : words[lang].fix}
            </Copy>
          </Pressable>
        )}
        {tab === "settings" && <SettingsScreen />}
        {tab === "silence" && <Access {...controls} />}
        <Copy color={c.muted} center size={14}>
          {t.tagline}
        </Copy>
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
            onPress={() => go(item)}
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
