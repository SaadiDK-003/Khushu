import { useCallback, useEffect, useState } from "react";
import {
  Alert,
  AppState,
  Pressable,
  ScrollView,
  Text,
  View,
  useColorScheme,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFonts } from "expo-font";
import { useLocales } from "expo-localization";
import { PlusJakartaSans_600SemiBold as en } from "@expo-google-fonts/plus-jakarta-sans/600SemiBold";
import { NotoNaskhArabic_600SemiBold as ar } from "@expo-google-fonts/noto-naskh-arabic/600SemiBold";
import { NotoNastaliqUrdu_600SemiBold as ur } from "@expo-google-fonts/noto-nastaliq-urdu/600SemiBold";
import { silence as bridge, type Status } from "../../modules/prayer-silence";
import { preview } from "../domain/windows";
import { translations } from "../features/labels";

export default function TestScreen() {
  const silence = bridge;
  const dark = useColorScheme() === "dark";
  const [fonts] = useFonts({ en, ar, ur });
  const locale = useLocales()[0]?.languageCode;
  const lang = locale === "ur" || locale === "ar" ? locale : "en";
  const t = translations[lang];
  const [duration, choose] = useState<10 | 15>(10);
  const [status, update] = useState<Status>();
  const [busy, waiting] = useState(false);
  const [failed, fail] = useState(false);
  const run = useCallback(async (task: () => Promise<Status | void>) => {
    waiting(true);
    try {
      const result = await task();
      if (result) update(result);
      fail(false);
    } catch {
      update(undefined);
      fail(true);
    } finally {
      waiting(false);
    }
  }, []);
  const refresh = useCallback(() => {
    if (silence) void run(() => silence.getStatus());
  }, [run, silence]);
  useEffect(() => {
    const updates = silence?.addListener("onStatus", update);
    let mounted = true;
    silence?.getStatus().then(
      (snapshot) => {
        if (mounted) update(snapshot);
      },
      () => {
        if (mounted) fail(true);
      },
    );
    const sub = AppState.addEventListener("change", (state) => {
      if (state === "active") refresh();
    });
    return () => {
      mounted = false;
      updates?.remove();
      sub.remove();
    };
  }, [refresh, silence]);

  const green = "#104C3B",
    gold = "#D4B77D",
    ivory = "#F7F5EE";
  const ink = dark ? ivory : green;
  const card = dark ? "#193B33" : "#FFFFFF";
  const label = (text: string, size = 16, color = ink, family = lang) => (
    <Text
      style={{
        fontFamily: fonts ? family : undefined,
        fontSize: size,
        color,
        lineHeight: Math.ceil(size * (family === "ur" ? 2.5 : 1.55)),
        textAlign: "auto",
      }}
    >
      {text}
    </Text>
  );
  const button = (
    title: string,
    action: () => void,
    strong = false,
    selected?: boolean,
  ) => (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: busy, selected }}
      disabled={busy}
      onPress={action}
      className="min-h-14 justify-center items-center rounded-2xl px-4 py-2"
      style={({ pressed }) => ({
        backgroundColor: strong ? (dark ? gold : green) : card,
        borderWidth: 1,
        borderColor: strong ? "transparent" : gold,
        opacity: pressed || busy ? 0.65 : 1,
      })}
    >
      {label(title, 17, strong ? (dark ? green : "#FFFFFF") : ink)}
    </Pressable>
  );
  const time = (ms: number) =>
    ms
      ? new Date(ms).toLocaleString(lang, {
          day: "numeric",
          month: "short",
          hour: "numeric",
          minute: "2-digit",
          second: "2-digit",
        })
      : "—";
  const range = (start: number, end: number) =>
    time(start) + "  →  " + time(end);
  const schedule = () => {
    if (!silence) return;
    const { start, end } = preview(duration, Date.now);
    Alert.alert(t.confirm, range(start, end), [
      { text: t.cancel, style: "cancel" },
      {
        text: t.confirm,
        onPress: () => void run(() => silence.replaceSchedule(start, end)),
      },
    ]);
  };
  const ready = status?.policy && status.exact;
  const pending = status && !status.cancelled && status.end > status.asOf;
  const issue = status?.error;
  return (
    <SafeAreaView
      style={{ flex: 1, backgroundColor: dark ? "#102A24" : ivory }}
    >
      <ScrollView
        contentContainerStyle={{
          direction: lang === "en" ? "ltr" : "rtl",
          padding: 20,
          gap: 16,
          width: "100%",
          maxWidth: 560,
          alignSelf: "center",
        }}
      >
        <View className="items-center py-3">
          {label("خُشُوع", 38, dark ? gold : green, "ar")}
          {label("Khushu", 23, ink, "en")}
          {label(t.tagline, 15)}
        </View>
        {label(t.title, 24)}
        {!silence ? (
          label(t.unsupported)
        ) : (
          <>
            {failed && label(t.failed)}
            <View
              className="rounded-3xl p-5 gap-3"
              style={{ backgroundColor: card }}
            >
              <View accessibilityLiveRegion="polite">
                {label(t.rule)}
                {label(t[status?.state ?? "unknown"], 24)}
                {pending &&
                  ready &&
                  !issue &&
                  status.start > status.asOf &&
                  label(t.scheduled)}
                {status?.cancelled && label(t.cancelled)}
                {issue && label(t[issue])}
              </View>
              {!!status?.revision &&
                label(t.requested + "\n" + range(status.start, status.end))}
              {(pending ||
                status?.state === "active" ||
                (!!status?.revision && status.state === "unknown") ||
                failed) &&
                button(
                  t.stop,
                  () => void run(() => silence.endCurrentWindow()),
                  true,
                )}
              {(!ready || issue || failed) && label(t.recovery, 15)}
              {button(t.refresh, refresh)}
            </View>
            {status && (
              <>
                {!ready && label(t.reason)}
                {(["policy", "alarm"] as const).map((key) => (
                  <View key={key} className="gap-2">
                    {(key === "alarm" ? status.exact : status.policy)
                      ? label(t[key] + "  ·  " + t.granted)
                      : button(
                          t[key] + "  ·  " + t.grant,
                          () =>
                            void run(() =>
                              silence.openSettings(key === "alarm"),
                            ),
                        )}
                  </View>
                ))}
                {!pending &&
                  ready &&
                  !["disabled", "missing", "active"].includes(status.state) && (
                    <>
                      {label(t.duration, 19)}
                      <View className="flex-row gap-3">
                        {([10, 15] as const).map((n) => (
                          <View key={n} className="flex-1">
                            {button(
                              n + " " + t.min,
                              () => choose(n),
                              duration === n,
                              duration === n,
                            )}
                          </View>
                        ))}
                      </View>
                      {button(t.schedule, schedule, true)}
                    </>
                  )}
                {label(
                  status.exceptions && status.state !== "none"
                    ? t.exceptions
                    : t.calls,
                  15,
                )}
                {!!status.revision && (
                  <View
                    className="rounded-3xl p-5 gap-3"
                    style={{ backgroundColor: card }}
                  >
                    {label(
                      t.received +
                        "\n" +
                        range(status.startEvent, status.endEvent),
                    )}
                    {label(t.observed + "\n" + range(status.on, status.off))}
                    {status.lastIssue &&
                      label(t.issue + " · " + t[status.lastIssue])}
                  </View>
                )}
              </>
            )}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
