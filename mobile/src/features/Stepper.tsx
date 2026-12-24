import { View, Pressable, useWindowDimensions } from "react-native";
import { Icon } from "./art";
import { Copy, styles, useUI } from "./presentation";
import { words } from "./prayerLabels";
import { translations } from "./labels";

export function Stepper({
  label,
  value,
  min,
  max,
  change,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  change: (update: (current: number) => number) => void;
}) {
  const { colors: c, lang } = useUI(),
    t = words[lang];
  const { width, fontScale } = useWindowDimensions();
  const stacked = lang !== "en" || width < 375 || fontScale > 1.05;
  const display = value.toLocaleString(lang) + " " + translations[lang].min;
  function step(n: number) {
    const disabled = value + n < min || value + n > max;
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={(n < 0 ? t.dec : t.inc) + " " + label}
        disabled={disabled}
        accessibilityState={{ disabled }}
        accessibilityValue={{ text: display }}
        onPress={() =>
          change((current) => Math.max(min, Math.min(max, current + n)))
        }
        android_ripple={{ color: c.line }}
        style={[
          styles.tap,
          {
            width: 50,
            height: 50,
            borderRadius: 15,
            backgroundColor: c.tint,
            overflow: "hidden",
            opacity: disabled ? 0.55 : 1,
          },
        ]}
      >
        <Icon name={n < 0 ? "minus" : "plus"} color={c.accent} size={24} />
      </Pressable>
    );
  }
  return (
    <View
      style={
        stacked ? { gap: 8 } : [styles.row, { justifyContent: "space-between" }]
      }
    >
      <Copy>{label}</Copy>
      <View style={[styles.row, { width: stacked ? "100%" : 188, gap: 0 }]}>
        {step(-1)}
        <View
          accessibilityLiveRegion="polite"
          style={{ flex: 1, alignItems: "center" }}
        >
          <Copy center bold size={17}>
            {display}
          </Copy>
        </View>
        {step(1)}
      </View>
    </View>
  );
}
