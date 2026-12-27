import { Notice } from "./Notice";
import { useState } from "react";
import { Pressable, View, useWindowDimensions } from "react-native";
import { silence } from "../../modules/prayer-silence";
import { Icon } from "./art";
import { Copy, styles, useTimeFormat, useUI } from "./presentation";
import { translations } from "./labels";
import type { useSilence } from "./useSilence";

export function Access({
  diagnostics = true,
  status,
  refresh,
  busy,
  run,
}: ReturnType<typeof useSilence> & { diagnostics?: boolean }) {
  const { colors: c, lang } = useUI(),
    t = translations[lang];
  const [open, toggle] = useState(false);
  const format = useTimeFormat();
  const stamp = (ms: number) =>
    ms
      ? new Date(ms).toLocaleDateString(lang, {
          day: "numeric",
          month: "short",
        }) +
        " · " +
        format(ms, true)
      : "—";
  const bridge = silence;
  const limited = lang === "en" && status?.supportsRuleState === false;
  const { width, fontScale } = useWindowDimensions();
  return (
    <View style={{ gap: 10 }}>
      <View
        style={[
          styles.row,
          {
            justifyContent: "space-between",
            paddingHorizontal: 4,
            flexWrap: "wrap",
          },
        ]}
      >
        <Copy bold heading size={19}>
          {t.permissions}
        </Copy>
        {bridge ? (
          <Pressable
            disabled={busy}
            onPress={refresh}
            accessibilityRole="button"
            accessibilityLabel={t.refresh}
            style={styles.tap}
          >
            <Icon name="refresh" size={20} color={c.accent} />
          </Pressable>
        ) : (
          <Copy size={14} color={c.muted}>
            {t.preview}
          </Copy>
        )}
      </View>
      <View
        style={[
          styles.panel,
          {
            backgroundColor: c.surface,
            borderColor: c.line,
            gap: 0,
            paddingVertical: 5,
          },
        ]}
      >
        {(["policy", "alarm"] as const).map((key) => {
          const allowed = key === "policy" ? status?.policy : status?.exact;
          const canGrant = !!bridge && allowed === false;
          if (!diagnostics && allowed) return null;
          return (
            <Pressable
              key={key}
              accessibilityRole={canGrant ? "button" : undefined}
              disabled={!canGrant || busy}
              onPress={() => {
                if (bridge)
                  void run(() => bridge.openSettings(key === "alarm"));
              }}
              android_ripple={{ color: "#9CAFA759" }}
              style={[
                styles.row,
                {
                  minHeight: 65,
                  flexWrap: width / fontScale < 300 ? "wrap" : "nowrap",
                  paddingVertical: 9,
                  borderTopWidth: key === "alarm" ? 1 : 0,
                  borderColor: c.line,
                },
              ]}
            >
              <Icon
                name={key === "alarm" ? "alarm" : "quiet"}
                color={c.accent}
              />
              <View style={{ flex: 1 }}>
                <Copy size={15} bold>
                  {t[key]}
                </Copy>
                {(!bridge || canGrant) && (
                  <Copy color={c.muted} size={13}>
                    {key === "policy" ? t.policyHint : t.alarmHint}
                  </Copy>
                )}
              </View>
              {allowed ? <Icon name="check" color={c.accent} /> : null}
              {bridge && (
                <Copy
                  size={14}
                  color={canGrant ? c.accent : c.muted}
                  bold={canGrant}
                >
                  {allowed ? t.granted : canGrant ? t.grant : t.unknown}
                </Copy>
              )}
            </Pressable>
          );
        })}
      </View>
      {!diagnostics ? null : !bridge ? (
        <Copy color={c.muted} size={14}>
          {t.previewInfo}
        </Copy>
      ) : (
        <>
          {status && (!status.policy || !status.exact) && (
            <Copy color={c.muted} size={14}>
              {t.reason}
            </Copy>
          )}
          <Copy size={14} color={c.muted}>
            {status?.exceptions && status.state !== "none"
              ? t.exceptions
              : t.calls}
          </Copy>
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ expanded: open }}
            style={[
              styles.row,
              { minHeight: 52, justifyContent: "space-between" },
            ]}
            onPress={() => toggle(!open)}
          >
            <Copy bold>{t.details}</Copy>
            <Icon name={open ? "up" : "down"} color={c.accent} />
          </Pressable>
          {open && (
            <View
              style={[
                styles.panel,
                { backgroundColor: c.surface, borderColor: c.line },
              ]}
            >
              <Copy bold>
                {t.rule} ·{" "}
                {limited && status.state === "unknown"
                  ? "Status unavailable on this Android version"
                  : t[status?.state ?? "unknown"]}
              </Copy>
              {status?.dailySource && lang === "en" && (
                <View style={{ gap: 5 }}>
                  <Copy bold>Last Android callbacks</Copy>
                  <Copy>Start · {stamp(status.startEvent)}</Copy>
                  <Copy>End · {stamp(status.endEvent)}</Copy>
                  <Copy bold>Last requests to Android</Copy>
                  <Copy>Silence · {stamp(status.startRequest)}</Copy>
                  <Copy>Release · {stamp(status.endRequest)}</Copy>
                  <Copy size={14} color={c.muted}>
                    A request does not confirm that Do Not Disturb changed.
                  </Copy>
                </View>
              )}
              {!!status?.revision &&
                !status.dailySource &&
                (
                  [
                    [t.requested, status.start, status.end],
                    [t.received, status.startEvent, status.endEvent],
                    ...(limited
                      ? []
                      : [[t.observed, status.on, status.off] as const]),
                  ] as const
                ).map(([title, a, b]) => (
                  <View key={title}>
                    <Copy bold>{title}</Copy>
                    <Copy color={c.muted}>
                      {t.start} · {stamp(a)}
                    </Copy>
                    <Copy color={c.muted}>
                      {t.end} · {stamp(b)}
                    </Copy>
                  </View>
                ))}
              {status?.lastIssue &&
                !(limited && status.lastIssue === "unverified") && (
                  <Notice icon="shield" tone="problem">
                    {t.issue} · {t[status.lastIssue]}
                  </Notice>
                )}
              <Copy size={14}>{t.recovery}</Copy>
            </View>
          )}
        </>
      )}
    </View>
  );
}
