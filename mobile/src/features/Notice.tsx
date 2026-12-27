import type { ComponentProps, ReactNode } from "react";
import { View } from "react-native";
import { Icon } from "./art";
import { Copy, styles, useUI } from "./presentation";

type NoticeIcon = ComponentProps<typeof Icon>["name"];
type Tone = "review" | "problem" | "info";
export function NoticeIconBadge({
  icon,
  tone = "review",
  small = false,
}: {
  icon: NoticeIcon;
  tone?: Tone;
  small?: boolean;
}) {
  const { colors: c } = useUI();
  const size = small ? 32 : 36;
  const color =
    tone === "info" ? c.accent : tone === "review" ? c.warning : c.problem;
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor:
          tone === "info"
            ? c.surface
            : tone === "review"
              ? c.reviewBadge
              : c.problemBadge,
      }}
    >
      <Icon name={icon} size={small ? 18 : 20} color={color} />
    </View>
  );
}

export function Notice({
  icon,
  tone = "review",
  title,
  children,
  inline = false,
}: {
  icon: NoticeIcon;
  tone?: Tone;
  title?: string;
  children: ReactNode;
  inline?: boolean;
}) {
  const { colors: c } = useUI();
  const color =
    tone === "info" ? c.accent : tone === "review" ? c.warning : c.problem;
  if (inline)
    return (
      <View style={[styles.row, { gap: 5 }]}>
        <Icon name={icon} size={15} color={color} />
        <Copy size={14} color={color}>
          {children}
        </Copy>
      </View>
    );
  return (
    <View
      accessible
      accessibilityLiveRegion="polite"
      style={[
        styles.row,
        {
          gap: 11,
          padding: 13,
          borderRadius: 16,
          backgroundColor:
            tone === "info"
              ? c.tint
              : tone === "review"
                ? c.reviewBg
                : c.problemBg,
        },
      ]}
    >
      <NoticeIconBadge icon={icon} tone={tone} />
      <View style={{ flex: 1, gap: 3 }}>
        {title && (
          <Copy color={color} size={15} bold>
            {title}
          </Copy>
        )}
        <Copy size={14} color={title ? c.ink : color}>
          {children}
        </Copy>
      </View>
    </View>
  );
}
