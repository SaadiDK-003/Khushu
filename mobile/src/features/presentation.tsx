import {
  createContext,
  useContext,
  memo,
  useCallback,
  type ReactNode,
} from "react";
import {
  Pressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import { useCalendars } from "expo-localization";
import { translations } from "./labels";
import { Icon, Skyline } from "./art";

export type Language = keyof typeof translations;
export const themes = {
  light: {
    bg: "#F7F5EE",
    surface: "#FFFFFF",
    ink: "#153D33",
    muted: "#546960",
    accent: "#104C3B",
    tint: "#EAF3ED",
    line: "#DFE7DF",
    button: "#104C3B",
    buttonText: "#FFFFFF",
    warning: "#805017",
    reviewBg: "#FFF4DC",
    reviewBadge: "#FFE5AD",
    problem: "#963B2B",
    problemBg: "#FFF0EA",
    problemBadge: "#FFDCCE",
  },
  dark: {
    bg: "#102A24",
    surface: "#183930",
    ink: "#F7F5EE",
    muted: "#BDCEC4",
    accent: "#E1C58E",
    tint: "#254A3E",
    line: "#335449",
    button: "#D4B77D",
    buttonText: "#102A24",
    warning: "#FFD499",
    reviewBg: "#393323",
    reviewBadge: "#564327",
    problem: "#FFB9A6",
    problemBg: "#412E29",
    problemBadge: "#5B3930",
  },
};
export type ThemeMode = "system" | keyof typeof themes;
export const Appearance = createContext<{
  lang: Language;
  mode: ThemeMode;
  setMode: (mode: ThemeMode) => void;
  fonts: boolean;
  colors: typeof themes.light;
}>({
  lang: "en",
  mode: "system",
  setMode: () => {},
  fonts: false,
  colors: themes.light,
});
export const useUI = () => useContext(Appearance);
export function Copy({
  children,
  size = 16,
  bold = false,
  color,
  center = false,
  language,
  heading = false,
}: {
  children: ReactNode;
  size?: number;
  bold?: boolean;
  color?: string;
  center?: boolean;
  language?: Language;
  heading?: boolean;
}) {
  const { lang, fonts, colors } = useUI();
  const family = language ?? lang;
  return (
    <Text
      accessibilityRole={heading ? "header" : undefined}
      style={{
        includeFontPadding: family !== "en",
        fontFamily: fonts
          ? family === "en" && bold
            ? "bold"
            : family
          : undefined,
        fontWeight: !fonts && bold ? "700" : undefined,
        color: color ?? colors.ink,
        fontSize: size,
        lineHeight: Math.ceil(
          size * (family === "ur" ? 2.45 : family === "ar" ? 1.75 : 1.42),
        ),
        textAlign: center ? "center" : family === "en" ? "left" : "right",
        writingDirection: family === "en" ? "ltr" : "rtl",
        flexShrink: 1,
      }}
    >
      {children}
    </Text>
  );
}

export function Action({
  title,
  press,
  disabled = false,
  arrow = false,
}: {
  title: string;
  press: () => void;
  disabled?: boolean;
  arrow?: boolean;
}) {
  const { colors: c, lang } = useUI();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={press}
      android_ripple={{ color: "#9CAFA759" }}
      style={[
        styles.row,
        {
          justifyContent: "center",
          borderRadius: 17,
          minHeight: 56,
          padding: 12,
          backgroundColor: c.button,
          opacity: disabled ? 0.55 : 1,
        },
      ]}
    >
      <Copy size={17} color={c.buttonText} bold center>
        {title}
      </Copy>
      {arrow && <Icon name="next" color={c.buttonText} flip={lang !== "en"} />}
    </Pressable>
  );
}

export function useTimeFormat(timeZone?: string) {
  const { lang } = useUI();
  const uses24 = useCalendars()[0]?.uses24hourClock;
  return useCallback(
    (time: number, seconds = false) =>
      time
        ? "\u2066" +
          new Date(time).toLocaleTimeString(lang, {
            timeZone,
            hour: "numeric",
            minute: "2-digit",
            second: seconds ? "2-digit" : undefined,
            hour12: uses24 == null ? undefined : !uses24,
          }) +
          "\u2069"
        : "—",
    [lang, timeZone, uses24],
  );
}
const BannerSkyline = memo(Skyline);

export function Horizon({
  title,
  main,
  subtitle,
  short = false,
}: {
  title: string;
  main: string;
  subtitle?: string;
  short?: boolean;
}) {
  const { lang } = useUI();
  const { width, height, fontScale } = useWindowDimensions();
  const smallBanner = short && lang === "en" && height <= 810;
  const compact = Math.min(width, 560) / fontScale < 360 || lang === "ur";
  return (
    <View
      style={{
        backgroundColor: "#104C3B",
        borderRadius: 26,
        overflow: "hidden",
        minHeight: compact
          ? 192
          : smallBanner
            ? 144
            : short
              ? Math.max(168, Math.min(width - 40, 520) * 0.45)
              : Math.max(192, Math.min(width - 40, 520) * 0.52),
        justifyContent: "center",
        paddingHorizontal: 22,
        paddingTop: short ? 10 : 20,
        paddingBottom: compact ? 108 : smallBanner ? 14 : short ? 36 : 48,
      }}
    >
      <View
        pointerEvents="none"
        style={[
          StyleSheet.absoluteFill,
          { top: compact ? undefined : 0, height: compact ? 165 : undefined },
        ]}
      >
        <BannerSkyline compact={compact} rtl={lang !== "en"} />
      </View>
      <View
        style={{
          alignItems: "flex-start",
          maxWidth: compact ? "100%" : "72%",
          gap: 2,
        }}
      >
        <Copy size={15} color="#F9E1B1">
          {title}
        </Copy>
        <Copy
          language={lang === "ur" ? "en" : lang}
          size={compact ? 30 : 33}
          bold
          color="white"
        >
          {main}
        </Copy>
        {subtitle && (
          <Copy size={15} color="#FFFFFF">
            {subtitle}
          </Copy>
        )}
      </View>
    </View>
  );
}

export const styles = StyleSheet.create({
  row: { flexDirection: "row", gap: 10, alignItems: "center" },
  panel: { borderRadius: 24, padding: 19, gap: 16, borderWidth: 1 },
  round: {
    width: 44,
    height: 44,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  tap: {
    minWidth: 48,
    minHeight: 48,
    justifyContent: "center",
    alignItems: "center",
  },
});
