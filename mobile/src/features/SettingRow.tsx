import type { ComponentProps } from "react";
import { Pressable, View } from "react-native";
import { Icon } from "./art";
import { Copy, styles, useUI } from "./presentation";

export function SettingRow({
  icon,
  title,
  value,
  press,
  expanded,
}: {
  icon: ComponentProps<typeof Icon>["name"];
  title: string;
  value?: string;
  press: () => void;
  expanded?: boolean;
}) {
  const { colors: c, lang } = useUI();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ expanded }}
      onPress={press}
      style={[styles.row, { minHeight: 52, paddingVertical: 8 }]}
    >
      <View
        style={{
          width: 34,
          height: 34,
          borderRadius: 12,
          backgroundColor: c.tint,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <Icon name={icon} size={19} color={c.accent} />
      </View>
      <View
        style={[
          styles.row,
          {
            flex: 1,
            flexWrap: "wrap",
            justifyContent: "space-between",
            gap: 4,
          },
        ]}
      >
        <Copy bold size={15}>
          {title}
        </Copy>
        {!!value && (
          <Copy color={c.muted} size={14}>
            {value}
          </Copy>
        )}
      </View>
      <Icon
        name={expanded ? "up" : "right"}
        size={18}
        color={c.muted}
        flip={lang !== "en"}
      />
    </Pressable>
  );
}
export function Divider() {
  const { colors: c } = useUI();
  return (
    <View style={{ height: 1, marginStart: 44, backgroundColor: c.line }} />
  );
}
